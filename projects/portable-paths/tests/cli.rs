use std::{fs, path::PathBuf, process::Command, sync::atomic::{AtomicUsize, Ordering}};

static NEXT: AtomicUsize = AtomicUsize::new(0);
struct Fixture(PathBuf);
impl Fixture {
    fn new(content: &str) -> Self {
        let path = std::env::temp_dir().join(format!("portable-paths-test-{}-{}.txt", std::process::id(), NEXT.fetch_add(1, Ordering::Relaxed)));
        fs::write(&path, content).unwrap();
        Self(path)
    }
}
impl Drop for Fixture { fn drop(&mut self) { let _ = fs::remove_file(&self.0); } }

#[test]
fn actual_demo() {
    let result = Command::new(env!("CARGO_BIN_EXE_portable-paths")).arg("demo/files.txt").output().unwrap();
    assert_eq!(result.status.code(), Some(1));
    assert_eq!(String::from_utf8(result.stdout).unwrap(), "7 FILES | 3 FINDINGS\nCASE\tassets/logo.svg\tassets/Logo.svg | assets/logo.svg\nCASE\tdocs\tDocs | docs\nRESERVED\texports/NUL.txt\tdevice-name component \"NUL.txt\"\n");
    assert!(result.stderr.is_empty());
}
#[test]
fn clean_does_not_modify_manifest() {
    let file = Fixture::new("one/Log.txt\ntwo/log.txt\n");
    let before = fs::read(&file.0).unwrap();
    let output = Command::new(env!("CARGO_BIN_EXE_portable-paths")).arg(&file.0).output().unwrap();
    assert_eq!(output.status.code(), Some(0));
    assert_eq!(String::from_utf8(output.stdout).unwrap(), "2 FILES | 0 FINDINGS\n");
    assert_eq!(fs::read(&file.0).unwrap(), before);
}
#[test]
fn invalid_fails_without_partial_report() {
    let file = Fixture::new("NUL\n../bad\n");
    let output = Command::new(env!("CARGO_BIN_EXE_portable-paths")).arg(&file.0).output().unwrap();
    assert_eq!(output.status.code(), Some(2));
    assert!(output.stdout.is_empty());
    assert!(String::from_utf8(output.stderr).unwrap().contains("line 2"));
}
#[test]
fn missing_argument_fails() {
    let output = Command::new(env!("CARGO_BIN_EXE_portable-paths")).output().unwrap();
    assert_eq!(output.status.code(), Some(2));
    assert!(output.stdout.is_empty());
    assert!(String::from_utf8(output.stderr).unwrap().contains("Usage:"));
}
