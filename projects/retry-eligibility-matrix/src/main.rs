//! Local decision model; never performs an HTTP request.
use std::{env, process::ExitCode};

fn evaluate(args: &[String]) -> Result<(&'static str, &'static str), &'static str> {
    if args.len() != 4 {
        return Err("Usage: retry-eligibility-matrix METHOD EVENT EVIDENCE BODY");
    }
    let method = args[0].as_str();
    let default_idempotent = match method {
        "GET" | "HEAD" | "OPTIONS" | "TRACE" | "PUT" | "DELETE" => true,
        "POST" | "PATCH" | "CONNECT" => false,
        _ => return Err("Unsupported method (use uppercase standard methods)"),
    };
    let event = args[1].as_str();
    let evidence = args[2].as_str();
    let body = args[3].as_str();
    if !matches!(event, "no-response" | "response" | "retry-failed") {
        return Err("Invalid event");
    }
    if !matches!(evidence, "unknown" | "idempotent-contract" | "not-applied") {
        return Err("Invalid evidence");
    }
    if !matches!(body, "replayable" | "not-replayable") {
        return Err("Invalid body state");
    }

    // Only classify a first transport failure before any response is read.
    if event == "retry-failed" {
        return Ok(("STOP", "automatic-retry-already-failed"));
    }
    if event == "response" {
        return Ok(("REVIEW", "response-outside-model"));
    }
    if body == "not-replayable" {
        return Ok(("HOLD", "request-not-reproducible"));
    }
    if default_idempotent {
        return Ok(("CANDIDATE", "method-idempotent"));
    }
    match evidence {
        "idempotent-contract" => Ok(("CANDIDATE", "known-idempotent-semantics")),
        "not-applied" => Ok(("CANDIDATE", "known-not-applied")),
        _ => Ok(("HOLD", "original-effect-unknown")),
    }
}

fn main() -> ExitCode {
    let args: Vec<_> = env::args().skip(1).collect();
    match evaluate(&args) {
        Ok((classification, reason)) => {
            println!("{classification}\t{reason}");
            ExitCode::SUCCESS
        }
        Err(message) => {
            eprintln!("{message}");
            ExitCode::from(2)
        }
    }
}
