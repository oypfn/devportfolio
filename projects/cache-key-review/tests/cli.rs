use std::process::Command;

fn run(args: &[&str]) -> std::process::Output {
    Command::new(env!("CARGO_BIN_EXE_cache-key-review"))
        .args(args)
        .output()
        .unwrap()
}

#[test]
fn coarse_key_flags_only_the_shared_linux_key() {
    let out = run(&["examples/coarse.tsv"]);
    assert_eq!(out.status.code(), Some(1));
    assert!(out.stderr.is_empty());
    assert_eq!(String::from_utf8(out.stdout).unwrap(), concat!(
        "Jobs checked: 4\n",
        "Shared keys with differing inputs: 1\n",
        "  linux-release | linux-baseline, linux-rebuild, linux-rerun\n",
        "    Inputs differ: lock_id\n",
    ));
}

#[test]
fn scoped_keys_keep_the_identical_rerun_with_no_conflict() {
    let out = run(&["examples/scoped.tsv"]);
    assert!(out.status.success());
    assert!(out.stderr.is_empty());
    assert_eq!(out.stdout, b"Jobs checked: 4\nShared keys with differing inputs: 0\n");
}

#[test]
fn wrong_arity_is_not_an_audit_result() {
    for args in [&[][..], &["examples/coarse.tsv", "extra"][..]] {
        let out = run(args);
        assert_eq!(out.status.code(), Some(2));
        assert!(out.stdout.is_empty());
        assert!(out.stderr.starts_with(b"Usage:"));
    }
}

#[test]
fn missing_file_produces_error_without_a_partial_report() {
    let out = run(&["examples/not-present.tsv"]);
    assert_eq!(out.status.code(), Some(2));
    assert!(out.stdout.is_empty());
    assert!(out.stderr.starts_with(b"Could not read"));
}
