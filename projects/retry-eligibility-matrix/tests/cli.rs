use std::process::Command;

fn run(args: &[&str]) -> std::process::Output {
    Command::new(env!("CARGO_BIN_EXE_retry-eligibility-matrix"))
        .args(args).output().unwrap()
}

fn expect(args: &[&str], decision: &str, reason: &str) {
    let out = run(args);
    assert!(out.status.success());
    assert_eq!(String::from_utf8(out.stdout).unwrap(), format!("{decision}\t{reason}\n"));
    assert!(out.stderr.is_empty());
}

fn invalid(args: &[&str]) {
    let out = run(args);
    assert_eq!(out.status.code(), Some(2));
    assert!(out.stdout.is_empty());
    assert!(!out.stderr.is_empty());
}

macro_rules! case {
    ($name:ident, $m:literal, $event:literal, $ev:literal, $body:literal, $status:literal, $why:literal) => {
        #[test] fn $name() { expect(&[$m,$event,$ev,$body],$status,$why); }
    };
}

case!(get, "GET","no-response","unknown","replayable","CANDIDATE","method-idempotent");
case!(head, "HEAD","no-response","unknown","replayable","CANDIDATE","method-idempotent");
case!(options, "OPTIONS","no-response","unknown","replayable","CANDIDATE","method-idempotent");
case!(trace, "TRACE","no-response","unknown","replayable","CANDIDATE","method-idempotent");
case!(put, "PUT","no-response","unknown","replayable","CANDIDATE","method-idempotent");
case!(delete, "DELETE","no-response","unknown","replayable","CANDIDATE","method-idempotent");
case!(post_unknown, "POST","no-response","unknown","replayable","HOLD","original-effect-unknown");
case!(patch_unknown, "PATCH","no-response","unknown","replayable","HOLD","original-effect-unknown");
case!(connect_unknown, "CONNECT","no-response","unknown","replayable","HOLD","original-effect-unknown");
case!(post_contract, "POST","no-response","idempotent-contract","replayable","CANDIDATE","known-idempotent-semantics");
case!(patch_not_applied, "PATCH","no-response","not-applied","replayable","CANDIDATE","known-not-applied");
case!(put_not_replayable, "PUT","no-response","unknown","not-replayable","HOLD","request-not-reproducible");
case!(post_contract_not_replayable, "POST","no-response","idempotent-contract","not-replayable","HOLD","request-not-reproducible");
case!(response, "GET","response","unknown","replayable","REVIEW","response-outside-model");
case!(response_contract, "POST","response","idempotent-contract","replayable","REVIEW","response-outside-model");
case!(failed_retry, "GET","retry-failed","unknown","replayable","STOP","automatic-retry-already-failed");
case!(failed_retry_not_applied, "POST","retry-failed","not-applied","replayable","STOP","automatic-retry-already-failed");
#[test] fn bad_method() { invalid(&["get","no-response","unknown","replayable"]); }
#[test] fn extension_method() { invalid(&["CUSTOM","no-response","unknown","replayable"]); }
#[test] fn bad_event() { invalid(&["GET","timeout","unknown","replayable"]); }
#[test] fn bad_evidence() { invalid(&["GET","no-response","guessed","replayable"]); }
#[test] fn bad_body() { invalid(&["GET","no-response","unknown","unknown"]); }
#[test] fn missing_arg() { invalid(&["GET","no-response","unknown"]); }
#[test] fn extra_arg() { invalid(&["GET","no-response","unknown","replayable","extra"]); }
