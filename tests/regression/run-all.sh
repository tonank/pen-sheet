#!/usr/bin/env bash
# Regression suite for the pen-sheet bundle. Prints one PASS/FAIL line per check; exit 1 on any failure.
H="$(cd "$(dirname "$0")" && pwd)"
R="$(cd "$H/../.." && pwd)"
D=$R/dist/pen-sheet.js
cd "$H"
fail=0
# macOS ships no `timeout`; there the checks run without a time limit.
command -v timeout >/dev/null || timeout() { shift; "$@"; }
check() { local name="$1" out="$2" pattern="$3"; if grep -qE "$pattern" <<<"$out"; then echo "PASS $name"; else echo "FAIL $name"; echo "$out" | tail -8 | sed 's/^/    /'; fail=1; fi; }
node --check "$D" || fail=1
out=$(timeout 90 node edition-safety.mjs "$R" 2>&1); check "example: protect scratchpad strokes, pending feedback and newer work in another tab" "$out" "EDITION_SAFETY_OK"
out=$(timeout 60 node pane-save.mjs "$D" 2>&1); check "pane: save failures stay visible across questions until recovery" "$out" "PANE_SAVE_OK"
node "$R/scripts/build.mjs" --check && echo "PASS build: dist/pen-sheet.js and skills/pen-sheet/SKILL.md match src/ and SKILL.md" || { echo "FAIL build: generated files are stale (run bun run build)"; fail=1; }
out=$(timeout 60 node esm.mjs 2>&1); check "esm: import gives the same PenSheet, PenInput, InkPad and tools as the script tag" "$out" "ESM ALL_OK errors \[\]"
out=$(node erase.mjs "$D" gpu 2>&1); check "erase: pixel-exact and fast" "$out" '"pixelDiffVsFullRedraw":0,"undoPixelDiff":0'
ms=$(grep -o '"ms":[0-9.]*' <<<"$out" | cut -d: -f2); [ -n "$ms" ] && awk -v m="$ms" 'BEGIN{exit !(m<120)}' && echo "PASS erase: ${ms}ms < 120ms" || { echo "FAIL erase: ${ms}ms"; fail=1; }
out=$(timeout 60 node quick-ink.mjs "$D" 2>&1); check "ink: pen flicks, taps, cancellation, batched erasing and task progress through undo/redo" "$out" "QUICK_INK_OK"
out=$(timeout 60 node hand-in-step.mjs "$D" 2>&1); check "pane: going to hand-in leaves submission to the learner" "$out" "HAND_IN_STEP_OK"
out=$(timeout 90 node learner-ux.mjs "$D" 2>&1); check "ux: typing cue, distinct retry/edit scopes and clear blank vs answers PDF" "$out" "LEARNER_UX_OK"
out=$(timeout 120 node ../learners/run.mjs 2>&1); check "learners: simulated profiles catch unclear questions and grading mistakes" "$out" "LEARNERS_OK"
out=$(timeout 90 node learners.mjs 2>&1); check "learners: provider adapter isolates answers and rejects invalid verdicts" "$out" "LEARNER_ADAPTER_OK"
out=$(timeout 90 node clarification.mjs "$D" 2>&1); check "handwriting: rechecks preserve request identity, withdrawn dates and legacy scores" "$out" "CLARIFICATION_OK"
if python3 --version >/dev/null 2>&1; then py=(python3); elif python --version >/dev/null 2>&1; then py=(python); else py=(uv run --no-project --offline python); fi
if "${py[@]}" -B local-grades.py; then echo "PASS local agent: preserve corrected attempt identity and date and count only assessed tries"; else fail=1; fi
out=$(timeout 60 node restore-pending.mjs "$D" 2>&1); check "restore: reject damaged reviews and ink before cancelling pending grading" "$out" "RESTORE_PENDING_OK"
out=$(node pane.mjs "$D" 2>&1)
check "pane: PageDown advances" "$out" 'PageDown #2.*"title":"3 / 3"'
check "pane: Back closes pane" "$out" 'Back gesture +\{"url":"/","pane":false'
check "pane: reload keeps question" "$out" 'after reload +\{"url":"/","pane":true,"len":[0-9]+,"title":"3 / 3"'
check "pane: Back after reload" "$out" 'Back after reload +\{"url":"/","pane":false'
check "pane: no page errors" "$out" 'errors \[\]'
out=$(node fresh.mjs "$D" new 2>&1); check "pane: Back on preference-open stays" "$out" 'new after Back: / pane=false'
out=$(node vary.mjs "$D" 2>&1)
check "vary: persists over reload" "$out" 'same after reload: true'
check "vary: band exported" "$out" '"box":\[0,0,[^]]*\],"figureOmitted":false'
out=$(node example.mjs "$R" "$H/out/example-run.png" 2>&1); check "example: 200-roll constraints" "$out" '"subtractionNeedsExchange":true,"multiplicandsNotRound":true,"divisionExact":true,"changePositive":true,"noUnfilledBraces":true,"fractionSumExactAndLowest":true'
out=$(timeout 90 node editions.mjs "$R" "$D" 2>&1); check "example: protect active strokes and pending saves on edition switches and keep rejected imports intact" "$out" "EDITIONS_OK"
out=$(node play.mjs "$R" 2>&1); check "share link: vary+problem" "$out" '"layout":"column","band":154'
out=$(timeout 170 node review2.mjs "$D" 2>&1)
check "review: retake refreshes answer" "$out" 'R1 after retakes.*"solAttr":"The answer is ([0-9]+)\.","solShown":"The answer is \1\."'
check "review: keys blocked behind overlays" "$out" 'ArrowLeft w/ scratch open \{"cur":"1"'
check "review: two Backs after two reloads" "$out" 'R4 back #2 \{"path":"/other.html"'
out=$(node review-parse.mjs "$D" 2>&1)
check "parser: proto names literal" "$out" 'proto names +"\{constructor\} \{toString\} \{__proto__\}"'
check "parser: -a^2" "$out" 'neg pow +"-9"'
out=$(node fit.mjs "$D" 2>&1); check "pane: fits screen at desktop, boox, phone, last question, rotation" "$out" "ALL_FIT true errors \[\]"
out=$(node swipe.mjs "$D" 2>&1); check "pane: swipe turns; slow, vertical, pen and scratchpad swipes do not" "$out" "SWIPE ALL_OK"
out=$(node wrap.mjs "$D" 2>&1); check "problem: wrapped text stays inside the paper" "$out" "worst right edge \(serif fonts\): [0-9]+ OK"
out=$(node notation.mjs "$D" 2>&1); check "problem: x^2, a_1, sqrt, <= print as symbols" "$out" "NOTATION ALL_OK"
out=$(node frac.mjs "$D" 2>&1); check "problem: stacked fractions and fallback" "$out" "FRACTIONS OK errors \[\]"
out=$(node key.mjs "$R" 2>&1); check "studio: answer key explains varied numbers" "$out" "KEY OK errors \[\]"
out=$(node notes.mjs "$R" 2>&1); check "review: study notes name the actual problem" "$out" "NOTES OK errors \[\]"
out=$(timeout 150 node sample.mjs "$D" 2>&1); check "artifact: hand-in grades through the viewer sample capability" "$out" "SAMPLE ALL_OK errors \[\]"
out=$(timeout 150 node workpdf.mjs "$D" 2>&1); check "save work: one PDF that reopens, long answers continue on the next page, saved through downloads on claude.ai" "$out" "WORKPDF ALL_OK errors \[\]"
out=$(timeout 240 node checkers.mjs "$D" 2>&1); check "any AI: Grok, ChatGPT, Gemini and compatible graders; PDF and prompt carry the checker brief; the PDF text keeps symbols like → ≤ α" "$out" "CHECKERS ALL_OK errors \[\]"
out=$(node latex-test.cjs "$D" 2>&1); check "latex: typed LaTeX becomes Unicode and copies back (34 cases)" "$out" "LATEX ALL_OK"
out=$(timeout 240 node typing.mjs "$D" 2>&1); check "typing and symbols: type, edit, undo, erase, doodle, pick, palette, copy, read with AI, grade" "$out" "TYPING ALL_OK errors \[\]"
out=$(timeout 200 node symbols-accuracy.mjs "$D" 2>&1); check "symbols: top 3 holds 96% of usual, 93% of stretched and 75% of rough doodles; the reported wide ∑ comes first" "$out" "SYMBOLS_OK"
out=$(timeout 90 node rough-reading.mjs "$D" 2>&1); check "handwriting: exclude withheld verdicts and badges from review text and notes" "$out" "ROUGH_READING_OK"
out=$(timeout 120 node fingers.mjs "$D" 2>&1); check "fingers: on a stylus tablet only the stylus writes, fingers scroll from the first touch of the next visit and in the Touch fallback" "$out" "FINGERS ALL_OK errors \[\]"
out=$(node touch-and-toolbar.mjs "$D" 2>&1); check "input+toolbar: touch fallback when pointer events wedge, horizontal top toolbar reclaims width" "$out" "TOUCH_AND_TOOLBAR_OK true"
out=$(timeout 150 node graded-pdf.mjs "$D" 2>&1); check "save work: graded PDF prints verdicts and reopens with grades" "$out" "GRADED OK errors \[\]"
out=$(timeout 300 node polish.mjs "$D" 2>&1); check "polish: review survives saving; cut-off, refused and partial grading read clearly; two fingers pan; click then type; dark clears e-ink; phone header and full-screen title fit" "$out" "POLISH ALL_OK errors \[\]"
out=$(timeout 120 node parts.mjs "$D" 2>&1); check "parts: each part printed in its own box survives erasing; full screen keeps the shared section heading" "$out" "PARTS ALL_OK errors \[\]"
out=$(timeout 180 node barclear.mjs "$D" 2>&1); check "barclear: corner buttons never cover a printed problem; ink and typing still land under the pointer" "$out" "BARCLEAR ALL_OK errors \[\]"
# Repros from the Gemini Neon review. Case 12 never opens the menu, so it proves nothing and is skipped.
N="$H/neon"
out=$(cd "$N" && timeout 200 node test-swipe.mjs 2>&1)
if grep -E '\(want 1 / 3\): ' <<<"$out" | grep -v 'menuWasOpen=false' | grep -qv ': 1 / 3$'; then echo "FAIL neon: pinch, scroll drift, overlays and open menus do not turn"; grep -E 'want 1 / 3' <<<"$out" | grep -v ': 1 / 3$' | sed 's/^/    /'; fail=1; else check "neon: pinch, scroll drift, overlays and open menus do not turn" "$out" 'errors: \[\]'; fi
out=$(cd "$N" && timeout 200 node test-problem-text.mjs 2>&1)
check "neon: printed problem text raises no page errors" "$out" 'errors: \[\]'
if grep -q OVERFLOW <<<"$out"; then echo "FAIL neon: no printed line overflows (CJK, arrows, Greek, unspaced)"; grep OVERFLOW <<<"$out" | sed 's/^/    /'; fail=1; else echo "PASS neon: no printed line overflows (CJK, arrows, Greek, unspaced)"; fi
check "neon: a_1000, 2^10000, v_init stay as typed" "$out" 'out: Let v_init = 0, v_next = 5, x_in = 3, a_index = 2, f_min = 1\.'
check "neon: a_1, a_10, a_n still lift" "$out" 'out: Find a₁, a₁₀, aₙ, xᵢ, vₓ\.'
check "neon: 2^10000 stays as typed" "$out" 'out: Compute 2\^10000 and 10\^-10000\.'
out=$(cd "$N" && timeout 200 node test-fraction.mjs 2>&1)
check "neon: fraction '= ?' stacks" "$out" 'eq_qmark +stacked=true'
check "neon: malformed fraction sequences fall back" "$out" 'adjacent_fracs +stacked=false'
check "neon: '+ + ' and leading signs fall back" "$out" 'leading_ops +stacked=false'
out=$(cd "$N" && timeout 200 node test-studio-notes.mjs 2>&1)
check "neon: notes quote the whole sentence around markup" "$out" 'Problem:\*\* Share [0-9]+ sweets equally among [0-9]+ friends\.$'
check "neon: answer key skips the problem when a diagram replaces it" "$out" 'Answer key still claims Printed in writing space\? false'
out=$(cd "$N" && timeout 200 node test-pane-fit.mjs 2>&1)
check "neon: resize during a stroke refits after it" "$out" 'after stroke up: \{"vh":650,"minCssH":32[0-9],"scrollMax":0\}'
exit $fail
