use std::{collections::BTreeMap, env, fs, process::ExitCode};

#[derive(Debug)]
struct Span<'a> {
    parent: &'a str,
    start: u64,
    end: u64,
    label: &'a str,
}

fn covered(mut intervals: Vec<(u64, u64)>) -> u64 {
    intervals.sort_unstable();
    let mut total = 0;
    let mut right = 0;
    for (lo, hi) in intervals {
        if hi > right {
            total += hi - lo.max(right);
            right = hi;
        }
    }
    total
}

fn report(raw: &str) -> Result<String, String> {
    let mut trace = None;
    let mut spans = BTreeMap::new();
    for (i, row) in raw.lines().enumerate() {
        let parts: Vec<_> = row.split('\t').collect();
        let [key, id, parent, start, end, label] = parts.as_slice() else {
            return Err(format!("line {}: expected six tab-separated fields", i + 1));
        };
        if [key, id, parent, label].iter().any(|s| s.trim().is_empty() || s.chars().any(char::is_control)) || *id == "-" {
            return Err(format!("line {}: blank field, control character or reserved ID", i + 1));
        }
        if *trace.get_or_insert(*key) != *key {
            return Err("expected exactly one trace".into());
        }
        let start = start.parse().map_err(|_| format!("line {}: invalid start", i + 1))?;
        let end = end.parse().map_err(|_| format!("line {}: invalid end", i + 1))?;
        if end < start {
            return Err(format!("line {}: end precedes start", i + 1));
        }
        if spans.insert(*id, Span { parent, start, end, label }).is_some() {
            return Err(format!("duplicate span ID: {id}"));
        }
    }
    let mut roots = spans.iter().filter(|(_, s)| s.parent == "-");
    let Some((&root_id, root)) = roots.next() else {
        return Err("expected one observed root; trace may be incomplete".into());
    };
    if roots.next().is_some() { return Err("expected only one root".into()); }
    for (id, s) in &spans {
        if s.parent != "-" && !spans.contains_key(s.parent) {
            return Err(format!("span {id} has a missing parent; trace is incomplete"));
        }
    }
    // Cache proven paths so deep traces don't require recursion or repeated full walks.
    let mut reaches_root = std::collections::BTreeSet::from([root_id]);
    for &id in spans.keys() {
        let mut path = std::collections::BTreeSet::new();
        let mut cursor = id;
        while !reaches_root.contains(cursor) {
            if !path.insert(cursor) { return Err(format!("cycle at span {cursor}")); }
            cursor = spans[cursor].parent;
        }
        reaches_root.extend(path);
    }
    let mut children: Vec<_> = spans.iter().filter(|(_, s)| s.parent == root_id).collect();
    children.sort_by_key(|(id, s)| (s.start, **id));
    let union = covered(children.iter().filter_map(|(_, s)| {
        let lo = s.start.max(root.start);
        let hi = s.end.min(root.end);
        (lo < hi).then_some((lo, hi))
    }).collect());
    let root_duration = root.end - root.start;
    let mut out = format!("{} request: {root_duration} ms\n", root.label);
    for (_, s) in &children {
        out.push_str(&format!("{}: [{}–{}) ms | {} ms\n", s.label, s.start, s.end, s.end - s.start));
    }
    if let Some((_, longest)) = children.iter().max_by_key(|(id, s)| (s.end - s.start, std::cmp::Reverse(**id))) {
        out.push_str(&format!("Longest observed child: {} ({} ms)\n", longest.label, longest.end - longest.start));
    }
    out.push_str(&format!("Covered by observed children: {union} ms\nOutside observed children: {} ms\n", root_duration - union));
    Ok(out)
}

fn main() -> ExitCode {
    let args: Vec<_> = env::args_os().skip(1).collect();
    if args.len() != 1 || args[0] == "--help" {
        eprintln!("Usage: trace-window <trace.tsv>");
        return if args.len() == 1 { ExitCode::SUCCESS } else { ExitCode::from(2) };
    }
    match fs::read_to_string(&args[0]).map_err(|e| e.to_string()).and_then(|input| report(&input)) {
        Ok(out) => { print!("{out}"); ExitCode::SUCCESS }
        Err(e) => { eprintln!("Trace error: {e}"); ExitCode::from(2) }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    const DEMO: &str = include_str!("../demo.tsv");
    #[test] fn overlapping_siblings_count_once() {
        let r = report(DEMO).unwrap();
        assert!(r.contains("Longest observed child: Database (300 ms)"));
        assert!(r.contains("children: 350 ms\nOutside observed children: 150 ms"));
    }
    #[test] fn line_order_does_not_change_report() {
        let s = DEMO.lines().rev().collect::<Vec<_>>().join("\n");
        assert_eq!(report(DEMO), report(&s));
    }
    #[test] fn outliving_child_retains_actual_duration() {
        let r = report("t\tr\t-\t50\t100\tRoot\nt\tc\tr\t20\t130\tChild").unwrap();
        assert!(r.contains("Child: [20–130) ms | 110 ms"));
        assert!(r.contains("children: 50 ms\nOutside observed children: 0 ms"));
    }
    #[test] fn no_overlap_outside_root() {
        let r = report("t\tr\t-\t50\t100\tRoot\nt\tc\tr\t100\t150\tChild").unwrap();
        assert!(r.contains("children: 0 ms\nOutside observed children: 50 ms"));
    }
    #[test] fn descendants_not_double_counted() {
        let r = report("t\tr\t-\t0\t500\tRoot\nt\ta\tr\t100\t200\tChild\nt\tb\ta\t50\t350\tGrandchild").unwrap();
        assert!(r.contains("children: 100 ms\nOutside observed children: 400 ms"));
    }
    #[test] fn duplicate_id_is_invalid() {
        assert!(report(&format!("{DEMO}{}", DEMO.lines().next().unwrap())).unwrap_err().contains("duplicate"));
    }
    #[test] fn missing_parent_is_partial() {
        assert!(report(&format!("{DEMO}trace\tmiss\tabsent\t1\t2\tLost")).unwrap_err().contains("incomplete"));
    }
    #[test] fn cycle_rejected() {
        assert!(report(&format!("{DEMO}trace\ta\tb\t0\t1\tA\ntrace\tb\ta\t0\t1\tB")).unwrap_err().contains("cycle"));
    }
    #[test] fn root_only_and_zero_length() {
        assert!(report("t\tr\t-\t0\t0\tRoot").unwrap().contains("Outside observed children: 0 ms"));
    }
    #[test] fn disjoint_touching_and_nested() {
        assert_eq!(covered(vec![(30,40),(10,20),(11,19),(20,21)]),21);
    }
    #[test] fn malformed_rows_are_rejected() {
        for s in ["", "t\tr", "t\tr\t-\t5\t4\tRoot", "t\tr\t-\tX\t4\tRoot",
            "t\tr\t-\t0\t4\tRoot\nx\ts\tr\t1\t2\tMix"] {
            assert!(report(s).is_err(), "{s}");
        }
    }
}
