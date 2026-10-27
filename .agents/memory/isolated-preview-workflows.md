---
name: Isolated preview workflows
description: Workflow configuration and live process behavior when serving an external isolated worktree.
---

Configuring a Replit workflow to run an isolated worktree updates the root `.replit`, even when the launched command changes directory into that worktree. Restoring the original `.replit` updates the configured command but does not necessarily stop or restart the already-running process; the preview can continue serving the isolated worktree while a future restart would use the restored command.

**Why:** A latest-main preview needed to run without changing the checked-out feature branch, and the workflow configuration and active process diverged after restoring the root config.

**How to apply:** For isolated previews, verify both the tracked config diff and the active process working directory after configuring or restoring workflows. Do not assume a running preview will use the configured command after its next restart.
