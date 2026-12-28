use std::{env, process::ExitCode};

#[derive(Debug)]
enum Selection {
    Full(u64),
    Partial { first: u64, last: u64, size: u64 },
    Unsatisfiable(u64),
    Invalid(&'static str),
    Unsupported(&'static str),
}

fn decimal(s: &str) -> Result<u64, Selection> {
    if s.is_empty() || !s.bytes().all(|b| b.is_ascii_digit()) {
        return Err(Selection::Invalid("expected decimal digits"));
    }
    // This bounded lab explicitly declines numbers beyond its numeric model.
    s.parse().map_err(|_| Selection::Unsupported("number exceeds u64"))
}

fn select(size: u64, range: Option<&str>) -> Selection {
    let Some(range) = range else { return Selection::Full(size) };
    if size == 0 {
        return Selection::Unsupported("range selection of empty representations is outside this lab");
    }
    let Some((unit, spec)) = range.split_once('=') else {
        return Selection::Invalid("expected unit=range");
    };
    if !unit.eq_ignore_ascii_case("bytes") {
        return Selection::Unsupported("range unit");
    }
    if spec.contains(',') {
        return Selection::Unsupported("multiple ranges");
    }
    let Some((left, right)) = spec.split_once('-') else {
        return Selection::Invalid("expected a dash");
    };
    let choose = || -> Result<Selection, Selection> {
        if left.is_empty() {
            let suffix = decimal(right)?;
            if suffix == 0 { return Ok(Selection::Unsatisfiable(size)); }
            return Ok(Selection::Partial { first: size.saturating_sub(suffix), last: size - 1, size });
        }
        let first = decimal(left)?;
        let end = if right.is_empty() { None } else { Some(decimal(right)?) };
        if end.is_some_and(|last| last < first) {
            return Err(Selection::Invalid("end precedes start"));
        }
        if first >= size { return Ok(Selection::Unsatisfiable(size)); }
        let last = end.unwrap_or(size - 1).min(size - 1);
        Ok(Selection::Partial { first, last, size })
    };
    choose().unwrap_or_else(|e| e)
}

fn main() -> ExitCode {
    let args: Vec<_> = env::args().skip(1).collect();
    if !(1..=2).contains(&args.len()) {
        eprintln!("Usage: byte-range-lab LENGTH [bytes=START-END]");
        return ExitCode::from(2);
    }
    let size = match decimal(&args[0]) {
        Ok(v) => v,
        Err(_) => {
            eprintln!("LENGTH must be a decimal u64");
            return ExitCode::from(2);
        }
    };
    match select(size, args.get(1).map(String::as_str)) {
        Selection::Full(size) => println!("FULL\t{size} bytes\t-"),
        Selection::Partial { first, last, size } => {
            println!("PARTIAL\t{} bytes\tbytes {first}-{last}/{size}", last - first + 1);
        }
        Selection::Unsatisfiable(size) => println!("UNSATISFIABLE\t0 bytes\tbytes */{size}"),
        Selection::Invalid(reason) => {
            eprintln!("INVALID\t{reason}");
            return ExitCode::from(2);
        }
        Selection::Unsupported(reason) => {
            eprintln!("UNSUPPORTED\t{reason}");
            return ExitCode::from(2);
        }
    }
    ExitCode::SUCCESS
}
