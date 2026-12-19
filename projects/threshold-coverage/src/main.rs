use std::{collections::BTreeMap, env, fs, process::ExitCode};

#[derive(Debug, Default)]
struct Histogram {
    finite: BTreeMap<u64, u64>,
    total: Option<u64>,
}

fn uint(value: &str) -> Option<u64> {
    if value.is_empty() || !value.bytes().all(|b| b.is_ascii_digit()) {
        return None;
    }
    value.parse().ok()
}

fn parse(tsv: &str) -> Result<BTreeMap<&str, Histogram>, String> {
    let mut lines = tsv.lines();
    if lines.next() != Some("replica\tle_ms\tcount") {
        return Err("expected header: replica, le_ms, count (tab-separated)".into());
    }
    let mut replicas: BTreeMap<_, Histogram> = BTreeMap::new();
    for (i, line) in lines.enumerate() {
        let row: Vec<_> = line.split('\t').collect();
        let err = |why: &str| format!("line {}: {why}", i + 2);
        if row.len() != 3 {
            return Err(err("expected three columns"));
        }
        let name = row[0];
        if name.is_empty()
            || !name
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_'))
        {
            return Err(err("invalid replica ID"));
        }
        let count = uint(row[2]).ok_or_else(|| err("invalid count"))?;
        let histogram = replicas.entry(name).or_default();
        let previous = if row[1] == "+Inf" {
            histogram.total.replace(count)
        } else {
            let upper = uint(row[1]).ok_or_else(|| err("invalid upper boundary"))?;
            histogram.finite.insert(upper, count)
        };
        if previous.is_some() {
            return Err(err("duplicate replica boundary"));
        }
    }
    if replicas.is_empty() {
        return Err("no replicas supplied".into());
    }
    Ok(replicas)
}

fn percent(within: u128, total: u128) -> String {
    if total == 0 {
        return "n/a".into();
    }
    // Nearest hundredth of a percent; ties round up. Total input is bounded.
    let scaled = (within * 10_000 + total / 2) / total;
    format!("{}.{:02}%", scaled / 100, scaled % 100)
}

fn report(tsv: &str, threshold: u64) -> Result<String, String> {
    let replicas = parse(tsv)?;
    let mut output = format!("Threshold: <= {threshold} ms\n");
    let (mut combined, mut overall) = (0_u128, 0_u128);
    for (replica, histogram) in replicas {
        let total = histogram
            .total
            .ok_or_else(|| format!("{replica}: missing +Inf total"))?;
        let mut previous = 0;
        for &count in histogram.finite.values() {
            if count < previous || count > total {
                return Err(format!("{replica}: counts must be cumulative through +Inf"));
            }
            previous = count;
        }
        let &within = histogram
            .finite
            .get(&threshold)
            .ok_or_else(|| format!("{replica}: missing exact bucket <= {threshold} ms"))?;
        let (within, total) = (u128::from(within), u128::from(total));
        combined += within;
        overall += total;
        output.push_str(&format!("{replica}: {within}/{total} ({})\n", percent(within, total)));
    }
    output.push_str(&format!("Combined: {combined}/{overall} ({})\n", percent(combined, overall)));
    Ok(output)
}

fn run() -> Result<String, String> {
    let args: Vec<_> = env::args_os().skip(1).collect();
    if args.len() != 2 {
        return Err("usage: threshold-coverage <snapshot.tsv> <threshold-ms>".into());
    }
    let threshold = args[1].to_str().and_then(uint).ok_or("invalid threshold")?;
    let path = &args[0];
    let meta = fs::metadata(path).map_err(|e| format!("cannot read input: {e}"))?;
    if !meta.is_file() || meta.len() > 1_048_576 {
        return Err("input must be a regular TSV file of at most 1 MiB".into());
    }
    use std::io::Read;
    let mut tsv = String::new();
    fs::File::open(path)
        .and_then(|f| f.take(1_048_577).read_to_string(&mut tsv))
        .map_err(|e| format!("cannot read UTF-8 input: {e}"))?;
    if tsv.len() > 1_048_576 {
        return Err("input exceeds 1 MiB".into());
    }
    report(&tsv, threshold)
}

fn main() -> ExitCode {
    match run() {
        Ok(result) => {
            print!("{result}");
            ExitCode::SUCCESS
        }
        Err(error) => {
            eprintln!("{error}");
            ExitCode::from(2)
        }
    }
}
