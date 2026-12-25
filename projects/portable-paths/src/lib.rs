//! A read-only audit of a deliberately restricted ASCII file-manifest format.
use std::collections::{BTreeMap, BTreeSet};

#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord)]
pub struct Finding {
    pub kind: &'static str,
    pub key: String,
    pub detail: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Report {
    pub entries: usize,
    pub findings: Vec<Finding>,
}

#[derive(Debug, Default)]
struct Prefix {
    spellings: BTreeSet<String>,
    file: bool,
    dir: bool,
}

fn reserved(component: &str) -> bool {
    let base = component.split('.').next().unwrap().to_ascii_uppercase();
    matches!(base.as_str(), "CON" | "PRN" | "AUX" | "NUL")
        || (base.len() == 4
            && (base.starts_with("COM") || base.starts_with("LPT"))
            && (b'1'..=b'9').contains(&base.as_bytes()[3]))
}

fn issue(kind: &'static str, key: impl Into<String>, detail: impl Into<String>) -> Finding {
    Finding { kind, key: key.into(), detail: detail.into() }
}

fn structural_error(path: &str) -> Option<&'static str> {
    if path.is_empty() { return Some("empty path"); }
    if !path.bytes().all(|b| (32..=126).contains(&b)) { return Some("non-printable or non-ASCII input"); }
    if path.contains('\\') || path.contains(':') { return Some("backslash or colon is outside the manifest format"); }
    if path.split('/').any(|p| p.is_empty() || p == "." || p == "..") {
        return Some("expected non-empty relative components; no dot segments");
    }
    None
}

/// Parse newline-separated file paths. Reject malformed lines and duplicates before analysis.
/// Every prefix is treated as an implied directory except each final component, a file.
pub fn audit(manifest: &str) -> Result<Report, String> {
    let mut files = BTreeSet::new();
    for (i, path) in manifest.lines().enumerate() {
        if let Some(reason) = structural_error(path) {
            return Err(format!("line {}: {}", i + 1, reason));
        }
        if !files.insert(path) {
            return Err(format!("line {}: duplicate exact path {:?}", i + 1, path));
        }
    }
    if files.is_empty() { return Err("manifest is empty".into()); }
    let mut prefixes: BTreeMap<String, Prefix> = BTreeMap::new();
    let mut findings = Vec::new();
    let mut names_checked = BTreeSet::new();
    for path in &files {
        let parts: Vec<_> = path.split('/').collect();
        let mut original = String::new();
        for (i, component) in parts.iter().enumerate() {
            if i > 0 { original.push('/'); }
            original.push_str(component);
            let folded = original.to_ascii_lowercase();
            let prefix = prefixes.entry(folded).or_default();
            prefix.spellings.insert(original.clone());
            if i + 1 == parts.len() { prefix.file = true; } else { prefix.dir = true; }
            if names_checked.insert(original.clone()) {
                if reserved(component) {
                    findings.push(issue("RESERVED", original.clone(), format!("device-name component {:?}", component)));
                }
                if component.ends_with(' ') || component.ends_with('.') {
                    findings.push(issue("TRAILING", original.clone(), "ends with a space or period"));
                }
                if component.contains(['<','>','"','|','?','*']) {
                    findings.push(issue("CHARACTER", original.clone(), "contains a restricted character"));
                }
            }
        }
    }
    // Report spelling conflicts at the first differing component for each branch.
    // Avoid flooding descendants whose only difference comes from an already reported ancestor.
    for (key, prefix) in prefixes {
        let last_spellings: BTreeSet<_> = prefix.spellings.iter()
            .map(|p| p.rsplit('/').next().unwrap()).collect();
        if last_spellings.len() > 1 {
            findings.push(issue("CASE", key.clone(), prefix.spellings.into_iter().collect::<Vec<_>>().join(" | ")));
        }
        if prefix.file && prefix.dir {
            findings.push(issue("FILE-DIR", key, "listed file is also an implied directory"));
        }
    }
    findings.sort();
    Ok(Report { entries: files.len(), findings })
}

impl Report {
    pub fn render(&self) -> String {
        let mut result = format!("{} FILES | {} FINDINGS\n", self.entries, self.findings.len());
        for finding in &self.findings {
            result.push_str(&format!("{}\t{}\t{}\n", finding.kind, finding.key, finding.detail));
        }
        result
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn kinds(input: &str) -> Vec<&'static str> {
        audit(input).unwrap().findings.into_iter().map(|f| f.kind).collect()
    }
    #[test] fn case_collision() {
        let r = audit("docs/Readme.md\ndocs/README.md").unwrap();
        assert_eq!(r.findings, vec![issue("CASE", "docs/readme.md", "docs/README.md | docs/Readme.md")]);
    }
    #[test] fn directory_collision_not_flooded() {
        let r = audit("Docs/a.txt\ndocs/b.txt\nDocs/same.txt\ndocs/same.txt").unwrap();
        assert_eq!(r.findings, vec![issue("CASE", "docs", "Docs | docs")]);
    }
    #[test] fn different_directories() { assert!(kinds("a/Log.txt\nb/log.txt").is_empty()); }
    #[test] fn reserved_with_extension() { assert_eq!(kinds("notes/nUl.tar.gz"), vec!["RESERVED"]); }
    #[test] fn reserved_directory_once() {
        let r = audit("AUX/a.txt\nAUX/b.txt").unwrap();
        assert_eq!(r.findings, vec![issue("RESERVED","AUX","device-name component \"AUX\"")]);
    }
    #[test] fn device_boundaries() {
        assert_eq!(kinds("COM1\nLPT9.txt\nPRN"), vec!["RESERVED","RESERVED","RESERVED"]);
        assert!(kinds("COM0\nCOM10\nLPT0\nLPT10\nNULled\nauxiliary").is_empty());
    }
    #[test] fn trailing_and_characters() { assert_eq!(kinds("a./b\nc?d\nend "), vec!["CHARACTER","TRAILING","TRAILING"]); }
    #[test] fn dot_first_is_allowed() { assert!(kinds(".temp\n.hidden/file.txt").is_empty()); }
    #[test] fn file_directory_conflict() { assert_eq!(kinds("cache\nCACHE/a"), vec!["CASE","FILE-DIR"]); }
    #[test] fn malformed_structure() {
        for p in ["", "/a", "./a", "a/../b", "a//b", "a/", "C:/a", "a\\b", "a\tb", "café", "COM¹"] {
            assert!(audit(p).is_err(), "{p:?}");
        }
    }
    #[test] fn duplicate_has_line() { assert_eq!(audit("one\none").unwrap_err(), "line 2: duplicate exact path \"one\""); }
    #[test] fn deterministic() { assert_eq!(audit("NUL\nA\na"), audit("a\nNUL\nA")); }
    #[test] fn crlf() { assert_eq!(audit("a\r\nb\r\n"), audit("a\nb\n")); }
}
