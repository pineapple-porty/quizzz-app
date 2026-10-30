---
name: Git workflow priority
description: The user's top-priority requirement for Git work in this project.
---

Follow `AI_docs/git_instructions.md` for branch and commit procedures, with the user's standing authorization to merge tested feature branches into `main` without asking again. Keep feature branches after merging; do not develop feature changes directly on `main`.

**Why:** The user explicitly authorized branch-to-main merges without a separate prompt and asked that features remain in branches.

**How to apply:** Complete the phase acceptance and regression tests before merging a feature branch into `main`; retain the feature branch. This standing authorization does not authorize deployment or skipping required checks.
