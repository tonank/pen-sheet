// Regression checks for the swarm polish pass: grading states, fingers, click-to-type, Aa, LaTeX, ∑ clicks, themes, layout.
import { setup, openQuiz, penWrite, clickHandIn, statusInfo, gradeReply, openAiBody } from "./grade-lib.mjs";

const D = process.argv[2]; // the bundle under test; the repo's dist when not given
const { srv, browser } = await setup(D || undefined);
const out = {};
const errors = [];
const reply = (body) => (r) => r.fulfill({ status: 200, contentType: "application/json", body: openAiBody(body) });
const waitDone = (page) => page.waitForFunction(() => document.querySelector(".pen-feedback, .pen-retry-btn") || /couldn't be checked/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});

// 1. Saving after grading keeps the review on screen.
{
  const { page, log } = await openQuiz(browser, srv, { chat: reply(gradeReply()) });
  await penWrite(page, "q1");
  await penWrite(page, "q2");
  await clickHandIn(page);
  await waitDone(page);
  const pills = () => page.locator(".pen-score-pill").count();
  const before = await pills();
  const dl = page.waitForEvent("download").catch(() => null);
  await page.evaluate(() => window.PenSheet.downloadBackup?.() ?? document.querySelector("pen-submit .pen-save-work, .pen-backup-btn")?.click());
  await dl;
  await page.waitForTimeout(400);
  out.reviewKeptAfterSave = before === 1 && (await pills()) === 1;
  out.saveNoteShown = await page.locator(".pen-status-note").count();
  errors.push(...log.errors);
  await page.context().close();
}
// 2. A cut-off reply is a failed check with Try again, and the answers stay editable.
{
  const { page, log } = await openQuiz(browser, srv, { chat: reply('```json\n{"questions": [{"id": "q1", "verdict": "correct", "feedback": "Nice tree"}, {"id": "q2", "verdict": "incorr') });
  await penWrite(page, "q1");
  await clickHandIn(page);
  await waitDone(page);
  const st = await statusInfo(page);
  out.truncatedFails = /incomplete/.test(st.status) && (await page.locator(".pen-retry-btn").count()) === 1 && st.verdicts.length === 0;
  out.truncatedEditable = await page.evaluate(() => !document.querySelector("pen-input[name=q1]").pad.readOnly);
  errors.push(...log.errors);
  await page.context().close();
}
// 2b. A reply cut off inside its first grade is incomplete too, not feedback.
{
  const { page, log } = await openQuiz(browser, srv, { chat: reply('{"questions":[{"id":"q1","verdict":"cor') });
  await penWrite(page, "q1");
  await clickHandIn(page);
  await waitDone(page);
  const st = await statusInfo(page);
  out.cutInFirstFails = /incomplete/.test(st.status) && (await page.locator(".pen-retry-btn").count()) === 1;
  out.cutInFirstEditable = await page.evaluate(() => !document.querySelector("pen-input[name=q1]").pad.readOnly);
  errors.push(...log.errors);
  await page.context().close();
}
// 2b2. An uppercase JSON fence cut off inside its first grade is incomplete too.
{
  const { page, log } = await openQuiz(browser, srv, { chat: reply('```JSON\n{"questions":[{"id":"q1","verdict":"cor') });
  await penWrite(page, "q1");
  await clickHandIn(page);
  await waitDone(page);
  const st = await statusInfo(page);
  out.upperFenceCutFails = /incomplete/.test(st.status) && (await page.locator(".pen-retry-btn").count()) === 1;
  errors.push(...log.errors);
  await page.context().close();
}
// 2c. Prose that starts with set notation is feedback, not a cut-off reply.
{
  const { page, log } = await openQuiz(browser, srv, { chat: reply("{x | x > 0} contains the positive numbers, so your answer holds.") });
  await penWrite(page, "q1");
  await clickHandIn(page);
  await waitDone(page);
  const st = await statusInfo(page);
  out.braceProseShown = !/couldn't be checked/.test(st.status) && /positive numbers/.test(await page.locator("body").innerText());
  errors.push(...log.errors);
  await page.context().close();
}
// 2c2. Prose that quotes a JSON example is feedback too.
{
  const { page, log } = await openQuiz(browser, srv, { chat: reply("In JavaScript, `{}` creates an empty object, so your table starts empty.") });
  await penWrite(page, "q1");
  await clickHandIn(page);
  await waitDone(page);
  const st = await statusInfo(page);
  out.jsonExampleProseShown = !/couldn't be checked/.test(st.status) && /creates an empty object/.test(await page.locator("body").innerText());
  errors.push(...log.errors);
  await page.context().close();
}
// 2c3. A reply with only a summary is feedback; an empty object is a cut-off reply.
{
  const { page, log } = await openQuiz(browser, srv, { chat: reply({ questions: [], summary: "Your trace is right. Explain the eviction next." }) });
  await penWrite(page, "q1");
  await clickHandIn(page);
  await waitDone(page);
  const st = await statusInfo(page);
  out.summaryOnlyShown = !/couldn't be checked/.test(st.status) && /Explain the eviction next/.test(await page.locator("body").innerText());
  errors.push(...log.errors);
  await page.context().close();
}
{
  const { page, log } = await openQuiz(browser, srv, { chat: reply("{}") });
  await penWrite(page, "q1");
  await clickHandIn(page);
  await waitDone(page);
  const st = await statusInfo(page);
  out.emptyObjectFails = /incomplete/.test(st.status) && (await page.locator(".pen-retry-btn").count()) === 1;
  errors.push(...log.errors);
  await page.context().close();
}
// 2e3. Another HTTP error is named by its status, whatever its wording, and is not offered again.
{
  const { page, log } = await openQuiz(browser, srv, { chat: (r) => r.fulfill({ status: 413, contentType: "application/json", body: JSON.stringify({ error: { message: "Request exceeds your quota for payload size." } }) }) });
  await penWrite(page, "q1");
  await clickHandIn(page);
  await waitDone(page);
  const st = await statusInfo(page);
  out.otherStatusNamed = /turned the request down \(error 413\)/.test(st.status) && (await page.locator(".pen-retry-btn").count()) === 0;
  errors.push(...log.errors);
  await page.context().close();
}
// 2c4. A ```json fence cut off at its opening brace is a cut-off reply; prose that starts with {} is feedback.
{
  const { page, log } = await openQuiz(browser, srv, { chat: reply("```json\n{") });
  await penWrite(page, "q1");
  await clickHandIn(page);
  await waitDone(page);
  const st = await statusInfo(page);
  out.bareFenceFails = /incomplete/.test(st.status) && (await page.locator(".pen-retry-btn").count()) === 1;
  errors.push(...log.errors);
  await page.context().close();
}
{
  const { page, log } = await openQuiz(browser, srv, { chat: reply("{} is an empty object, so start the table there.") });
  await penWrite(page, "q1");
  await clickHandIn(page);
  await waitDone(page);
  const st = await statusInfo(page);
  out.emptyObjectProseShown = !/couldn't be checked/.test(st.status) && /start the table there/.test(await page.locator("body").innerText());
  errors.push(...log.errors);
  await page.context().close();
}
// 2d. A 429 is "busy" with Try again, even when the provider's text mentions the API key.
{
  const { page, log } = await openQuiz(browser, srv, { chat: (r) => r.fulfill({ status: 429, contentType: "application/json", body: JSON.stringify({ error: { message: "This API key has exceeded its rate limit." } }) }) });
  await penWrite(page, "q1");
  await clickHandIn(page);
  await waitDone(page);
  const st = await statusInfo(page);
  out.rateLimitBusy = /busy/.test(st.status) && (await page.locator(".pen-retry-btn").count()) === 1;
  errors.push(...log.errors);
  await page.context().close();
}
// 2e. A 401 is a refused key even when the provider's text mentions a quota.
{
  const { page, log } = await openQuiz(browser, srv, { chat: (r) => r.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: { message: "API key quota exceeded." } }) }) });
  await penWrite(page, "q1");
  await clickHandIn(page);
  await waitDone(page);
  const st = await statusInfo(page);
  out.unauthorizedQuotaRefused = /key set up on this page was refused/.test(st.status) && (await page.locator(".pen-retry-btn").count()) === 0;
  errors.push(...log.errors);
  await page.context().close();
}
// 2e2. A 401 stays a refused key whatever the provider's text says: a usage limit, or a 429 in the wording.
out.unauthorizedWordingIgnored = true;
for (const message of ["Claude's usage limit for this account was reached.", "Upstream returned 429 while checking the key."]) {
  const { page, log } = await openQuiz(browser, srv, { chat: (r) => r.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: { message } }) }) });
  await penWrite(page, "q1");
  await clickHandIn(page);
  await waitDone(page);
  const st = await statusInfo(page);
  if (!(/key set up on this page was refused/.test(st.status) && (await page.locator(".pen-retry-btn").count()) === 0)) out.unauthorizedWordingIgnored = false;
  errors.push(...log.errors);
  await page.context().close();
}
// 3. A refused key says so in plain words, with no Try again.
{
  const { page, log } = await openQuiz(browser, srv, { chat: (r) => r.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: { message: "Incorrect API key provided: sk-test." } }) }) });
  await penWrite(page, "q1");
  await clickHandIn(page);
  await waitDone(page);
  const st = await statusInfo(page);
  out.keyRefusedPlain = /key set up on this page was refused/.test(st.status) && !/sk-test|platform\.openai/.test(st.status) && (await page.locator(".pen-retry-btn").count()) === 0;
  errors.push(...log.errors);
  await page.context().close();
}
// 3b. A grading server that refuses access is named as such, not as a refused key.
{
  const { page, log } = await openQuiz(browser, srv, { grader: null });
  await page.route("https://grader.example/**", (r) => r.fulfill({ status: 403, contentType: "application/json", body: "{}" }));
  await page.evaluate(() => window.PenSheet.configure({ endpoint: "https://grader.example/grade" }));
  await penWrite(page, "q1");
  await clickHandIn(page);
  await waitDone(page);
  const st = await statusInfo(page);
  out.endpointRefusedPlain = /grading server refused access/.test(st.status) && !/AI key/.test(st.status);
  errors.push(...log.errors);
  await page.context().close();
}
// 3c. A grading server that accepts the work but refuses the poll is named as refusing access.
{
  const { page, log } = await openQuiz(browser, srv, { grader: null });
  await page.route("https://grader.example/**", (r) => /\/grade$/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ pollUrl: "https://grader.example/poll/1" }) }) : r.fulfill({ status: 403, contentType: "application/json", body: "{}" }));
  await page.evaluate(() => window.PenSheet.configure({ endpoint: "https://grader.example/grade" }));
  await penWrite(page, "q1");
  await clickHandIn(page);
  await waitDone(page);
  const st = await statusInfo(page);
  out.pollRefusedPlain = /grading server refused access/.test(st.status) && (await page.locator(".pen-retry-btn").count()) === 0;
  errors.push(...log.errors);
  await page.context().close();
}
// 3d. A grading server that keeps rate-limiting its poll is busy, with Try again, once the poll budget runs out.
{
  const { page, log } = await openQuiz(browser, srv, { grader: null });
  await page.route("https://grader.example/**", (r) => /\/grade$/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ pollUrl: "https://grader.example/poll/1" }) }) : r.fulfill({ status: 429, contentType: "application/json", body: "{}" }));
  await page.evaluate(() => window.PenSheet.configure({ endpoint: "https://grader.example/grade" }));
  await penWrite(page, "q1");
  await clickHandIn(page);
  await page.waitForFunction(() => document.querySelector(".pen-retry-btn") || /couldn't be checked/.test(document.body.innerText), null, { timeout: 90000 }).catch(() => {});
  const st = await statusInfo(page);
  out.pollBusy = /busy/.test(st.status) && (await page.locator(".pen-retry-btn").count()) === 1;
  errors.push(...log.errors);
  await page.context().close();
}
// 3d2. A 429 followed by polls that get no answer at all is not called busy.
{
  const { page, log } = await openQuiz(browser, srv, { grader: null });
  let polls = 0;
  await page.route("https://grader.example/**", (r) => /\/grade$/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ pollUrl: "https://grader.example/poll/1" }) }) : ++polls === 1 ? r.fulfill({ status: 429, contentType: "application/json", body: "{}" }) : r.abort());
  await page.evaluate(() => window.PenSheet.configure({ endpoint: "https://grader.example/grade" }));
  await penWrite(page, "q1");
  await clickHandIn(page);
  await page.waitForFunction(() => /couldn't be checked/.test(document.body.innerText), null, { timeout: 90000 }).catch(() => {});
  const st = await statusInfo(page);
  out.unansweredPollsNotBusy = /couldn't be checked/.test(st.status) && !/busy/.test(st.status);
  errors.push(...log.errors);
  await page.context().close();
}
// 3e. One 429 on the poll is waited out, and the accepted job's grade arrives.
{
  const { page, log } = await openQuiz(browser, srv, { grader: null });
  let polls = 0;
  await page.route("https://grader.example/**", (r) => /\/grade$/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ pollUrl: "https://grader.example/poll/1" }) }) : ++polls === 1 ? r.fulfill({ status: 429, contentType: "application/json", body: "{}" }) : r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ questions: [{ id: "q1", verdict: "correct", points: 4, feedback: "Waited out the limit." }] }) }));
  await page.evaluate(() => window.PenSheet.configure({ endpoint: "https://grader.example/grade" }));
  await penWrite(page, "q1");
  await clickHandIn(page);
  await page.waitForFunction(() => /Waited out the limit|couldn't be checked/.test(document.body.innerText), null, { timeout: 20000 }).catch(() => {});
  out.pollRetriedAfter429 = /Waited out the limit/.test(await page.locator("body").innerText()) && polls >= 2;
  errors.push(...log.errors);
  await page.context().close();
}
// 3f. A poll the grading server refuses for good (413) is named at once, with no Try again.
{
  const { page, log } = await openQuiz(browser, srv, { grader: null });
  await page.route("https://grader.example/**", (r) => /\/grade$/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ pollUrl: "https://grader.example/poll/1" }) }) : r.fulfill({ status: 413, contentType: "application/json", body: "{}" }));
  await page.evaluate(() => window.PenSheet.configure({ endpoint: "https://grader.example/grade" }));
  await penWrite(page, "q1");
  await clickHandIn(page);
  await waitDone(page);
  const st = await statusInfo(page);
  out.pollTerminalNamed = /error 413/.test(st.status) && (await page.locator(".pen-retry-btn").count()) === 0;
  errors.push(...log.errors);
  await page.context().close();
}
// 4. A question the AI skipped says "Not checked"; an unanswered one counts as blank and keeps the full total.
{
  const qs = gradeReply().questions;
  const { page, log } = await openQuiz(browser, srv, { chat: reply(gradeReply({ questions: [qs[0]] })) });
  await penWrite(page, "q1");
  await penWrite(page, "q2");
  await clickHandIn(page);
  await waitDone(page);
  const st = await statusInfo(page);
  out.skippedSaysNotChecked = await page.evaluate(() => /Not checked/.test(document.querySelector('.pen-feedback[data-for="q2"]')?.innerText ?? ""));
  const gradedPdf = page.waitForEvent("download");
  await page.getByRole("button", { name: /Save graded work/ }).first().click();
  const pdfPath = await (await gradedPdf).path();
  const pdfText = pdfPath ? (await import("node:fs")).readFileSync(pdfPath).toString("latin1") : "";
  out.pdfSaysNotChecked = /Not checked/.test(pdfText.slice(0, pdfText.indexOf("/Type /EmbeddedFile"))); // the visible pages, not the saved work inside
  out.blankCounted = st.verdicts.includes("q3:blank") && st.verdicts.includes("q1:correct") && /4 \/ 7 pts/.test(st.status); // q2 is unchecked, q3 blank counts
  out.needsWorkCountsUnchecked = /\(2\)/.test((await page.locator('.pen-filter-btn[data-filter="needs-work"]').first().textContent().catch(() => "")) ?? "");
  await page.locator("pen-toolbar .pen-nav-btn").first().click(); // the jump is worked out while the navigator is open
  out.nextGoesToUnchecked = await page.evaluate(() => [...document.querySelectorAll("pen-toolbar .pen-nav-jump")].some((b) => !b.hidden && /#2\b/.test(b.textContent)));
  await page.locator("pen-toolbar .pen-nav-btn").first().click();
  await page.evaluate(() => { window.__copied = ""; navigator.clipboard.writeText = async (t) => { window.__copied = t; }; });
  await page.locator(".pen-practice-weak").first().click();
  out.weakSpotsNameUnchecked = await page.waitForFunction(() => window.__copied, null, { timeout: 3000 }).then(() => page.evaluate(() => /not checked yet/.test(window.__copied))).catch(() => false);
  // Retry missed sends the skipped answer again and keeps the correct one locked.
  const retryBtn = page.locator(".pen-retry-missed");
  out.retryOffersSkipped = (await retryBtn.count()) === 1 && /\(2\)/.test(await retryBtn.first().textContent());
  if (await retryBtn.count()) await retryBtn.first().click();
  await page.waitForTimeout(300);
  out.retryReopensSkipped = await page.evaluate(() => !document.querySelector("pen-input[name=q2]").pad.readOnly && document.querySelector("pen-input[name=q1]").pad.readOnly);
  errors.push(...log.errors);
  await page.context().close();
}
// 4b. Retry missed keeps coaching that came without a verdict.
{
  const first = { questions: [{ id: "q1", verdict: "incorrect", points: 0, feedback: "Recheck the merge step." }, { id: "q2", feedback: "Coaching note: try the 6 cell again." }], summary: "" };
  const second = { questions: [{ id: "q1", verdict: "correct", points: 4, feedback: "Now it merges." }], summary: "" };
  const { page, log } = await openQuiz(browser, srv, { chat: (r, n) => reply(n === 1 ? first : second)(r) });
  await penWrite(page, "q1");
  await penWrite(page, "q2");
  await clickHandIn(page);
  await waitDone(page);
  await page.locator(".pen-retry-missed").first().click();
  await page.waitForTimeout(300);
  await penWrite(page, "q1", { dx: 40 });
  await penWrite(page, "q3");
  await clickHandIn(page);
  await page.waitForFunction(() => /Now it merges/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
  out.retryKeepsCoaching = await page.evaluate(() => { const g = window.PenSheet.exportState().graded?.grades ?? {}; return g.q1?.verdict === "correct" && /Coaching note/.test(g.q2?.feedback ?? ""); });
  errors.push(...log.errors);
  await page.context().close();
}
// 4d. A prose-only reply to Retry missed keeps the resent answers as Not checked, ready to retry again.
{
  const first = { questions: [{ id: "q1", verdict: "incorrect", points: 0, feedback: "Recheck the merge step." }], summary: "" };
  const { page, log } = await openQuiz(browser, srv, { chat: (r, n) => reply(n === 1 ? first : "Look again at how the two halves merge.")(r) });
  await penWrite(page, "q1");
  await penWrite(page, "q2");
  await clickHandIn(page);
  await waitDone(page);
  await page.locator(".pen-retry-missed").first().click();
  await page.waitForTimeout(300);
  await penWrite(page, "q1", { dx: 40 });
  await clickHandIn(page);
  await page.waitForFunction(() => /two halves merge/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
  out.proseRetryKeepsUnresolved = await page.evaluate(() => { const g = window.PenSheet.exportState().graded?.grades ?? {}; return Boolean(g.q2?.unchecked) && /Not checked/.test(g.q2?.feedback ?? ""); }) && (await page.locator(".pen-retry-missed").count()) === 1;
  errors.push(...log.errors);
  await page.context().close();
}
// 4e. A teacher's verdict on a skipped answer takes it out of Retry missed.
{
  const qs = gradeReply().questions;
  const { page, log } = await openQuiz(browser, srv, { chat: reply(gradeReply({ questions: [qs[0]] })) });
  await penWrite(page, "q1");
  await penWrite(page, "q2");
  await clickHandIn(page);
  await waitDone(page);
  await page.evaluate(() => window.PenSheet.openManualReview());
  await page.locator('.pen-inline-review[data-for="q2"] select.pen-grader-field').selectOption("correct");
  await page.locator('.pen-inline-review[data-for="q3"] select.pen-grader-field').selectOption("correct");
  await page.locator("button.pen-send", { hasText: "Finish & Save Review" }).click();
  await page.waitForTimeout(300);
  out.teacherVerdictClearsUnchecked = await page.evaluate(() => { const g = window.PenSheet.exportState().graded?.grades ?? {}; return g.q2?.verdict === "correct" && !g.q2?.unchecked && !/Not checked/.test(g.q2?.feedback ?? ""); }) && (await page.locator(".pen-retry-missed").count()) === 0;
  errors.push(...log.errors);
  await page.context().close();
}
// 4f. Work graded from an uploaded file offers no Retry missed, which would read the empty page.
{
  const bad = { questions: [{ id: "q1", verdict: "incorrect", points: 0, readAs: "split then merge", feedback: "Recheck the merge step." }], summary: "" };
  const { page, log } = await openQuiz(browser, srv, { chat: reply(bad) });
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  await page.locator("input.pen-boox-file").first().setInputFiles({ name: "work.png", mimeType: "image/png", buffer: png });
  await page.waitForFunction(() => /Recheck the merge step/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
  out.uploadGraded = /Recheck the merge step/.test(await page.locator("body").innerText());
  out.uploadNoRetryMissed = out.uploadGraded && (await page.locator(".pen-retry-missed").count()) === 0;
  const uploadPdf = page.waitForEvent("download");
  await page.getByRole("button", { name: /Save graded work/ }).first().click();
  const uploadPdfPath = await (await uploadPdf).path();
  const uploadPdfText = uploadPdfPath ? (await import("node:fs")).readFileSync(uploadPdfPath).toString("latin1") : "";
  const uploadPages = uploadPdfText.slice(0, uploadPdfText.indexOf("/Type /EmbeddedFile"));
  const q1At = uploadPages.indexOf("[q1]"); // the note would follow the q1 box; the checker page further on may quote feedback
  out.uploadNotesNotOnPage = q1At >= 0 && !uploadPages.slice(q1At, q1At + 400).includes("Recheck the merge step");
  out.uploadNoMisread = out.uploadGraded && /split then merge/.test(await page.locator("body").innerText()) && (await page.locator(".pen-misread").count()) === 0;
  errors.push(...log.errors);
  await page.context().close();
}
// 4g. An upload reply with no grades and no coaching is a failed check, and the page stays editable.
{
  const { page, log } = await openQuiz(browser, srv, { chat: reply({ questions: [] }) });
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  await page.locator("input.pen-boox-file").first().setInputFiles({ name: "work.png", mimeType: "image/png", buffer: png });
  await page.waitForFunction(() => /Could not grade the uploaded file/.test(document.body.innerText) || document.querySelector(".pen-score-pill"), null, { timeout: 15000 }).catch(() => {});
  out.emptyUploadFails = /Could not grade the uploaded file/.test(await page.locator("body").innerText()) && (await page.evaluate(() => !document.querySelector("pen-input[name=q1]").pad.readOnly && !window.PenSheet.exportState().graded));
  errors.push(...log.errors);
  await page.context().close();
}
// 4h. During Retry missed, a failed upload keeps the kept answers locked.
{
  const qs = gradeReply().questions;
  const { page, log } = await openQuiz(browser, srv, { chat: (r, n) => reply(n === 1 ? gradeReply({ questions: [qs[0]] }) : { questions: [] })(r) });
  await penWrite(page, "q1");
  await penWrite(page, "q2");
  await clickHandIn(page);
  await waitDone(page);
  await page.locator(".pen-retry-missed").first().click();
  await page.waitForTimeout(300);
  await page.locator("input.pen-boox-file").first().setInputFiles({ name: "work.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") });
  await page.waitForFunction(() => /Could not grade the uploaded file/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
  out.failedUploadKeepsRetryLocks = await page.evaluate(() => /Could not grade the uploaded file/.test(document.body.innerText) && document.querySelector("pen-input[name=q1]").pad.readOnly && !document.querySelector("pen-input[name=q2]").pad.readOnly);
  errors.push(...log.errors);
  await page.context().close();
}
// 4i. Opening saved work during Retry missed hands in everything it holds, not the old retry's part.
{
  const first = { questions: [{ id: "q1", verdict: "correct", points: 4, feedback: "OLD grade." }], summary: "" };
  const second = { questions: [{ id: "q1", verdict: "incorrect", points: 0, feedback: "NEW grade." }, { id: "q2", verdict: "correct", points: 3, feedback: "Fine." }], summary: "" };
  const { page, log } = await openQuiz(browser, srv, { chat: (r, n) => reply(n === 1 ? first : second)(r) });
  await penWrite(page, "q1");
  await penWrite(page, "q2");
  const saved = await page.evaluate(() => window.PenSheet.exportState());
  await clickHandIn(page);
  await waitDone(page);
  await page.locator(".pen-retry-missed").first().click();
  await page.waitForTimeout(300);
  await page.evaluate((s) => window.PenSheet.importState(s), saved);
  await page.waitForTimeout(300);
  await clickHandIn(page);
  await page.waitForFunction(() => /NEW grade|OLD grade/.test(document.body.innerText) && document.querySelector(".pen-score-pill"), null, { timeout: 15000 }).catch(() => {});
  out.importEndsRetry = await page.evaluate(() => window.PenSheet.exportState().graded?.grades?.q1?.feedback === "NEW grade.");
  errors.push(...log.errors);
  await page.context().close();
}
// 4k. A failed upload after a review leaves the review on screen and the answers locked.
{
  const { page, log } = await openQuiz(browser, srv, { chat: (r, n) => reply(n === 1 ? gradeReply() : { questions: [] })(r) });
  await penWrite(page, "q1");
  await penWrite(page, "q2");
  await clickHandIn(page);
  await waitDone(page);
  await page.locator("input.pen-boox-file").first().setInputFiles({ name: "work.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") });
  await page.waitForFunction(() => /Could not grade the uploaded file/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
  out.failedUploadKeepsReview = await page.evaluate(() => /Could not grade the uploaded file/.test(document.body.innerText) && Boolean(document.querySelector(".pen-score-pill")) && document.querySelector("pen-input[name=q1]").pad.readOnly);
  errors.push(...log.errors);
  await page.context().close();
}
// 4l. An upload the AI key refuses says so, without Try again.
{
  const { page, log } = await openQuiz(browser, srv, { chat: (r) => r.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: { message: "Incorrect API key provided." } }) }) });
  await page.locator("input.pen-boox-file").first().setInputFiles({ name: "work.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") });
  await page.waitForFunction(() => /Could not grade the uploaded file/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
  const text = await page.locator("body").innerText();
  out.uploadRefusedPlain = /Could not grade the uploaded file: the AI key set up on this page was refused/.test(text) && !/Try again, or paste/.test(text);
  errors.push(...log.errors);
  await page.context().close();
}
// 4m. An answer named like an Object method is not taken as graded when the reply skips it.
{
  const qs = gradeReply().questions;
  const { page, log } = await openQuiz(browser, srv, { chat: reply(gradeReply({ questions: [qs[0]] })) });
  await page.evaluate(() => { const p = document.createElement("pen-input"); p.setAttribute("name", "constructor"); p.setAttribute("label", "Extra"); document.querySelector("pen-input[name=q3]").closest("section").append(p); });
  await page.waitForFunction(() => document.querySelector("pen-input[name=constructor]")?.pad?.laidOutWidth);
  await penWrite(page, "q1");
  await penWrite(page, "constructor");
  await clickHandIn(page);
  await waitDone(page);
  out.inheritedNameUnchecked = await page.evaluate(() => { const g = window.PenSheet.exportState().graded?.grades ?? {}; return Object.hasOwn(g, "constructor") && g.constructor.unchecked === true; });
  errors.push(...log.errors);
  await page.context().close();
}
// 4j. A dot behind the scratchpad does not take the key.
{
  const { page, log } = await openQuiz(browser, srv, { grader: null });
  const q1 = await page.locator("pen-input[name=q1] canvas").first().boundingBox();
  await page.mouse.click(q1.x + 200, q1.y + 60);
  await page.evaluate(() => window.PenSheet.openScratchpad());
  await page.waitForTimeout(200);
  await page.keyboard.press("a");
  await page.waitForTimeout(200);
  out.dotBehindDialogIgnored = await page.evaluate(() => !document.querySelector("pen-input[name=q1] textarea") && document.querySelector("pen-input[name=q1]").pad.strokes.length === 1);
  errors.push(...log.errors);
  await page.context().close();
}
// 4c. Writing on another box ends click-to-type on the last dot, and a pen tap while typing counts as pen contact.
{
  const { page, log } = await openQuiz(browser, srv, { grader: null });
  const q1 = await page.locator("pen-input[name=q1] canvas").first().boundingBox();
  await page.mouse.click(q1.x + 200, q1.y + 60);
  await penWrite(page, "q2");
  await page.keyboard.press("a");
  await page.waitForTimeout(200);
  out.staleDotIgnored = await page.evaluate(() => !document.querySelector("pen-input[name=q1] textarea") && document.querySelector("pen-input[name=q1]").pad.strokes.length === 1);
  // A dot on q1, then full screen on q2 by keyboard: the key does not land on the hidden q1.
  await page.locator("pen-input[name=q1] canvas").first().scrollIntoViewIfNeeded();
  const q1b = await page.locator("pen-input[name=q1] canvas").first().boundingBox();
  await page.mouse.click(q1b.x + 300, q1b.y + 60);
  await page.evaluate(() => window.PenSheet.enterTaskPane("q2"));
  await page.waitForTimeout(300);
  await page.keyboard.press("b");
  await page.waitForTimeout(200);
  out.hiddenDotIgnored = await page.evaluate(() => !document.querySelector("pen-input[name=q1] textarea") && document.querySelector("pen-input[name=q1]").pad.strokes.length === 2);
  await page.evaluate(() => window.PenSheet.exitTaskPane());
  const { page: p2, log: log2 } = await openQuiz(browser, srv, { grader: null });
  await p2.evaluate(() => { localStorage.removeItem("pen:stylus"); window.PenSheet.tools.tool = "type"; });
  await p2.locator("pen-input[name=q2] canvas").first().scrollIntoViewIfNeeded();
  const b = await p2.locator("pen-input[name=q2] canvas").first().boundingBox();
  const cdp = await p2.context().newCDPSession(p2);
  for (const type of ["mousePressed", "mouseReleased"]) await cdp.send("Input.dispatchMouseEvent", { type, x: b.x + 120, y: b.y + 90, button: "left", buttons: type === "mousePressed" ? 1 : 0, clickCount: 1, pointerType: "pen", force: 0.5 });
  await p2.waitForTimeout(200);
  out.typingPenRemembered = await p2.evaluate(() => localStorage.getItem("pen:stylus") === "1");
  errors.push(...log.errors, ...log2.errors);
  await page.context().close();
  await p2.context().close();
}
// 5. Fingers, click-to-type, Aa, LaTeX, ∑ clicks and themes on the pane page.
{
  const { page, log } = await openQuiz(browser, srv, { grader: null });
  const cdp = await page.context().newCDPSession(page);
  const box = async (name) => page.locator(`pen-input[name=${name}] canvas`).first().boundingBox();
  const strokes = (name) => page.evaluate((n) => document.querySelector(`pen-input[name=${n}]`).pad.strokes.length, name);
  await page.locator("pen-input[name=q1] canvas").first().scrollIntoViewIfNeeded();
  // Pen hover: fingers scroll now, but nothing is remembered until the pen touches the paper.
  let b = await box("q1");
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: b.x + 100, y: b.y + 100, pointerType: "pen", button: "none", buttons: 0 });
  out.hoverNotRemembered = await page.evaluate(() => window.PenSheet.tools.penSeen === true && localStorage.getItem("pen:stylus") === null);
  await penWrite(page, "q1", { lines: 1 });
  out.contactRemembered = await page.evaluate(() => localStorage.getItem("pen:stylus") === "1");
  // A second finger right after the first: no ink, and the page pans.
  await page.evaluate(() => { window.PenSheet.tools.fingers = "draw"; });
  await page.waitForTimeout(800);
  b = await box("q1");
  const n0 = await strokes("q1");
  const tp = (x, y, id) => ({ x, y, radiusX: 8, radiusY: 8, force: 0.4, id });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [tp(b.x + 150, b.y + 200, 1)] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [tp(b.x + 155, b.y + 190, 1)] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [tp(b.x + 155, b.y + 190, 1), tp(b.x + 250, b.y + 200, 2)] });
  for (let i = 1; i <= 6; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [tp(b.x + 155, b.y + 190 - i * 20, 1), tp(b.x + 250, b.y + 200 - i * 20, 2)] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  out.twoFingersNoInk = (await strokes("q1")) === n0;
  await page.evaluate(() => { window.PenSheet.tools.fingers = "auto"; });
  // Click, then type: the dot becomes words.
  await page.locator("pen-input[name=q2] canvas").first().scrollIntoViewIfNeeded();
  b = await box("q2");
  const before2 = await strokes("q2");
  await page.mouse.click(b.x + 120, b.y + 160);
  await page.keyboard.type("Hi -->");
  await page.keyboard.type(" O(n\\log n) ");
  await page.keyboard.press("Escape");
  out.clickThenType = await page.evaluate((n0) => {
    const items = document.querySelector("pen-input[name=q2]").pad.strokes;
    const texts = items.filter((s) => typeof s.text === "string");
    return { added: items.length - n0, text: texts.map((t) => t.text).join("|"), tool: window.PenSheet.tools.tool };
  }, before2);
  out.clickThenTypeOk = out.clickThenType.added === 1 && out.clickThenType.text.trim() === "Hi ⟶ O(n log n)";
  // Aa on another box keeps typing on.
  await page.evaluate(() => document.querySelector("pen-input[name=q3] .pen-type-btn")?.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 })));
  out.aaKeepsTyping = await page.evaluate(() => window.PenSheet.tools.tool === "type");
  // ∑: a click is a dot, not a symbol.
  await page.evaluate(() => { window.PenSheet.tools.tool = "symbol"; });
  await page.locator("pen-input[name=q3] canvas").first().scrollIntoViewIfNeeded();
  b = await box("q3");
  const n3 = await strokes("q3");
  await page.mouse.click(b.x + 300, b.y + 160);
  await page.waitForTimeout(1500);
  out.sigmaClickStaysDot = await page.evaluate((n) => {
    const s = document.querySelector("pen-input[name=q3]").pad.strokes;
    return { ok: s.length === n + 1 && typeof s.at(-1).text !== "string", n, now: s.map((x) => x.text ?? x.points.length) };
  }, n3);
  await page.evaluate(() => { window.PenSheet.tools.tool = "pen"; });
  errors.push(...log.errors);
  await page.context().close();
}
// 6. Layout: phone header keeps its title readable; the full-screen title keeps room next to the docked toolbar.
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const { page, log } = await openQuiz(browser, srv, { context, grader: null });
  out.phoneTitleWidth = await page.evaluate(() => Math.round(document.querySelector(".pen-header-titles")?.getBoundingClientRect().width ?? -1));
  await page.locator("pen-input[name=q1] .pen-expand-in").click();
  await page.waitForTimeout(500);
  out.paneLabelWidth = await page.evaluate(() => Math.round(document.querySelector(".pen-task-label")?.getBoundingClientRect().width ?? -1));
  out.paneFocus = await page.evaluate(() => document.activeElement?.className ?? "");
  errors.push(...log.errors);
  await context.close();
}
{
  const context = await browser.newContext({ viewport: { width: 992, height: 1323 }, hasTouch: true, deviceScaleFactor: 1.875 });
  const { page, log } = await openQuiz(browser, srv, { context, grader: null });
  await page.locator("pen-input[name=q1] .pen-expand-in").click();
  await page.waitForTimeout(500);
  out.booxPaneLabelWidth = await page.evaluate(() => Math.round(document.querySelector(".pen-task-label")?.getBoundingClientRect().width ?? -1));
  // Dark mode turns e-ink off.
  await page.evaluate(() => document.documentElement.classList.add("hwq-eink"));
  await page.evaluate(() => document.querySelector("pen-toolbar .pen-dark-btn, pen-toolbar .pen-dark")?.click());
  out.darkClearsEink = await page.evaluate(() => [document.documentElement.classList.contains("pen-dark"), document.documentElement.classList.contains("hwq-eink")].join());
  errors.push(...log.errors);
  await context.close();
}
const ok =
  out.reviewKeptAfterSave && out.saveNoteShown === 1 && out.truncatedFails && out.truncatedEditable && out.keyRefusedPlain &&
  out.cutInFirstFails && out.cutInFirstEditable && out.endpointRefusedPlain && out.retryOffersSkipped && out.retryReopensSkipped &&
  out.upperFenceCutFails && out.pollRetriedAfter429 && out.bareFenceFails && out.emptyObjectProseShown && out.pollTerminalNamed && out.uploadNotesNotOnPage && out.uploadRefusedPlain && out.inheritedNameUnchecked && out.failedUploadKeepsReview && out.weakSpotsNameUnchecked && out.unansweredPollsNotBusy &&out.needsWorkCountsUnchecked && out.nextGoesToUnchecked && out.failedUploadKeepsRetryLocks && out.importEndsRetry && out.dotBehindDialogIgnored && out.summaryOnlyShown && out.emptyObjectFails && out.otherStatusNamed && out.pollBusy && out.pdfSaysNotChecked && out.jsonExampleProseShown && out.pollRefusedPlain && out.uploadNoMisread && out.emptyUploadFails && out.proseRetryKeepsUnresolved && out.teacherVerdictClearsUnchecked && out.uploadNoRetryMissed &&
  out.braceProseShown && out.rateLimitBusy && out.unauthorizedQuotaRefused && out.unauthorizedWordingIgnored && out.retryKeepsCoaching && out.staleDotIgnored && out.hiddenDotIgnored && out.typingPenRemembered &&
  out.skippedSaysNotChecked && out.blankCounted && out.hoverNotRemembered && out.contactRemembered && out.twoFingersNoInk &&
  out.clickThenTypeOk && out.aaKeepsTyping && out.sigmaClickStaysDot.ok && out.phoneTitleWidth > 200 && out.paneLabelWidth > 40 &&
  out.booxPaneLabelWidth > 40 && /pen-task-back/.test(out.paneFocus) && out.darkClearsEink === "true,false";
console.log(JSON.stringify(out));
console.log(ok ? "POLISH ALL_OK" : "POLISH FAIL", "errors", JSON.stringify(errors));
await browser.close();
srv.close();
