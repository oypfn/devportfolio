use std::{collections::{BTreeMap,BTreeSet},env,fs,process::ExitCode};

type Headers = BTreeMap<String,String>;
fn token(s:&str)->bool {
    !s.is_empty() && s.bytes().all(|c| c.is_ascii_alphanumeric() || b"!#$%&'*+-.^`_|~".contains(&c))
}
fn ows(s:&str)->&str {s.trim_matches([' ','\t'])}
fn parse_headers(text:&str)->Result<Headers,String> {
    let mut result=Headers::new();
    for (i,line) in text.lines().enumerate() {
        let (name,value)=line.split_once(':').ok_or_else(||format!("line {}: expected name: value",i+1))?;
        if !token(name) || !value.bytes().all(|b| b==9 || (32..=126).contains(&b)) {
            return Err(format!("line {}: invalid header",i+1));
        }
        let name=name.to_ascii_lowercase();
        if result.insert(name.clone(),ows(value).into()).is_some() {
            return Err(format!("line {}: repeated field {}",i+1,name));
        }
    }
    Ok(result)
}
fn compare(vary:&str,stored:&Headers,presented:&Headers)->Result<&'static str,String>{
    let mut names=BTreeSet::new();
    // An empty input represents no nominated fields in this fixture format.
    if !ows(vary).is_empty() {
        for raw in vary.split(',') {
            let name=ows(raw);
            if !token(name) {return Err("invalid Vary field name".into())}
            names.insert(name.to_ascii_lowercase());
        }
    }
    if names.contains("*"){return Ok("STAR_NO_MATCH")}
    let (mut absent,mut different)=(false,false);
    for name in names {
        match (stored.get(&name),presented.get(&name)) {
            (None,None)=>{},
            (None,Some(_))|(Some(_),None)=>absent=true,
            (Some(a),Some(b)) if a!=b =>different=true,
            _=>{},
        }
    }
    if absent {Ok("ABSENCE_NO_MATCH")} else if different {Ok("REVIEW_VALUES")} else {Ok("EXACT_MATCH")}
}
fn run(vary:&str,stored:&str,presented:&str)->Result<&'static str,String>{
    compare(vary,&parse_headers(stored)?,&parse_headers(presented)?)
}
const DEMO:[(&str,&str,&str,&str);7]=[
    ("Same URI, different language","Accept-Language","Accept-Language: en","Accept-Language: es"),
    ("Same language, different unlisted field","Accept-Language","Accept-Language: en\nX-Demo: 1","accept-language: en\nx-demo: 2"),
    ("Absent versus present empty","Accept-Encoding","","Accept-Encoding:"),
    ("Absent in both","Accept-Encoding","","X-Demo: 5"),
    ("Vary star","*","Accept-Language: en","Accept-Language: en"),
    ("Two nominated fields differ","Accept, Accept-Language","Accept: text/html\nAccept-Language: en","Accept: application/json\nAccept-Language: es"),
    ("Case-insensitive names, trimmed OWS","AcCePt","Accept: text/html","accept:   text/html \t"),
];
fn main()->ExitCode{
    let args:Vec<_>=env::args().skip(1).collect();
    let result:Result<(),String>=(||{
        if args==["--demo"] {
            println!("CASE\tRESULT");
            for (label,vary,stored,presented) in DEMO {println!("{label}\t{}",run(vary,stored,presented)?);}
        } else if args.len()==3 {
            let orig=fs::read_to_string(&args[1]).map_err(|e|format!("stored fixture: {e}"))?;
            let next=fs::read_to_string(&args[2]).map_err(|e|format!("presented fixture: {e}"))?;
            println!("{}",run(&args[0],&orig,&next)?);
        } else {return Err("usage: vary-variant-lab <vary value or empty string> <stored.txt> <presented.txt> | --demo".into())}
        Ok(())
    })();
    match result {Ok(())=>ExitCode::SUCCESS,Err(e)=>{eprintln!("{e}");ExitCode::from(2)}}
}
