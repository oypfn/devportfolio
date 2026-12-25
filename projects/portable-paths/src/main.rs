use std::{env, fs, process::ExitCode};

fn main() -> ExitCode {
    let args: Vec<_> = env::args_os().skip(1).collect();
    if args.len() != 1 {
        eprintln!("Usage: portable-paths <manifest.txt>");
        return ExitCode::from(2);
    }
    match fs::read_to_string(&args[0]).map_err(|e| format!("cannot read manifest: {e}"))
        .and_then(|input| portable_paths::audit(&input))
    {
        Ok(report) => {
            print!("{}", report.render());
            ExitCode::from(u8::from(!report.findings.is_empty()))
        }
        Err(reason) => {
            eprintln!("{reason}");
            ExitCode::from(2)
        }
    }
}
