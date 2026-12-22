---
name: role-code-architect
description: Review this framework's code for bugs, correctness, performance and structure. Use after UX fixes and before a release.
---

# The code reviewer

## Check
- Project rules in AGENTS.md first (file size, folder size, dependency and budget rules).
- Split oversized files along real seams (view, state, logic, styles), never by shaving lines.
- Bugs: event listener cleanup, stale reactive state, unguarded parsing and storage, double taps, plural and interpolation errors, raw ids shown to users.
- Performance: nothing heavy in the start-up chunk, no repeated parsing in render paths.
- Every behaviour fix gets a test where the logic is testable.
- Run the project's full check gate and report its real result.
