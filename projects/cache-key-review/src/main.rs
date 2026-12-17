use std::collections::{BTreeMap, BTreeSet};
use std::env;
use std::fs;
use std::process::ExitCode;

const HEADER: &str = "job\tkey\ttarget\ttoolchain\tprofile\tlock_id";
const DIMENSIONS: [&str; 4] = ["target", "toolchain", "profile", "lock_id"];

#[derive(Debug)]
struct Job<'a> {
    id: &'a str,
    key: &'a str,
    inputs: [&'a str; 4],
}

fn is_token(value: &str) -> bool {
    !value.is_empty()
        && value.len() <= 160
        && value.bytes().all(|b| b.is_ascii_alphanumeric() || b"_.-".contains(&b))
}

fn parse(input: &str) -> Result<Vec<Job<'_>>, String> {
    let mut lines = input.lines();
    if lines.next() != Some(HEADER) {
        return Err("line 1: expected the job/key/target/toolchain/profile/lock_id TSV header".into());
    }
    let mut seen = BTreeSet::new();
    let mut jobs = Vec::new();
    for (index, line) in lines.enumerate() {
        let n = index + 2;
        let fields: Vec<_> = line.split('\t').collect();
        let [id, key, target, toolchain, profile, lock_id] = fields.as_slice() else {
            return Err(format!("line {n}: expected 6 tab-separated fields"));
        };
        if let Some((field, _)) = fields.iter().enumerate().find(|(_, value)| !is_token(value)) {
            return Err(format!("line {n}: field {} is not a valid token", field + 1));
        }
        if !seen.insert(*id) {
            return Err(format!("line {n}: duplicate job ID {id}"));
        }
        jobs.push(Job { id, key, inputs: [target, toolchain, profile, lock_id] });
    }
    if jobs.is_empty() {
        return Err("expected at least one job after the header".into());
    }
    Ok(jobs)
}

fn report(jobs: &[Job<'_>]) -> (String, usize) {
    let mut groups = BTreeMap::<_, Vec<_>>::new();
    for job in jobs {
        groups.entry(job.key).or_default().push(job);
    }

    let mut blocks = Vec::new();
    for (key, mut members) in groups {
        let differing: Vec<_> = DIMENSIONS.iter().enumerate()
            .filter_map(|(i, label)| members.iter()
                .any(|j| j.inputs[i] != members[0].inputs[i])
                .then_some(*label))
            .collect();
        if differing.is_empty() {
            continue;
        }
        members.sort_unstable_by_key(|j| j.id);
        let ids = members.iter().map(|j| j.id).collect::<Vec<_>>().join(", ");
        blocks.push(format!("  {key} | {ids}\n    Inputs differ: {}", differing.join(", ")));
    }

    let count = blocks.len();
    let mut output = format!("Jobs checked: {}\nShared keys with differing inputs: {count}\n", jobs.len());
    if !blocks.is_empty() {
        output.push_str(&blocks.join("\n"));
        output.push('\n');
    }
    (output, count)
}

fn main() -> ExitCode {
    let mut args = env::args_os().skip(1);
    let Some(path) = args.next() else {
        eprintln!("Usage: cache-key-review <jobs.tsv>");
        return ExitCode::from(2);
    };
    if args.next().is_some() {
        eprintln!("Usage: cache-key-review <jobs.tsv>");
        return ExitCode::from(2);
    }

    let data = match fs::read_to_string(&path) {
        Ok(data) => data,
        Err(err) => {
            eprintln!("Could not read the UTF-8 manifest: {err}");
            return ExitCode::from(2);
        }
    };
    match parse(&data) {
        Ok(jobs) => {
            let (output, conflicts) = report(&jobs);
            print!("{output}");
            ExitCode::from(u8::from(conflicts != 0))
        }
        Err(err) => {
            eprintln!("{err}");
            ExitCode::from(2)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    const A: &str = "a\tshared\tlinux-x64\t1.92\trelease\tlock-a";
    const B: &str = "b\tshared\tlinux-x64\t1.92\trelease\tlock-b";
    const C: &str = "c\tshared\tlinux-arm64\t1.93\tdebug\tlock-a";

    #[test]
    fn compatible_duplicate_input_is_not_flagged() {
        let text = format!("{HEADER}\n{A}\nb\tshared\tlinux-x64\t1.92\trelease\tlock-a\n");
        assert_eq!(report(&parse(&text).unwrap()).1, 0);
    }

    #[test]
    fn ordering_and_crlf_do_not_change_report() {
        let normal = format!("{HEADER}\n{A}\n{B}\n{C}\n");
        let shuffled = format!("{HEADER}\r\n{C}\r\n{A}\r\n{B}\r\n");
        assert_eq!(report(&parse(&normal).unwrap()), report(&parse(&shuffled).unwrap()));
        assert!(report(&parse(&normal).unwrap()).0.contains("Inputs differ: target, toolchain, profile, lock_id"));
    }

    #[test]
    fn rejects_missing_extra_and_empty_fields() {
        for row in ["a\tb", "a\tb\tc\td\te\t", "a\tb\tc\td\te\tf\tg"] {
            assert!(parse(&format!("{HEADER}\n{row}")).unwrap_err().starts_with("line 2:"));
        }
    }

    #[test]
    fn duplicate_id_is_rejected_even_under_another_key() {
        let text = format!("{HEADER}\n{A}\na\tother\tlinux-x64\t1.92\trelease\tlock-a");
        assert_eq!(parse(&text).unwrap_err(), "line 3: duplicate job ID a");
    }

    #[test]
    fn rejects_empty_manifests_bad_headers_and_control_characters() {
        assert!(parse(&format!("{HEADER}\n")).is_err());
        assert!(parse("wrong\n").is_err());
        assert!(!is_token("target\u{001b}"));
    }

    #[test]
    fn counts_keys_not_pairs() {
        let text = format!("{HEADER}\n{A}\n{B}\n{C}");
        assert_eq!(report(&parse(&text).unwrap()).1, 1);
    }
}
