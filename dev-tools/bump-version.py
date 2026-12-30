#!/usr/bin/env python3
"""Bump the RepoLens version everywhere it is hard-coded.

Usage: python3 dev-tools/bump-version.py [NEW_VERSION]
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = "RepoLens-extension/manifest.json"  # source of truth

# (relative_path, template). Each template must match exactly once in its file.
TARGETS = [
    (f"RepoLens-extension/{m}", '"version": "{v}"')
    for m in ("manifest.json", "manifest.firefox.json")
]

# Describe one specific release, so they are edited by hand, never bumped here.
MANUAL = [
    "docs/changelog.html            (add a release entry)",
    "docs/index.html                (\"New in X.Y\" banner and its #vX.Y.Z link)",
    "GitHub release notes           (shown on the extension's What's new page)",
]

VERSION_RE = re.compile(r"^\d+(\.\d+){0,3}$")


def read(rel):
    with open(ROOT / rel, encoding="utf-8", newline="") as f:  # newline="": keep bytes
        return f.read()


def main():
    m = re.search(r'"version":\s*"([^"]+)"', read(SOURCE))
    if not m:
        sys.exit(f"error: no version found in {SOURCE}")
    old = m.group(1)
    print(f"Current version: {old}")

    if len(sys.argv) > 1:
        new = sys.argv[1].strip()
    else:
        try:
            new = input("New version (blank to cancel): ").strip()
        except EOFError:
            new = ""
    if not new:
        print("Cancelled.")
        return
    if not VERSION_RE.match(new):
        sys.exit(f"error: '{new}' is not a dotted version (1 to 4 numbers, e.g. 1.4.2)")
    if new == old:
        sys.exit(f"error: new version is the same as the current one ({old})")

    # Check every target first so a failure leaves the tree untouched.
    texts = {}
    for rel, tpl in TARGETS:
        text = texts[rel] = read(rel)
        count = text.count(tpl.format(v=old))
        if count != 1:
            sys.exit(f"error: {rel}: expected exactly 1 match for {tpl.format(v=old)!r}, found {count}. Nothing changed.")

    try:
        answer = input(f"Update {len(TARGETS)} files from {old} to {new}? [y/N] ").strip().lower()
    except EOFError:
        answer = ""
    if answer != "y":
        print("Cancelled.")
        return

    for rel, tpl in TARGETS:
        text = texts[rel].replace(tpl.format(v=old), tpl.format(v=new))
        with open(ROOT / rel, "w", encoding="utf-8", newline="") as f:
            f.write(text)
        print(f"Updated {rel}")
    print(f"Done: {old} -> {new}")
    print("\nNot touched, edit by hand if this is a release:")
    for item in MANUAL:
        print(f"  - {item}")


if __name__ == "__main__":
    main()
