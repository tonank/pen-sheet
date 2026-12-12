# Tracking pen-sheet work

This project uses Beads with embedded Dolt. Run `bd bootstrap` once in a
fresh clone. It retrieves the issue history from the project's Git remote.
Run `bd where` in a linked worktree to check which database it shares.

- Use `bd ready` to find available work and `bd show <id>` to read a task.
- Use `bd list --all --label retrospective` for features recorded after implementation.
  Their descriptions point to the original Git commits. The creation dates
  record when the issues were added.
- Use `bd dolt pull` before updating shared work and `bd dolt push` to
  publish issue changes. A regular Git push only publishes the project files.

Keep the database and machine-specific files local. Only the Beads setup
files and these instructions belong in the Git worktree.
