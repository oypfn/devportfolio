"""Run a deterministic five-step demo; never expose or reuse hold tokens."""
import argparse
import json
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory

from holds import Seat


def run():
    steps = []
    with TemporaryDirectory() as folder:
        path = Path(folder) / "demo.sqlite"
        with closing(Seat(path)) as first, closing(Seat(path)) as second:
            a = first.hold(0, 60)
            steps.append({"at": 0, "action": "A requests a 60-second hold", "status": a["status"]})
            b = second.hold(59, 60)
            steps.append({"at": 59, "action": "B tries one second early", "status": b["status"]})
            b = second.hold(60, 60)
            steps.append({"at": 60, "action": "B requests at the expiry boundary", "status": b["status"]})
            steps.append({"at": 61, "action": "A attempts late confirmation",
                          "status": first.confirm(a["token"], 61)})
            steps.append({"at": 62, "action": "B confirms the new hold",
                          "status": second.confirm(b["token"], 62)})
    return steps


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    steps = run()
    if args.json:
        print(json.dumps(steps, indent=2))
    else:
        for step in steps:
            print(f'{step["at"]:>2}s  {step["action"]:<34} {step["status"].upper()}')


if __name__ == "__main__":
    main()
