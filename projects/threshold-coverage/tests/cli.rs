use std::{fs, path::PathBuf, process::{Command, Output}, sync::atomic::{AtomicUsize, Ordering}};

static NEXT: AtomicUsize = AtomicUsize::new(0);
const HEADER: &str = "replica\tle_ms\tcount\n";
const DEMO: &str = include_str!("../fixtures/checkout.tsv");

fn cli(tsv: &str, threshold: &str) -> Output {
    let path: PathBuf = std::env::temp_dir().join(format!(
        "threshold-coverage-test-{}-{}.tsv", std::process::id(), NEXT.fetch_add(1, Ordering::Relaxed)
    ));
    fs::write(&path, tsv).unwrap();
    let result = Command::new(env!("CARGO_BIN_EXE_threshold-coverage"))
        .arg(&path).arg(threshold).output().unwrap();
    fs::remove_file(path).unwrap();
    result
}

fn ok(tsv: &str) -> String {
    let result = cli(tsv, "250");
    assert!(result.status.success(), "{:?}", result);
    assert!(result.stderr.is_empty());
    String::from_utf8(result.stdout).unwrap()
}

fn fail(tsv: &str, threshold: &str, error: &str) {
    let result = cli(tsv, threshold);
    assert_eq!(result.status.code(), Some(2));
    assert!(result.stdout.is_empty());
    let stderr = String::from_utf8(result.stderr).unwrap();
    assert!(stderr.contains(error), "{stderr}");
}

#[test]
fn exact_demo_is_weighted_and_allows_different_other_buckets() {
    assert_eq!(ok(DEMO), "Threshold: <= 250 ms\na: 45/50 (90.00%)\nb: 15/20 (75.00%)\nCombined: 60/70 (85.71%)\n");
}
#[test]
fn different_row_order_is_immaterial() {
    assert_eq!(ok(&format!("{HEADER}b\t+Inf\t20\nb\t250\t15\na\t+Inf\t50\na\t250\t45\n")), ok(DEMO));
}
#[test]
fn missing_exact_cutoff_no_partial_stdout() {
    fail(include_str!("../fixtures/missing-cutoff.tsv"), "250", "b: missing exact bucket <= 250 ms");
}
#[test]
fn duplicate_canonical_boundaries_are_rejected() {
    fail(&format!("{HEADER}a\t250\t1\na\t0250\t1\n"), "250", "duplicate replica boundary");
}
#[test]
fn missing_total_is_rejected() {
    fail(&format!("{HEADER}a\t250\t2\n"), "250", "missing +Inf");
}
#[test]
fn duplicate_total_is_rejected() {
    fail(&format!("{HEADER}a\t+Inf\t2\na\t+Inf\t2\n"), "250", "duplicate replica boundary");
}
#[test]
fn decreasing_finite_counts_are_rejected() {
    fail(&format!("{HEADER}a\t250\t2\na\t500\t1\na\t+Inf\t3\n"), "250", "must be cumulative");
}
#[test]
fn count_past_total_is_rejected() {
    fail(&format!("{HEADER}a\t250\t3\na\t+Inf\t2\n"), "250", "must be cumulative");
}
#[test]
fn empty_population_is_not_zero_percent() {
    assert!(ok(&format!("{HEADER}a\t250\t0\na\t+Inf\t0\n")).ends_with("Combined: 0/0 (n/a)\n"));
}
#[test]
fn sums_can_exceed_u64() {
    let max = u64::MAX;
    let tsv = format!("{HEADER}a\t250\t{max}\na\t+Inf\t{max}\nb\t250\t{max}\nb\t+Inf\t{max}\n");
    assert!(ok(&tsv).ends_with("Combined: 36893488147419103230/36893488147419103230 (100.00%)\n"));
}
#[test]
fn wrong_header_and_negative_threshold_are_rejected() {
    fail("not-a-header\n", "250", "expected header");
    fail(DEMO, "-1", "invalid threshold");
}
#[test]
fn one_mebibyte_limit_is_enforced() {
    fail(&"a".repeat(1_048_577), "250", "at most 1 MiB");
}
