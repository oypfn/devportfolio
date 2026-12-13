"""Plan the earliest dependency-safe waves of a bounded list of tasks."""

import re
from collections import defaultdict

MAX_TASKS = 200
ID_PATTERN = re.compile(r"[a-z][a-z0-9-]{0,31}")


class PlanError(ValueError):
    """The input cannot produce a plan."""


def parse_tasks(data):
    """Validate a JSON-shaped value and return named prerequisite tuples."""
    if not isinstance(data, dict) or set(data) != {"tasks"}:
        raise PlanError("Expected an object with a 'tasks' array.")
    tasks = data["tasks"]
    if not isinstance(tasks, list) or not 1 <= len(tasks) <= MAX_TASKS:
        raise PlanError(f"Provide from 1 to {MAX_TASKS} tasks.")
    defined = {}
    for position, row in enumerate(tasks, start=1):
        if not isinstance(row, dict) or set(row) != {"id", "after"}:
            raise PlanError(f"Task {position}: expected 'id' and 'after'.")
        name, after = row["id"], row["after"]
        if not isinstance(name, str) or not ID_PATTERN.fullmatch(name):
            raise PlanError(f"Task {position}: invalid id.")
        if name in defined:
            raise PlanError(f"Duplicate task id: {name}.")
        if not isinstance(after, list) or len(after) > MAX_TASKS:
            raise PlanError(f"{name}: 'after' must be a list of at most {MAX_TASKS} ids.")
        if any(not isinstance(dep, str) or not ID_PATTERN.fullmatch(dep) for dep in after):
            raise PlanError(f"{name}: invalid prerequisite id.")
        if len(set(after)) != len(after):
            raise PlanError(f"{name}: duplicate prerequisite.")
        defined[name] = tuple(sorted(after))
    for name in sorted(defined):
        for dep in defined[name]:
            if dep not in defined:
                raise PlanError(f"{name}: unknown prerequisite '{dep}'.")
    return defined


def find_cycle(prerequisites, blocked):
    """Find one real closed loop, excluding tasks that only depend on a loop."""
    visited = set()
    stack = []
    active = {}

    def visit(name):
        visited.add(name)
        active[name] = len(stack)
        stack.append(name)
        for dep in prerequisites[name]:
            if dep not in blocked:
                continue
            if dep in active:
                return stack[active[dep]:] + [dep]
            if dep not in visited:
                cycle = visit(dep)
                if cycle:
                    return cycle
        stack.pop()
        del active[name]
        return None

    for name in sorted(blocked):
        if name not in visited:
            cycle = visit(name)
            if cycle:
                return cycle
    raise AssertionError("A finite blocked graph must contain a cycle")


def plan(data):
    """Return all tasks grouped into earliest waves, or fail without a partial plan."""
    prerequisites = parse_tasks(data)
    outstanding = {name: len(deps) for name, deps in prerequisites.items()}
    unlocks = defaultdict(list)
    for name, deps in prerequisites.items():
        for dep in deps:
            unlocks[dep].append(name)
    current = sorted(name for name, count in outstanding.items() if count == 0)
    waves = []
    placed = 0
    while current:
        waves.append(current)
        placed += len(current)
        following = []
        for name in current:
            for dependant in unlocks[name]:
                outstanding[dependant] -= 1
                if outstanding[dependant] == 0:
                    following.append(dependant)
        current = sorted(following)
    if placed != len(prerequisites):
        blocked = {name for name, count in outstanding.items() if count > 0}
        cycle = find_cycle(prerequisites, blocked)
        members = cycle[:-1]
        first = members.index(min(members))
        ordered = members[first:] + members[:first]
        raise PlanError("Dependency cycle: " + " -> ".join(ordered + ordered[:1]))
    return {"tasks": placed, "waves": waves}
