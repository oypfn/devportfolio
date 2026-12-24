use std::process::Command;

fn run(args: &[&str]) -> std::process::Output {
    Command::new(env!("CARGO_BIN_EXE_route-match")).args(args).output().unwrap()
}

#[test]
fn actual_demo() {
    let out = run(&["demo/rules.tsv", "/api/v2", "/api/v2/items", "/api/v20", "/catalog"]);
    assert_eq!(out.status.code(), Some(1));
    assert_eq!(String::from_utf8(out.stdout).unwrap(),
        "request\ttarget\n/api/v2\tindex\n/api/v2/items\tv2\n/api/v20\tgeneral\n/catalog\t(no match)\n");
}
#[test]
fn all_hit() {
    let out = run(&["demo/rules.tsv", "/api/v2/"]);
    assert_eq!(out.status.code(), Some(0));
}
#[test]
fn validates_before_emitting_results() {
    let out = run(&["demo/rules.tsv", "/api/v2", "/api//v2"]);
    assert_eq!(out.status.code(), Some(2));
    assert!(out.stdout.is_empty());
    assert!(String::from_utf8(out.stderr).unwrap().contains("invalid request"));
}
#[test]
fn missing_rule_file() {
    assert_eq!(run(&["not-a-file.tsv", "/api"]).status.code(), Some(2));
}
