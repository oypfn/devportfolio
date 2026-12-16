use std::sync::mpsc::{sync_channel, Receiver, SyncSender, TrySendError};

#[derive(Debug, PartialEq, Eq)]
enum Outcome { Buffered, Full, Closed }

fn offer<'a>(tx: &SyncSender<&'a str>, job: &'a str) -> Outcome {
    match tx.try_send(job) {
        Ok(()) => Outcome::Buffered,
        Err(TrySendError::Full(_)) => Outcome::Full,
        Err(TrySendError::Disconnected(_)) => Outcome::Closed,
    }
}

fn consume<'a>(rx: &Receiver<&'a str>, log: &mut Vec<String>) {
    match rx.try_recv() {
        Ok(job) => log.push(format!("Take {job} | received")),
        Err(_) => log.push("Take | nothing buffered".to_string()),
    }
}

fn submit<'a>(label: &'a str, tx: &SyncSender<&'a str>, log: &mut Vec<String>) {
    let output = match offer(tx, label) {
        Outcome::Buffered => "buffered",
        Outcome::Full => "full; not queued",
        Outcome::Closed => "receiver closed",
    };
    log.push(format!("Send {label} | {output}"));
}

fn demo() -> Vec<String> {
    let (tx, rx) = sync_channel(2);
    let mut log = vec!["Buffer capacity | 2".to_string()];
    for label in ["A", "B", "C"] { submit(label, &tx, &mut log); }
    consume(&rx, &mut log);
    submit("C", &tx, &mut log);
    consume(&rx, &mut log);
    consume(&rx, &mut log);
    drop(rx);
    submit("D", &tx, &mut log);
    log
}

fn main() {
    for line in demo() { println!("{line}"); }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test] fn capacity_is_enforced() {
        let (tx, rx) = sync_channel(2);
        assert_eq!(offer(&tx,"a"),Outcome::Buffered);
        assert_eq!(offer(&tx,"b"),Outcome::Buffered);
        assert_eq!(offer(&tx,"c"),Outcome::Full);
        assert_eq!(rx.try_recv().unwrap(),"a");
        assert_eq!(rx.try_recv().unwrap(),"b");
        assert!(rx.try_recv().is_err());
    }
    #[test] fn retries_only_after_space() {
        let (tx,rx)=sync_channel(1);
        assert_eq!(offer(&tx,"a"),Outcome::Buffered);
        assert_eq!(offer(&tx,"b"),Outcome::Full);
        assert_eq!(rx.try_recv().unwrap(),"a");
        assert_eq!(offer(&tx,"b"),Outcome::Buffered);
        assert_eq!(rx.try_recv().unwrap(),"b");
    }
    #[test] fn disconnected_is_not_full(){
        let (tx, rx)=sync_channel(1);
        assert_eq!(offer(&tx,"a"),Outcome::Buffered);
        drop(rx);
        assert_eq!(offer(&tx,"b"),Outcome::Closed);
    }
    #[test] fn producer_clones_share_capacity(){
        let (tx, rx)=sync_channel(1);
        let another=tx.clone();
        assert_eq!(offer(&tx,"a"),Outcome::Buffered);
        assert_eq!(offer(&another,"b"),Outcome::Full);
        assert_eq!(rx.try_recv().unwrap(),"a");
    }
    #[test] fn no_buffer_with_zero_capacity_and_no_waiting_receiver(){
        let (tx,_rx)=sync_channel(0);
        assert_eq!(offer(&tx,"a"),Outcome::Full);
    }
    #[test] fn demo_keeps_fifo_order_and_distinguishes_closed(){
        assert_eq!(demo(),[
            "Buffer capacity | 2","Send A | buffered","Send B | buffered",
            "Send C | full; not queued","Take A | received","Send C | buffered",
            "Take B | received","Take C | received","Send D | receiver closed"
        ]);
    }
}
