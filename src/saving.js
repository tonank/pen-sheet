const __mod_saving = (() => {
const RECHECK_MS = 200;
const USED_KEY = "hwq-used"; // key → when it was last used
const A_QUIZ = /^((?:hwq|pen):[0-9a-z]+)(:session)?$/; // not the page's settings, or anything else at this address
function isFinished(key) {
try {
const penPage = key.startsWith("pen:");
const session = JSON.parse(localStorage.getItem(penPage ? key : `${key}:session`));
return Boolean(session?.graded && (penPage || session.handedIn === true));
} catch {
return false;
}
}
function usedAt() {
try {
return JSON.parse(localStorage.getItem(USED_KEY)) ?? {};
} catch {
return {};
}
}
function markUsed(key) {
const used = usedAt();
for (const k of Object.keys(used)) if (localStorage.getItem(k) === null) delete used[k];
used[key] = Date.now();
try {
localStorage.setItem(USED_KEY, JSON.stringify(used));
} catch {} // full: then this one just looks older than it is
}
function makeRoom(mine, removed) {
const used = usedAt();
const quizzes = Object.keys(localStorage).filter((k) => !k.endsWith(":session") && A_QUIZ.test(k) && k !== mine && isFinished(k));
if (!quizzes.length) return false;
const [goes] = quizzes.sort((a, b) => (used[a] ?? 0) - (used[b] ?? 0));
for (const k of [goes, `${goes}:session`]) {
const value = localStorage.getItem(k);
if (value === null) continue;
removed.push([k, value]);
localStorage.removeItem(k);
}
return true;
}
const browserStore = {
async get(key) {
const value = localStorage.getItem(key);
markUsed(key);
return value;
},
async set(key, value) {
const mine = A_QUIZ.exec(key)?.[1]; // a setting isn't worth anyone's work
const removed = [];
for (;;) {
try {
localStorage.setItem(key, value);
break;
} catch (err) {
if (!/quota/i.test(err?.name) || !mine || !makeRoom(mine, removed)) {
for (const [k, v] of removed) localStorage.setItem(k, v); // it won't fit whatever goes, so nothing need
throw err;
}
}
}
markUsed(key);
},
};
function orderedStorage(storage) {
const pending = new Map();
return {
get: (key) => storage.get(key),
set(key, value) {
const previous = pending.get(key);
let written;
try {
written = previous
? previous.catch(() => {}).then(() => storage.set(key, value))
: Promise.resolve(storage.set(key, value));
} catch (err) {
written = Promise.reject(err);
}
const done = written.finally(() => {
if (pending.get(key) === done) pending.delete(key);
});
pending.set(key, done);
return done;
},
};
}
function keptWrites(storage, onChange) {
const records = new Map();
return (key, value) => {
if (!records.has(key)) records.set(key, { kept: null, latest: 0 });
const record = records.get(key);
const mine = ++record.latest;
let written;
try {
written = Promise.resolve(storage.set(key, value)); // now: the page may be going away
} catch (err) {
written = Promise.reject(err);
}
return written
.then(async () => (record.kept === true ? true : (await storage.get(key)) === value))
.catch(() => false)
.then((ok) => {
if (mine !== record.latest) return;
record.kept = ok;
const states = [...records.values()].map((r) => r.kept);
onChange(states.includes(false) ? false : states.includes(null) ? null : true);
});
};
}
function saveLater({ write, writing, after }) {
let timer = 0;
let waiting = false; // a change that isn't saved yet
let postponed = false; // it was time, but the pen was down
const now = () => {
clearTimeout(timer);
waiting = postponed = false;
write();
};
const atEase = () => {
if (!writing()) return now();
postponed = true;
timer = setTimeout(atEase, RECHECK_MS); // not every stroke ends in a change (a cancelled one)
};
const leaving = () => {
if (waiting) now();
};
document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && leaving());
window.addEventListener("pagehide", leaving);
return {
now,
save() {
clearTimeout(timer);
waiting = true;
if (postponed && !writing()) return now();
timer = setTimeout(atEase, after);
},
};
}
return { browserStore, orderedStorage, keptWrites, saveLater };
})();
