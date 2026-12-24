use std::{env, fs, process::ExitCode};
fn run() -> Result<bool, String> {
    let args: Vec<_> = env::args().skip(1).collect();
    if args.len() < 2 { return Err("usage: route-match RULES.tsv PATH [PATH ...]".into()); }
    let rules = route_match::read_rules(&fs::read_to_string(&args[0]).map_err(|e| e.to_string())?)?;
    let matched = args[1..].iter().map(|p| route_match::choose(&rules, p)).collect::<Result<Vec<_>, _>>()?;
    println!("request\ttarget");
    for (p, hit) in args[1..].iter().zip(matched.iter()) {
        println!("{p}\t{}", hit.unwrap_or("(no match)"));
    }
    Ok(matched.iter().all(Option::is_some))
}
fn main() -> ExitCode {
    match run() {
        Ok(true) => ExitCode::SUCCESS,
        Ok(false) => ExitCode::from(1),
        Err(e) => { eprintln!("{e}"); ExitCode::from(2) }
    }
}
