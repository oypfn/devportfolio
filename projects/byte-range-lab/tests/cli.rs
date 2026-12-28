use std::process::Command;

fn run(args: &[&str]) -> (i32, String, String) {
    let o = Command::new(env!("CARGO_BIN_EXE_byte-range-lab")).args(args).output().unwrap();
    (o.status.code().unwrap(), String::from_utf8(o.stdout).unwrap(), String::from_utf8(o.stderr).unwrap())
}
fn ok(args: &[&str], expected: &str) {
    assert_eq!(run(args), (0, format!("{expected}\n"), String::new()));
}
fn error(args: &[&str], prefix: &str) {
    let (code, out, err) = run(args);
    assert_eq!(code, 2);
    assert!(out.is_empty());
    assert!(err.starts_with(prefix), "{err}");
}
#[test] fn no_range() { ok(&["1000"], "FULL\t1000 bytes\t-"); }
#[test] fn zero_no_range() { ok(&["0"], "FULL\t0 bytes\t-"); }
#[test] fn exact_single() { ok(&["1000", "bytes=0-0"], "PARTIAL\t1 bytes\tbytes 0-0/1000"); }
#[test] fn inclusive_range() { ok(&["1000", "bytes=100-199"], "PARTIAL\t100 bytes\tbytes 100-199/1000"); }
#[test] fn clamp_end() { ok(&["1000", "bytes=900-1500"], "PARTIAL\t100 bytes\tbytes 900-999/1000"); }
#[test] fn open_end() { ok(&["1000", "bytes=999-"], "PARTIAL\t1 bytes\tbytes 999-999/1000"); }
#[test] fn suffix() { ok(&["1000", "bytes=-128"], "PARTIAL\t128 bytes\tbytes 872-999/1000"); }
#[test] fn large_suffix() { ok(&["1000", "bytes=-5000"], "PARTIAL\t1000 bytes\tbytes 0-999/1000"); }
#[test] fn boundary_start() { ok(&["1000", "bytes=1000-"], "UNSATISFIABLE\t0 bytes\tbytes */1000"); }
#[test] fn zero_suffix() { ok(&["1000", "bytes=-0"], "UNSATISFIABLE\t0 bytes\tbytes */1000"); }
#[test] fn mixed_case() { ok(&["1000", "BYTES=000-01"], "PARTIAL\t2 bytes\tbytes 0-1/1000"); }
#[test] fn max_u64() { ok(&["18446744073709551615", "bytes=0-18446744073709551615"], "PARTIAL\t18446744073709551615 bytes\tbytes 0-18446744073709551614/18446744073709551615"); }
#[test] fn reversed() { error(&["1000", "bytes=200-199"], "INVALID"); }
#[test] fn malformed() { error(&["1000", "bytes=2--3"], "INVALID"); }
#[test] fn empty_suffix() { error(&["1000", "bytes=-"], "INVALID"); }
#[test] fn multi_range() { error(&["1000", "bytes=0-0,2-2"], "UNSUPPORTED"); }
#[test] fn other_unit() { error(&["1000", "items=0-2"], "UNSUPPORTED"); }
#[test] fn overflow() { error(&["1000", "bytes=0-18446744073709551616"], "UNSUPPORTED"); }
#[test] fn empty_representation_range() { error(&["0", "bytes=-3"], "UNSUPPORTED"); }
#[test] fn length_invalid() { error(&["-1"], "LENGTH"); }
#[test] fn bad_arity() { error(&[], "Usage:"); }
