const __mod_saving = (() => {
const RECHECK_MS = 200;
const USED_KEY = "hwq-used"; // key → when it was last used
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
// A worksheet can be open in more than one tab. Keep the exact snapshot
// this tab loaded or wrote. Verification reads must not adopt a newer copy.
const snapshots = new Map();
const browserStore = {
conflict: false,
async get(key) {
const value = localStorage.getItem(key);
if (!snapshots.has(key)) snapshots.set(key, value);
markUsed(key);
return value;
},
async set(key, value) {
const current = localStorage.getItem(key);
this.conflict = current !== null && current !== snapshots.get(key) && current !== value;
if (this.conflict) throw new Error("Worksheet changed in another tab");
// A completed review may be the learner's only copy. Let keptWrites
// report a quota failure without touching any other worksheet.
localStorage.setItem(key, value);
snapshots.set(key, value);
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
let pending;
const now = () => {
clearTimeout(timer);
waiting = postponed = false;
pending = write();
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
async flush(retry = false) {
// A slow write can overlap a new stroke or a later autosave.
let current;
do {
// A visible stroke or erasure is only committed when the pointer lifts.
while (writing()) await new Promise((resolve) => setTimeout(resolve, RECHECK_MS));
if (waiting || retry) now();
retry = false;
current = pending;
await current;
} while (writing() || waiting || current !== pending);
},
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
