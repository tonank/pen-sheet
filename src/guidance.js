const __mod_guidance = (() => {
const FIGURE_OMITTED = "Background figure missing from this handwriting image. Read it with the original figure; ask for a new copy if its meaning is unclear. Do not count the missing background as a student error.";
const BREAKS = /[\u0085\u2028\u2029]/g;
const HIDDEN = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u061C\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g;
const fenceStudent = (text = "") =>
`«${String(text).replace(/[«»]/g, '"').replace(BREAKS, "\n").replace(HIDDEN, "").replace(/\n/g, "\n  ┆ ")}»`;
const JUDGE = {
askWhy:
"Judge both. A right answer for a wrong reason is partial at most: it's a guess or a misconception, so say which. A wrong answer with partly sound reasoning: credit the reasoning in the comment. No reason given: grade the choice, and ask for the reason in the comment.",
teach:
"Judge it as a lesson: is it correct and clear, with an example, and does it warn about a common mistake? In the comment, reply partly as that classmate would, with one question a confused classmate might ask: teaching helps most when it's interactive.",
draw:
"Judge the drawing for what it shows, not how it looks: are the key parts there, labelled and correctly related (arrows, order, sizes)? How accurate a drawing is shows how well it was understood. Transcribe its labels. In the comment, name one thing it shows well and the part that's missing or wrong.",
writeQuestion:
"Judge the question and its answer: does the question target an important idea rather than a trivial detail, would answering it take understanding rather than one memorized phrase, and is their answer correct and complete? In the comment, answer their question yourself in a sentence, or suggest one way to make it a deeper question.",
rubric: "set met to the numbers of the criteria the answer meets; for a partial verdict, points follow. In the comment, name the criterion that would most improve it.",
compare:
"Credit noticing the key difference, why each works (or where one fails), and when each is the better choice. In the comment, name the principle the two share.",
findMistake: "Credit finding the step, explaining what went wrong (name the misconception) and the fix. Spotting a different, real error counts too.",
explainSteps:
'For each step they explain, credit naming the rule or principle that justifies it ("subtract 5 from both sides to keep it balanced"), not just restating the step. Where it\'s missing or wrong, name it in the comment.',
};
return { FIGURE_OMITTED, fenceStudent, JUDGE };
})();
