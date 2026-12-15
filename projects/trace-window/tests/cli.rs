use std::process::Command;

#[test]
fn cli_reports_the_checked_example() {
    let out = Command::new(env!("CARGO_BIN_EXE_trace-window")).arg("demo.tsv").output().unwrap();
    assert!(out.status.success());
    assert!(String::from_utf8_lossy(&out.stdout).contains("Covered by observed children: 350 ms"));
    assert!(out.stderr.is_empty());
}

#[test]
fn file_error_has_no_partial_report() {
    let out = Command::new(env!("CARGO_BIN_EXE_trace-window")).arg("not-a-trace.tsv").output().unwrap();
    assert_eq!(out.status.code(), Some(2));
    assert!(out.stdout.is_empty());
    assert!(String::from_utf8_lossy(&out.stderr).starts_with("Trace error:"));
}
