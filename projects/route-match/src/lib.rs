use std::collections::HashSet;

#[derive(Clone, Copy, Debug, Eq, PartialEq, Hash)]
enum Kind { Exact, Prefix }

#[derive(Debug)]
pub struct Rule {
    kind: Kind,
    path: String,
    target: String,
}

fn path_valid(path: &str) -> bool {
    if !path.starts_with('/') || path.contains("//") { return false; }
    if path == "/" { return true; }
    path.trim_end_matches('/')[1..].split('/').all(|segment|
        !segment.is_empty() && segment != "." && segment != ".." &&
        segment.bytes().all(|b| b.is_ascii_alphanumeric() || b"-_.~".contains(&b)))
}

pub fn read_rules(input: &str) -> Result<Vec<Rule>, String> {
    let mut rules = Vec::new();
    let mut seen = HashSet::new();
    for (i, line) in input.lines().enumerate() {
        let n = i + 1;
        let fields: Vec<_> = line.split('\t').collect();
        let [kind, path, target] = fields.as_slice() else {
            return Err(format!("line {n}: expected kind, path, target separated by tabs"));
        };
        let kind = match *kind {
            "exact" => Kind::Exact,
            "prefix" => Kind::Prefix,
            _ => return Err(format!("line {n}: unknown match kind")),
        };
        if !path_valid(path) { return Err(format!("line {n}: invalid path")); }
        if target.is_empty() || !target.bytes().all(|b| b.is_ascii_alphanumeric() || b"-_".contains(&b)) {
            return Err(format!("line {n}: invalid target label"));
        }
        let path = if kind == Kind::Prefix && *path != "/" {
            path.trim_end_matches('/')
        } else { path };
        if !seen.insert((kind, path.to_string())) {
            return Err(format!("line {n}: duplicate normalized rule"));
        }
        rules.push(Rule { kind, path: path.into(), target: (*target).into() });
    }
    if rules.is_empty() { return Err("no rules".into()); }
    Ok(rules)
}

pub fn choose<'a>(rules: &'a [Rule], request: &str) -> Result<Option<&'a str>, String> {
    if !path_valid(request) { return Err(format!("invalid request path: {request:?}")); }
    Ok(rules.iter().filter(|r| match r.kind {
        Kind::Exact => request == r.path,
        Kind::Prefix => r.path == "/" || request == r.path ||
            request.strip_prefix(&r.path).is_some_and(|tail| tail.starts_with('/')),
    }).max_by_key(|r| (r.path.len(), r.kind == Kind::Exact)).map(|r| r.target.as_str()))
}

#[cfg(test)]
mod tests {
    use super::*;
    const RULES: &str = "prefix\t/api\tgeneral\nprefix\t/api/v2/\tv2\nexact\t/api/v2\tindex\n";
    fn matched(p: &str) -> Option<String> { choose(&read_rules(RULES).unwrap(), p).unwrap().map(str::to_string) }
    #[test] fn exact_wins() { assert_eq!(matched("/api/v2").as_deref(), Some("index")); }
    #[test] fn descendants_match_prefix() { assert_eq!(matched("/api/v2/items").as_deref(), Some("v2")); }
    #[test] fn segment_boundary() { assert_eq!(matched("/api/v20").as_deref(), Some("general")); }
    #[test] fn prefix_trailing_slash() { assert_eq!(matched("/api/v2/").as_deref(), Some("v2")); }
    #[test] fn case_sensitive() { assert_eq!(matched("/API/v2"), None); }
    #[test] fn no_match() { assert_eq!(matched("/catalog"), None); }
    #[test] fn root_fallback() { assert_eq!(choose(&read_rules("prefix\t/\tfallback").unwrap(), "/catalog").unwrap(), Some("fallback")); }
    #[test] fn exact_slash_distinct() { let r=read_rules("exact\t/x\tone\nexact\t/x/\ttwo").unwrap(); assert_eq!(choose(&r,"/x/").unwrap(),Some("two")); }
    #[test] fn duplicate_prefix_rejected() { assert!(read_rules("prefix\t/a\tx\nprefix\t/a/\ty").is_err()); }
    #[test] fn duplicate_exact_rejected() { assert!(read_rules("exact\t/a\tx\nexact\t/a\tx").is_err()); }
    #[test] fn unsupported_requests() { let r=read_rules(RULES).unwrap(); for p in ["api", "/a//b", "/a/..", "/a/.", "/a%20b", "/a?q=b", "/a#b", "/a\\b", "/é"] { assert!(choose(&r,p).is_err(), "{p}"); } }
    #[test] fn invalid_rule_inputs() { for s in ["", "prefix\t/a", "regex\t/a\tx", "prefix\t/a//\tx", "prefix\t/a\t", "prefix\t/a\tx y"] { assert!(read_rules(s).is_err(), "{s:?}"); } }
    #[test] fn independent_of_rule_order() { let reversed=RULES.lines().rev().collect::<Vec<_>>().join("\n"); assert_eq!(choose(&read_rules(&reversed).unwrap(),"/api/v2").unwrap(), Some("index")); }
}
