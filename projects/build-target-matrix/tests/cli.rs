use std::{fs, process::{Command,Output}, sync::atomic::{AtomicUsize, Ordering}};
const P: &str = "os\tarch\ttoolchain\n";
const R: &str = "os\tarch\ttoolchain\tstatus\n";
static NEXT: AtomicUsize = AtomicUsize::new(0);
fn run(plan: &str, observed: &str) -> Output {
    let dir = std::env::temp_dir().join(format!("target-matrix-{}-{}",std::process::id(),NEXT.fetch_add(1,Ordering::Relaxed)));
    fs::create_dir(&dir).unwrap();
    let p=dir.join("plan.tsv"); let r=dir.join("results.tsv");
    fs::write(&p,plan).unwrap(); fs::write(&r,observed).unwrap();
    let out=Command::new(env!("CARGO_BIN_EXE_build-target-matrix")).args([&p,&r]).output().unwrap();
    fs::remove_dir_all(dir).unwrap(); out
}
fn check(p:&str,r:&str,code:i32,needle:&str) {
    let out=run(&format!("{P}{p}"),&format!("{R}{r}"));
    assert_eq!(out.status.code(),Some(code));
    if code==2 { assert!(out.stdout.is_empty()); assert!(String::from_utf8_lossy(&out.stderr).contains(needle)); }
    else {assert!(out.stderr.is_empty()); assert!(String::from_utf8_lossy(&out.stdout).contains(needle));}
}
#[test] fn exact_pass() { check("linux\tx64\tstable\n","linux\tx64\tstable\tpass\n",0,"RESULT\tCOMPLETE_PASS");}
#[test] fn missing() { check("linux\tx64\tstable\n","",1,"stable\tMISSING\t-");}
#[test] fn failure() { check("linux\tx64\tstable\n","linux\tx64\tstable\tfail\n",1,"stable\tFAIL\tfail");}
#[test] fn cancelled() { check("linux\tx64\tstable\n","linux\tx64\tstable\tcancelled\n",1,"stable\tCANCELLED\tcancelled");}
#[test] fn skipped() { check("linux\tx64\tstable\n","linux\tx64\tstable\tskipped\n",1,"stable\tSKIPPED\tskipped");}
#[test] fn duplicate_same_status() {check("linux\tx64\tstable\n","linux\tx64\tstable\tpass\nlinux\tx64\tstable\tpass\n",1,"AMBIGUOUS\tpass,pass");}
#[test] fn duplicate_conflict() {check("linux\tx64\tstable\n","linux\tx64\tstable\tpass\nlinux\tx64\tstable\tfail\n",1,"AMBIGUOUS\tfail,pass");}
#[test] fn unexpected_only() {check("linux\tx64\tstable\n","linux\tx64\tstable\tpass\nlinux\tx64\tbeta\tpass\n",1,"beta\tUNEXPECTED\tpass");}
#[test] fn unexpected_duplicates() {check("linux\tx64\tstable\n","linux\tx64\tbeta\tpass\nlinux\tx64\tbeta\tfail\n",1,"beta\tUNEXPECTED\tfail,pass");}
#[test] fn duplicate_plan() {check("linux\tx64\tstable\nlinux\tx64\tstable\n","",2,"plan line 3: duplicate");}
#[test] fn empty_plan() {check("","",2,"plan has no targets");}
#[test] fn exact_header() {let o=run("os\tarch\twrong\n",R);assert_eq!(o.status.code(),Some(2));assert!(o.stdout.is_empty());}
#[test] fn row_width() {check("linux\tx64\tstable\n","linux\tx64\tstable\tpass\textra\n",2,"invalid target row");}
#[test] fn invalid_status() {check("linux\tx64\tstable\n","linux\tx64\tstable\tPASS\n",2,"invalid status");}
#[test] fn invalid_target() {check("linux\tx64\t stable\n","",2,"invalid target row");}
#[test] fn deterministic_order() {
    let a=run(&format!("{P}windows\tx64\tstable\nlinux\tx64\tstable\n"),&format!("{R}windows\tx64\tstable\tpass\nlinux\tx64\tstable\tfail\n"));
    let b=run(&format!("{P}linux\tx64\tstable\nwindows\tx64\tstable\n"),&format!("{R}linux\tx64\tstable\tfail\nwindows\tx64\tstable\tpass\n"));
    assert_eq!(a.stdout,b.stdout);
}
#[test] fn no_partial_on_bad_last_row() {check("linux\tx64\tstable\n","linux\tx64\tstable\tpass\ninvalid\n",2,"line 3");}
#[test] fn crlf() {let o=run("os\tarch\ttoolchain\r\nlinux\tx64\tstable\r\n","os\tarch\ttoolchain\tstatus\r\nlinux\tx64\tstable\tpass\r\n");assert_eq!(o.status.code(),Some(0));}
#[test] fn distinct_tuple() {check("linux\tx64\tstable\nlinux\tx64\tbeta\n","linux\tx64\tstable\tpass\n",1,"beta\tMISSING");}
