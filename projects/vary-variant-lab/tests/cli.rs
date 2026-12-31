use std::{fs,process::Command,sync::atomic::{AtomicUsize,Ordering}};
static SEQ:AtomicUsize=AtomicUsize::new(0);
fn cli(vary:&str,a:&str,b:&str)->(bool,String,String){
    let d=std::env::temp_dir().join(format!("vary-fixture-{}-{}",std::process::id(),SEQ.fetch_add(1,Ordering::Relaxed)));
    fs::create_dir(&d).unwrap();
    let orig=d.join("stored.txt");let presented=d.join("presented.txt");
    fs::write(&orig,a).unwrap();fs::write(&presented,b).unwrap();
    let out=Command::new(env!("CARGO_BIN_EXE_vary-variant-lab")).arg(vary).arg(orig).arg(presented).output().unwrap();
    fs::remove_dir_all(d).unwrap();
    (out.status.success(),String::from_utf8(out.stdout).unwrap().trim().into(),String::from_utf8(out.stderr).unwrap())
}
macro_rules! check {($name:ident,$vary:expr,$a:expr,$b:expr,$want:expr)=>{#[test] fn $name(){let (ok,s,e)=cli($vary,$a,$b);assert!(ok,"{e}");assert_eq!(s,$want);}}}
macro_rules! rejects {($name:ident,$vary:expr,$a:expr,$b:expr,$want:expr)=>{#[test] fn $name(){let (ok,s,e)=cli($vary,$a,$b);assert!(!ok);assert_eq!(s,"");assert!(e.contains($want),"{e}");}}}
check!(same,"accept-language","Accept-Language: es","accept-language: es","EXACT_MATCH");
check!(case_sensitive_values,"x-demo","X-Demo: A","x-demo: a","REVIEW_VALUES");
check!(different_language,"accept-language","Accept-Language: en","Accept-Language: es","REVIEW_VALUES");
check!(absent_both,"accept","","","EXACT_MATCH");
check!(absent_empty,"accept","","Accept:","ABSENCE_NO_MATCH");
check!(empty_absent,"accept","Accept:","","ABSENCE_NO_MATCH");
check!(empty_both,"accept","Accept:","Accept: \t","EXACT_MATCH");
check!(ows,"accept","Accept:  text/html\t","accept:text/html","EXACT_MATCH");
check!(not_nominated,"accept","Accept: text/html\nX-Other: A","accept: text/html\nX-Other: B","EXACT_MATCH");
check!(star,"*","","","STAR_NO_MATCH");
check!(star_member,"accept,*","Accept: text/html","accept: text/html","STAR_NO_MATCH");
check!(two_fields,"Accept, Accept-Language","accept:text/html\naccept-language:en","accept:text/html\naccept-language:es","REVIEW_VALUES");
check!(nomination_duplicate,"Accept,accept","accept:text/html","accept:text/html","EXACT_MATCH");
check!(absent_precedence,"Accept, Accept-Language","accept:text/html\naccept-language:en","accept:application/json","ABSENCE_NO_MATCH");
check!(no_nomination,"","Accept: text/html","Accept: application/json","EXACT_MATCH");
rejects!(duplicate,"accept","Accept: a\naccept: b","","repeated field");
rejects!(bad_name,"accept","Ac cept:a","","invalid header");
rejects!(bad_value,"accept","Accept: café","","invalid header");
rejects!(no_colon,"accept","bad","","expected name: value");
rejects!(bad_vary,"accept,,accept","","","invalid Vary");
rejects!(bad_vary_space,"accept language","","","invalid Vary");
#[test] fn demo_entry(){let o=Command::new(env!("CARGO_BIN_EXE_vary-variant-lab")).arg("--demo").output().unwrap();assert!(o.status.success());let s=String::from_utf8(o.stdout).unwrap();assert_eq!(s.lines().count(),8);assert!(s.contains("Absent versus present empty\tABSENCE_NO_MATCH"));assert!(s.contains("Vary star\tSTAR_NO_MATCH"));}
#[test] fn bad_arity(){let o=Command::new(env!("CARGO_BIN_EXE_vary-variant-lab")).output().unwrap();assert_eq!(o.status.code(),Some(2));assert!(o.stdout.is_empty());}
