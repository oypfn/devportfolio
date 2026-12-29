use std::process::Command;

fn run(args: &[&str]) -> std::process::Output {
    Command::new(env!("CARGO_BIN_EXE_version-order-lab"))
        .args(args).output().unwrap()
}

fn relation(a: &str, b: &str, lexical: &str, semantic: &str) {
    let out = run(&[a, b]);
    assert!(out.status.success());
    assert_eq!(
        String::from_utf8(out.stdout).unwrap(),
        format!("LEFT\t{a}\nRIGHT\t{b}\nSTRING\t{lexical}\nPRECEDENCE\t{semantic}\n")
    );
    assert!(out.stderr.is_empty());
}

fn invalid(s: &str) {
    let out = run(&[s, "1.0.0"]);
    assert_eq!(out.status.code(), Some(2), "{s}");
    assert!(out.stdout.is_empty(), "{s}");
    assert!(String::from_utf8(out.stderr).unwrap().starts_with("LEFT: "), "{s}");
}

#[test] fn minor_numeric() { relation("1.9.0", "1.10.0", ">", "<"); }
#[test] fn major_numeric() { relation("9.0.0", "10.0.0", ">", "<"); }
#[test] fn patch_numeric() { relation("1.0.9", "1.0.10", ">", "<"); }
#[test] fn prerelease_numeric() { relation("2.0.0-rc.2", "2.0.0-rc.10", ">", "<"); }
#[test] fn normal_over_pre() { relation("2.0.0", "2.0.0-rc.10", "<", ">"); }
#[test] fn metadata_ignored() { relation("2.0.0+007", "2.0.0+009", "<", "="); }
#[test] fn metadata_with_pre() { relation("2.0.0-a+1", "2.0.0-a+2", "<", "="); }
#[test] fn numeric_before_text() { relation("1.0.0-9", "1.0.0-1a", ">", "<"); }
#[test] fn ascii_text_order() { relation("1.0.0-A", "1.0.0-a", "<", "<"); }
#[test] fn prefix_shorter() { relation("1.0.0-alpha", "1.0.0-alpha.1", "<", "<"); }
#[test] fn core_before_pre() { relation("2.0.0-x", "1.99.99", ">", ">"); }
#[test] fn exact_equal() { relation("0.0.0", "0.0.0", "=", "="); }
#[test] fn numeric_limit() { relation("18446744073709551615.0.0", "9.0.0", "<", ">"); }
#[test] fn reject_core_shape() { for s in ["1.0", "1.0.0.0", "v1.0.0", "1..0", "-1.0.0"] { invalid(s); } }
#[test] fn reject_leading_zero() { for s in ["01.0.0", "1.0.0-01", "1.0.0-rc.00"] { invalid(s); } }
#[test] fn reject_invalid_identifiers() { for s in ["1.0.0-", "1.0.0+", "1.0.0-a..b", "1.0.0+foo+", "1.0.0-a_b", "1.0.0-é", " 1.0.0"] { invalid(s); } }
#[test] fn reject_overflow() { for s in ["18446744073709551616.0.0", "1.0.0-18446744073709551616"] { invalid(s); } }
#[test] fn valid_hyphen_text() { relation("1.0.0--", "1.0.0-01z", "<", "<"); }
#[test] fn right_invalid() { let out = run(&["1.0.0", "bad"]); assert_eq!(out.status.code(), Some(2)); assert!(out.stdout.is_empty()); assert!(String::from_utf8(out.stderr).unwrap().starts_with("RIGHT: ")); }
#[test] fn wrong_number_of_args() { for args in [vec![], vec!["1.0.0"], vec!["1.0.0", "2.0.0", "3.0.0"]] { let out = run(&args); assert_eq!(out.status.code(), Some(2)); assert!(out.stdout.is_empty()); } }
