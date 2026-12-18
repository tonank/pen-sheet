# pen-sheet

- Track work in Beads (`bd`). Run `bd ready` to see available work and `bd list --all` for completed features. See [.beads/README.md](.beads/README.md) for setup and sync.

- Change the runtime in `src/`, never in `dist/pen-sheet.js`, then run `bun run build`. The build also writes `skills/pen-sheet/SKILL.md` from `SKILL.md`.
- Run `bun run test` before committing. It needs Chrome; set `CHROME_PATH` if Chrome is not in its usual place.
- A behavior fix comes with a check in `tests/regression/` and its line in `run-all.sh`. Before you commit, confirm the check fails on the old bundle.
