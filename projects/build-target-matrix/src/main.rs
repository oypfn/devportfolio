use std::collections::{BTreeMap, BTreeSet};
use std::env;
use std::fs;
use std::process::ExitCode;

type Target = (String, String, String);
const PLAN_HEADER: &str = "os\tarch\ttoolchain";
const RESULT_HEADER: &str = "os\tarch\ttoolchain\tstatus";
const STATUS: [&str; 4] = ["pass", "fail", "cancelled", "skipped"];

fn rows<'a>(input: &'a str, header: &str, width: usize) -> Result<Vec<Vec<&'a str>>, String> {
    let mut lines = input.lines();
    if lines.next() != Some(header) {
        return Err("line 1: wrong header".into());
    }
    lines.enumerate().map(|(i, line)| {
        let fields: Vec<_> = line.split('\t').collect();
        if fields.len() != width || fields[..3].iter().any(|f|
            f.is_empty() || !f.bytes().all(|b| b.is_ascii_alphanumeric() || b"-_.".contains(&b))) {
            return Err(format!("line {}: invalid target row", i + 2));
        }
        Ok(fields)
    }).collect()
}
fn target(fields: &[&str]) -> Target {
    (fields[0].into(), fields[1].into(), fields[2].into())
}
fn audit(plan: &str, results: &str) -> Result<(String, bool), String> {
    let mut expected = BTreeSet::new();
    for (i, row) in rows(plan, PLAN_HEADER, 3)?.iter().enumerate() {
        if !expected.insert(target(row)) {
            return Err(format!("plan line {}: duplicate target", i + 2));
        }
    }
    if expected.is_empty() { return Err("plan has no targets".into()); }
    let mut observed = BTreeMap::<Target, Vec<String>>::new();
    for (i, row) in rows(results, RESULT_HEADER, 4)?.iter().enumerate() {
        if !STATUS.contains(&row[3]) {
            return Err(format!("results line {}: invalid status", i + 2));
        }
        observed.entry(target(row)).or_default().push(row[3].into());
    }
    let keys: BTreeSet<_> = expected.iter().chain(observed.keys()).cloned().collect();
    let mut counts = [0usize; 7];
    let mut out = String::from("os\tarch\ttoolchain\tfinding\tobservations\n");
    for key in keys {
        let mut statuses = observed.get(&key).cloned().unwrap_or_default();
        statuses.sort();
        let finding = if !expected.contains(&key) { 6 } else if statuses.is_empty() { 4 }
            else if statuses.len() > 1 { 5 } else { STATUS.iter().position(|&s| s == statuses[0]).unwrap() };
        counts[finding] += 1;
        let label = ["PASS","FAIL","CANCELLED","SKIPPED","MISSING","AMBIGUOUS","UNEXPECTED"][finding];
        let detail = if statuses.is_empty() { "-".to_owned() } else { statuses.join(",") };
        out.push_str(&format!("{}\t{}\t{}\t{}\t{}\n",key.0,key.1,key.2,label,detail));
    }
    let ready = counts[0] == expected.len() && counts[6] == 0;
    out.push_str(&format!("SUMMARY\tplanned={}\tpass={}\tfail={}\tcancelled={}\tskipped={}\tmissing={}\tambiguous={}\tunexpected={}\n",
        expected.len(),counts[0],counts[1],counts[2],counts[3],counts[4],counts[5],counts[6]));
    out.push_str(if ready { "RESULT\tCOMPLETE_PASS\n" } else { "RESULT\tREVIEW\n" });
    Ok((out,ready))
}
fn run() -> Result<(String,bool),String> {
    let args: Vec<_> = env::args_os().skip(1).collect();
    if args.len()!=2 { return Err("usage: build-target-matrix PLAN.tsv RESULTS.tsv".into()); }
    let plan = fs::read_to_string(&args[0]).map_err(|e|format!("plan: {e}"))?;
    let results = fs::read_to_string(&args[1]).map_err(|e|format!("results: {e}"))?;
    audit(&plan,&results)
}
fn main() -> ExitCode {
    match run() {
        Ok((out,ready)) => { print!("{out}"); ExitCode::from(if ready {0} else {1}) }
        Err(e) => { eprintln!("ERROR: {e}"); ExitCode::from(2) }
    }
}
