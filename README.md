# pen-sheet

**Turn any AI into a real handwritten notebook tutor.**

Zero-dependency **e-ink & stylus worksheet Web Components** (`<pen-toolbar>`, `<pen-input>`, `<pen-submit>`) engineered for **Onyx Boox**, **iPad + Apple Pencil**, **Surface**, and any browser — with **educational Socratic coaching**, progressive-disclosure hints & solutions, interactive follow-up Q&A, red-pen markup, native PDF/Notes round-trip, and cross-AI compatibility (**Claude, ChatGPT, Gemini, Codex**).

👉 **Live HTTPS e-ink demos & Worksheet Studio (try on Onyx Boox, iPad, or desktop right now):**
- **[✨ No-Code Worksheet Studio](https://tonank.github.io/pen-sheet/examples/builder.html)** — build, import, download, or **1-click `🔗 Share Link`** (instant zero-backend HTTPS URL via [play.html](https://tonank.github.io/pen-sheet/examples/play.html)) a custom stylus exam in 60 seconds
- **[Interactive Stylus Showcase](https://tonank.github.io/pen-sheet/)** — algebra, explanation, number-line SVG, rubrics, hints, confidence calibration, Full screen, private Scratchpad & one-PDF saved work
- **[Algorithms & Recurrences Midterm](https://tonank.github.io/pen-sheet/examples/algorithms-midterm.html)** — 25-min timed mock exam with Merge Sort tree, Coin Change DP table SVG & binary search bug hunt
- **[Calculus & Mechanics Practice](https://tonank.github.io/pen-sheet/examples/calculus-physics.html)** — chain rule, inclined-plane Free-Body Diagram SVG & integration misconception
- **[Written Methods Practice](https://tonank.github.io/pen-sheet/examples/fresh-practice.html)** — column arithmetic, long division, stacked fractions, making change and a missing-number equation printed in the writing space, with new numbers on every Fresh retake
- **[German A2/B1 Writing Journal](https://tonank.github.io/pen-sheet/examples/language-journal.html)** — target-language writing with English coaching (`data-feedback-lang="en"`)

---

## Why `pen-sheet`?

`pen-sheet` ships as both a standalone Web Components library and a **two-playbook agent skill** ([SKILL.md](./SKILL.md)):
- **Playbook 1 (`pen-sheet` Web Components — default):** full-screen Boox/e-ink desk, horizontal top toolbar, typing + LaTeX + `∑` math symbol doodling, draw-on-SVG diagrams, timers, `vary` drills, and restorable single-PDF export (`dist/pen-sheet.js`).
- **Playbook 2 (`quiz-builder` JSON spec CLI):** structured mixed quizzes (`choice` with auto-shuffle & diagnostic misconceptions, `short` spelling/accent checks, faded worked examples, `findMistake`, `compareSolutions`, `keyIdeas` brain dumps, localized UI `labels`, single-PDF export, and Wi-Fi serving with cross-quiz history via `scripts/build_quiz.py` & `scripts/serve_quiz.py`).

Typing math, proofs, diagrams, and language drills into chat boxes hides how a learner actually thinks. `pen-sheet` lets any AI — or any teacher — ship a single HTML file where students **write naturally with a pen** and get **thoughtful, educational coaching** right on their work:

- **🎓 Pedagogical freedom & test authoring:** Declare `points`, `rubric` criteria checklists, offline progressive `hint`s, and optional exam `timer`s directly on HTML tags. By default (`mode="coach"`), the AI teaches however helps best — Socratic guiding questions, misconception diagnosis, rich Markdown (`$math$`, `$$display math$$`, code blocks, tables, lists), custom mastery badges, rubric ticks, collapsible **💡 Hint** and **📖 Worked solution** toggles, and an **interactive follow-up tutor box** right under the feedback. (Prefer classic 4-verdict scoring? Set `<pen-submit mode="strict">`, or `<pen-submit mode="free">` for pure teacher letters.)
- **🧭 Exam-taker & post-exam review workflow:** Horizontal top toolbar that docks into the full-screen task bar so writing pads keep full width (with live ink color dot, nib sizes, and per-pad `Ruled / Grid / Blank` switcher), Question Navigator with progress bar and quick-jump (`Next flagged / unanswered / to review`), `⚑` question flags, inline pre-submit guard for unanswered/flagged items, post-grading scorecard (`pts`, `%`, elapsed time), `All / Needs work / ⚑ Flagged` review filters, **`↻ Retry missed`** (keeps correct work locked while revising only missed items with previous feedback tucked neatly underneath), and 1-tap **`📝 Copy study notes`** / **`⬇ Save report (.md)`**.
- **✍️ Hardware-grade stylus & e-ink engine:** Pure black-on-white e-ink mode (`html.hwq-eink`) with `1.0` DPR pixel capping, `contain: layout paint` canvas layer isolation, cached bounding rects (zero forced reflows while writing), zero DOM churn between pen strokes, `pointerrawupdate` ahead-of-vsync sampling, batched single-call rendering, palm rejection (fingers scroll automatically once a stylus is seen), barrel/eraser button, scribble-to-erase, draw-and-hold straight lines, auto-growing paper, and drawable inline SVG diagrams.
- **📄 Native PDF / Notes app round-trip:** Prefer writing in **Onyx Boox NeoReader/Notes**, **iPad GoodNotes**, or **reMarkable**? Tap **📄 Blank PDF** (pure JS, zero deps, crisp Unicode + SVG + grid/ruled A4 PDF), write natively with zero latency, then tap **📎 Upload PDF / PNG** to grade it right back on the page.
- **🤖 Works with every AI (Claude, ChatGPT, Gemini, Grok, Codex):**
  - **Claude Artifacts:** In-page grading runs on the viewer's own Claude account through the artifact's `sample` capability. Publish with `capabilities: {sample: {images: true}, downloads: true}`, or shared quizzes can't be handed in or saved. Built-in **>4-image auto-batching** handles 6–12+ handwritten boxes or multi-page PNG uploads.
  - **BYOK zero-backend mode:** Open any HTML worksheet locally or on GitHub Pages, tap **⚙ → 🤖 Grader setup**, and connect your own **OpenAI (ChatGPT)**, **Google Gemini**, **xAI (Grok)** or **Anthropic (Claude)** API key, any **OpenAI-compatible** service (OpenRouter, Mistral, DeepSeek, local Ollama or LM Studio), or a custom endpoint URL. Keys stay in that browser, and the page uses the provider's newest model unless you name one.
  - **Any AI chat, no key:** **💾 Save answers (PDF)** gives one file with your answers, grades, and restorable work to attach to ChatGPT, Gemini, Grok or Claude. Its last page, *For the checker*, carries the author's grading instructions, points, criteria and a reply format, and every page has a text layer. **📋 Copy for AI** gives the answer-sheet PNG and the same grading prompt to paste. Both work inside a Claude Artifact.
  - **ChatGPT Custom GPT / Project:** Copy-paste [examples/chatgpt-instructions.md](./examples/chatgpt-instructions.md) into a ChatGPT Project or Gemini Gem.
- **⌨ No stylus? Type, LaTeX, and doodled symbols:** **Type** (with a keyboard icon) in each writing box's corner bar puts typed words on the ruled lines in a hand-lettered face (or just click a box and start typing). LaTeX typed there becomes its characters as you go (`\sum_{i=1}^{n} i` → ∑ᵢ₌₁ⁿ i, `\frac{1}{2}` → ½, `\mathbb{R}` → ℝ, `->` → →). **∑** turns a doodle into one of about 280 symbols of maths, logic and notes, offline, with a bar of other choices that learns each student's hand; while typing it opens a square to draw one symbol at the caret. **✨ Read as text** reads a whole handwritten formula with the connected AI, and **⧉ Copy** gives the typed text as Unicode or LaTeX. Start a sheet in typing mode with `<pen-toolbar typing>`.
- **🖍 Red-pen markup & misread recovery:** SVG ticks, crosses, circles, underlines, and notes placed directly on the student's strokes, plus verbatim *"I read:"* transcription with one-click *"That's not what I wrote"* re-checking.

---

## Designed from Three Perspectives

| Perspective | Built-In Superpowers |
|---|---|
| **✍️ Taking an Exam** | Pressure-sensitive ink + palm rejection + **stylus-only writing** (once a stylus is seen, only it writes and fingers scroll; once the pen has touched the paper the device remembers it, and the menu toggle *Finger draws* switches back; a second finger placed right after the first scrolls instead of writing) + scribble-to-erase + **`↕ Make room`** (drag strokes down to insert a missed step); **Ruled / Grid / Dot-grid / Blank** paper; **interactive self-checkable rubric chips** (`☐` → `☑`) sent to the AI coach; **1-tap `⤢ Full screen` task pane** on every question (full-width desk with **`← All questions`**, live points and timer, collapsible prompt, `‹ Prev / Next ›`, a numbered jump strip, e-ink page-turn buttons, finger swipe, `Esc` and the Android Back gesture); **`↔ Full width`** (`Alt+W`); **`📐 Formula Sheet`** drawer (`<pen-reference>`, `Alt+R`); private **📝 Scratchpad** (`Alt+S`); **`🔒 Exam mode`** badge, top progress hairline, **⚑ Flag for review**, live Question Navigator with **proportional time budgets** (`4p · ~10m`), auto-starting timer, **Aa Easy read**, **🔊 Listen** dictation, optional **💡 Ask tutor for a nudge** (`ai-hints`), and `Guess / Unsure / Sure` confidence chips. |
| **📝 Preparing a Test** | Zero-boilerplate `<pen-header>` cover strip; `exam` lockdown mode, `points`, `rubric`, `hint`, `solution`, `say`, customizable `<pen-reference>` drawers, and drawable inline `<svg>` diagrams, **problems printed in the writing space** (`problem="347 + 285" problem-layout="column"`, long division, or wrapped text), **fresh numbers on every attempt** (`vary="a=12..99; b=12..99"` with `{a}` placeholders); **[No-Code Worksheet Studio](https://tonank.github.io/pen-sheet/examples/builder.html)** with **Live Exam Pre-Flight Check** (warns if solutions leak in timed/exam copies), **1-click Learning-Science Starters** (`+ Find the Mistake`, `+ Worked Example`, `+ Diagram Task`), **8 crisp SVG diagram templates** (Axes, First-Quadrant Lab Plot, Number Line, Unit Circle, Binary/Recursion Tree, DP Table, Venn, Timeline) + custom SVG editor, collapsible question cards, **`📋 Paste Questions`**, Desktop / Tablet (Boox) / Phone live preview, auto-saved drafts, **🗝 Teacher Answer Key (`.md`)** export, HTML import, and **1-click zero-backend `🔗 Share Link`** HTTPS URLs. |
| **🔎 Reviewing Later** | Semantic Review Hub (`Score · % · visual mastery bar · Time · 📈 Attempt Progression · ⚠ Confident mistakes`) + clickable **question heat-map strip** (`#1 ✓ #2 ◐ #3 ✗`) + **per-question time spent** (`⏱ 3:12`) on every card & in Study Notes; **offline Self-Check Scorecard** (no API key needed!); `All / Needs work / ⚑ Flagged` filters + **👁 Hide/Show red-pen marks**; **`▶ Replay`** stroke-by-stroke handwriting playback; inline non-blocking **🖍 Teacher review** with **click-to-place red-pen stamps (`✓ ✗ ○ ?`) + optional margin notes**, clickable **rubric checkboxes**, **`📂 Open student's work (PDF)`**, and **`📤 Save graded work (PDF)`**; two-tier action hub (**↻ Retry missed**, **🧹 Fresh retake**, **⚡ Practice weak spots** + export strip); per-question **💭 My takeaway** notes & **📝 Markdown Study Notes**. |

## Quick start (CDN — 10 lines of HTML)

```html
<!doctype html>
<html lang="en" class="hwq-eink">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Linear Equations Practice</title>
</head>
<body>
  <pen-toolbar></pen-toolbar>
  <h1>Linear Equations Practice</h1>

  <p>1. Solve 3(x − 4) = 15 and show every step:</p>
  <pen-input name="q1" label="Solve 3(x - 4) = 15" paper="grid" height="420"></pen-input>

  <pen-submit prompt="Use Socratic hints first before showing the worked solution.">Hand in for coaching</pen-submit>
  <script src="https://cdn.jsdelivr.net/gh/tonank/pen-sheet@main/dist/pen-sheet.js"></script>
</body>
</html>
```

## Install as an Agent Skill (Claude Code, Codex, Antigravity, Gemini CLI)

```sh
npx skills add tonank/pen-sheet
```

Or copy [SKILL.md](./SKILL.md) into `~/.claude/skills/pen-sheet/SKILL.md` (or `~/.codex/skills/pen-sheet/SKILL.md`).
Using ChatGPT or Gemini? Paste [examples/chatgpt-instructions.md](./examples/chatgpt-instructions.md) into a Project / Custom GPT / Gem.

---

## Grading Modes & Connections

| Mode / Connection | How to use |
|---|---|
| **Coaching mode (default)** | `<pen-submit>` or `<pen-submit mode="coach" prompt="...">` — rich Markdown, custom badges, collapsible `nudge` & `solution`, follow-up Q&A. Accepts flexible JSON **or** free-form Markdown. |
| **Free-form teacher letter** | `<pen-submit mode="free">` — pure Markdown coaching with no JSON wrapper. |
| **Classic strict scoring** | `<pen-submit mode="strict">` — 4 verdicts (`correct`, `partial`, `incorrect`, `blank`). |
| **BYOK (OpenAI / Gemini / Grok / Claude / OpenAI-compatible)** | Tap **⚙ → 🤖 Grader setup** in any browser (or `PenSheet.configure({ provider: "xai", apiKey: "xai-..." })`; providers: `openai`, `gemini`, `xai`, `anthropic`, `compatible` with `baseUrl` and `model`). |
| **Hosted HTTPS API (Option A)** | `<pen-submit endpoint="https://your-grader.workers.dev/grade">` — drop-in Cloudflare Worker in [examples/cloudflare-worker.js](./examples/cloudflare-worker.js), or local: `ANTHROPIC_API_KEY=sk-... npx pen-sheet serve sheet.html --mode api`. |
| **Live Agent Server (Option B)** | `npx pen-sheet serve sheet.html --mode agent` → `npx pen-sheet wait sheet.html` → `npx pen-sheet reply sheet.html <id> reply.json`. |
| **Standalone / Claude Artifact** | `npx pen-sheet inline sheet.html -o standalone.html` — embeds the entire runtime into one self-contained HTML file. |
| **Custom JS Grader** | `PenSheet.configure({ agentName: "Teacher", grader: async ({ submission }) => ({ summary: "...", grades: { ... } }) })`. |

## Server JSON Contract

For uncertain handwriting, return `readAs` with `[?]` for unclear marks and `readUnsure: true` when the uncertainty could change the grade. The worksheet leaves that answer unscored and offers a recheck for on-page handwriting. Use `readUnsure: false` if an illegible mark has no bearing on the result.

`POST <endpoint>` receives `{ content, submission }`. Respond with **any** of:
- Flexible coaching grades: `{ "summary": "...", "grades": { "q1": { "badge": "Strong intuition", "verdict": "partial", "readAs": "...", "feedback": "...", "nudge": "...", "solution": "...", "marks": [...] } } }`
- Raw model reply (JSON or plain Markdown): `{ "reply": "..." }`
- Async polling job: `{ "id": "...", "pollUrl": "/.../poll/..." }`

## Development

- [Evaluate worksheets with simulated learners](./tests/learners/README.md) from age seven to adult. Run `node tests/learners/run.mjs` for offline checks, or add `--interactive` to try a chat model with screenshots. Live provider calls require explicit `--live` and `--provider` options.

- Edit `src/`, then run `bun run build`. The build concatenates the modules in the order listed in [scripts/build.mjs](./scripts/build.mjs), inlines `src/styles.css`, and writes `dist/pen-sheet.js`. It also copies `SKILL.md` to `skills/pen-sheet/SKILL.md`. Commit the generated files too: the CDN serves `dist/` straight from the repo.
- `dist/pen-sheet.esm.js` and `dist/pen-sheet.d.ts` are written by hand. The ES module imports the bundle and re-exports `PenSheet`, `PenInput`, `InkPad` and `tools`.
- Run `bun install` once, then `bun run test`. The suite fails if a generated file is stale. It drives Chrome through `playwright-core` and prints one PASS or FAIL line per check. If Chrome is not in its usual place, set `CHROME_PATH`. Screenshots and saved PDFs go to `tests/regression/out/`.

## License

MIT
