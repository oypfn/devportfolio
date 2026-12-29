use std::{cmp::Ordering, env, process::ExitCode};

#[derive(Debug, PartialEq, Eq, PartialOrd, Ord)]
enum Identifier<'a> {
    Numeric(u64),
    Text(&'a str),
}

#[derive(Debug)]
struct Version<'a> {
    core: [u64; 3],
    pre: Vec<Identifier<'a>>,
}

fn numeric(s: &str) -> Result<u64, &'static str> {
    if s.is_empty() || !s.bytes().all(|b| b.is_ascii_digit()) {
        return Err("expected ASCII decimal number");
    }
    if s.len() > 1 && s.starts_with('0') {
        return Err("numeric identifier has a leading zero");
    }
    s.parse().map_err(|_| "numeric identifier exceeds u64")
}

fn parts(s: &str) -> Result<Vec<&str>, &'static str> {
    s.split('.')
        .map(|p| {
            if p.is_empty() || !p.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-') {
                Err("empty or invalid identifier")
            } else {
                Ok(p)
            }
        })
        .collect()
}

fn parse(s: &str) -> Result<Version<'_>, &'static str> {
    let (main, metadata) = s.split_once('+').map_or((s, None), |(a, b)| (a, Some(b)));
    if let Some(build) = metadata {
        parts(build)?; // Validate, but ignore metadata in precedence.
    }
    let (core, pre) = main.split_once('-').map_or((main, None), |(a, b)| (a, Some(b)));
    let core: [u64; 3] = core
        .split('.')
        .map(numeric)
        .collect::<Result<Vec<_>, _>>()?
        .try_into()
        .map_err(|_| "expected major.minor.patch")?;
    let pre = match pre {
        None => Vec::new(),
        Some(p) => parts(p)?
            .into_iter()
            .map(|id| {
                if id.bytes().all(|b| b.is_ascii_digit()) {
                    numeric(id).map(Identifier::Numeric)
                } else {
                    Ok(Identifier::Text(id))
                }
            })
            .collect::<Result<_, _>>()?,
    };
    Ok(Version { core, pre })
}

fn precedence(a: &Version, b: &Version) -> Ordering {
    a.core.cmp(&b.core).then_with(|| match (a.pre.is_empty(), b.pre.is_empty()) {
        (true, false) => Ordering::Greater,
        (false, true) => Ordering::Less,
        _ => a.pre.cmp(&b.pre),
    })
}

fn symbol(order: Ordering) -> &'static str {
    match order {
        Ordering::Less => "<",
        Ordering::Equal => "=",
        Ordering::Greater => ">",
    }
}

fn run(args: &[String]) -> Result<(), String> {
    let [a, b] = args else {
        return Err("usage: version-order-lab LEFT RIGHT".into());
    };
    let left = parse(a).map_err(|e| format!("LEFT: {e}"))?;
    let right = parse(b).map_err(|e| format!("RIGHT: {e}"))?;
    println!("LEFT\t{a}");
    println!("RIGHT\t{b}");
    println!("STRING\t{}", symbol(a.cmp(b)));
    println!("PRECEDENCE\t{}", symbol(precedence(&left, &right)));
    Ok(())
}

fn main() -> ExitCode {
    match run(&env::args().skip(1).collect::<Vec<_>>()) {
        Ok(()) => ExitCode::SUCCESS,
        Err(e) => {
            eprintln!("{e}");
            ExitCode::from(2)
        }
    }
}
