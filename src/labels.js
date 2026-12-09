const __mod_labels = (() => {
const { speakable } = __mod_tex;
const LABELS = {
teach: "Teach it: explain this to a classmate who missed the lesson. Use an example, and warn them about a mistake people often make.",
draw: "Draw it: make a picture or diagram that shows this. Label the parts, and use arrows for what moves or changes. It needn't be neat, just right.",
rubric: "A full answer:",
drawRubric: "Your drawing should show:",
writeQuestion: "Write a test question: make up a question about this that would show whether someone really understands it, then write its answer.",
findMistake: "This is another student's work, and one step has a mistake. Say which step, what went wrong, and write that step correctly.",
compare: "Compare them: what is the same, what is different, and which way works better here? Write your answer below.",
askWhy: "Why? Write your reason (a few words is enough).",
explainStep: "💬 Why does this step work?",
};
const LETTERS = "ABCDEFGHIJ";
const isForeign = (lang) => Boolean(lang) && !/^en([-_]|$)/i.test(lang);
function readAloudParts(q, lang) {
const foreign = isForeign(lang);
const own = (text) => ({ text, lang });
const ui = (text) => ({ text, lang: foreign ? "en" : lang });
const step = (k, s) => own(foreign ? `${k}. ${speakable(s)}.` : `Step ${k}: ${speakable(s)}.`);
return [
own(speakable(q.prompt)),
...(q.options ?? []).map((o, j) => own(`${LETTERS[j]}: ${speakable(o)}.`)),
...(q.findMistake?.steps ?? []).map((s, k) => step(k + 1, s)),
...(q.compareSolutions ?? []).flatMap((sol, i) => [sol.name ? own(`${sol.name}:`) : ui(`Solution ${LETTERS[i]}:`), ...sol.steps.map((s, k) => step(k + 1, s))]),
...(q.steps ?? []).flatMap((s, k) =>
s == null
? foreign
? [own(`${k + 1}.`), ui("Your turn.")]
: [ui(`Step ${k + 1}: your turn.`)]
: [step(k + 1, s), q.explainSteps?.includes(k + 1) ? ui("Why does this step work?") : null],
),
q.draw ? ui(LABELS.draw) : null,
...(q.rubric?.length ? [ui(q.draw ? LABELS.drawRubric : LABELS.rubric), ...q.rubric.map((c) => own(`${speakable(c)}.`))] : []),
q.teach ? ui(LABELS.teach) : null,
q.writeQuestion ? ui(LABELS.writeQuestion) : null,
].filter(Boolean);
}
function feedbackParts({ verdict, comment, note, nextTime, correctAnswer, figure }, lang) {
const own = (text) => ({ text: speakable(text), lang });
const ui = (text) => ({ text, lang: isForeign(lang) ? "en" : lang });
return [
ui(`${verdict}.`),
comment ? own(comment) : null,
note ? ui(note) : null,
...(nextTime ? [ui("Next time:"), own(nextTime)] : []),
...(correctAnswer ? [ui("The answer:"), own(correctAnswer)] : []),
figure ? ui("There's a drawing from your tutor to compare with yours.") : null,
].filter(Boolean);
}
return { LABELS, LETTERS, isForeign, readAloudParts, feedbackParts };
})();
