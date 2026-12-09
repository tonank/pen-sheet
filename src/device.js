const __mod_device = (() => {
const { localAgent, reportDevice } = __mod_tutor;
const SEND_AFTER_MS = 2000;
const STORE_KEY = "hwq:device";
const STALL_MS = 50;
const STALL_PX = 8;
let voices = null; // { speech, any, missing }: whether the dictation can be read aloud here
let sendNow = null;
function noteVoices(found) {
voices = found;
sendNow?.();
}
function watchDevice() {
if (!localAgent()) return;
let kinds = {};
try {
kinds = JSON.parse(sessionStorage.getItem(STORE_KEY)) ?? {}; // a reload isn't a new tablet
} catch {}
const down = new Map(); // pointerId → the stroke on the paper: when it started, and the last point handed to the page
let timer = 0;
const factsOf = (e) => {
const kind = ["pen", "touch", "mouse"].includes(e.pointerType) ? e.pointerType : "other";
return (kinds[kind] ??= { strokes: 0, elsewhere: 0, cancelled: 0, moves: 0, stalls: 0, ms: 0, pressMin: null, pressMax: null, hover: false, tilt: false });
};
const press = (facts, e) => {
if (e.pressure > 0) {
const p = Math.round(Math.min(1, e.pressure) * 100) / 100; // some tablets report more than 1
facts.pressMin = facts.pressMin === null ? p : Math.min(facts.pressMin, p);
facts.pressMax = facts.pressMax === null ? p : Math.max(facts.pressMax, p);
}
if (e.tiltX || e.tiltY) facts.tilt = true;
};
const send = () => {
clearTimeout(timer);
try {
sessionStorage.setItem(STORE_KEY, JSON.stringify(kinds));
} catch {}
reportDevice({
ua: navigator.userAgent,
update: ["slow", "fast", "none"].find((u) => matchMedia(`(update: ${u})`).matches) ?? null,
kinds,
...(voices ? { voices } : {}),
});
};
sendNow = send;
const finished = (e, facts) => {
const stroke = down.get(e.pointerId);
if (stroke) {
facts.ms += Math.round(performance.now() - stroke.started);
down.delete(e.pointerId);
}
clearTimeout(timer);
timer = setTimeout(send, SEND_AFTER_MS);
};
const listen = (type, on) => window.addEventListener(type, on, { passive: true, capture: true });
listen("pointerdown", (e) => {
const facts = factsOf(e);
if (!e.target?.closest?.(".inkpad")) {
facts.elsewhere++;
return;
}
facts.strokes++;
down.set(e.pointerId, { started: performance.now(), at: e.timeStamp, x: e.clientX, y: e.clientY });
press(facts, e);
});
listen("pointermove", (e) => {
const facts = factsOf(e);
const stroke = down.get(e.pointerId);
if (!stroke) {
if (e.pointerType === "pen" && e.buttons === 0) facts.hover = true;
return;
}
if (!e.getCoalescedEvents && e.timeStamp - stroke.at > STALL_MS && Math.hypot(e.clientX - stroke.x, e.clientY - stroke.y) > STALL_PX) facts.stalls = (facts.stalls || 0) + 1;
Object.assign(stroke, { at: e.timeStamp, x: e.clientX, y: e.clientY });
facts.moves += e.getCoalescedEvents?.().length || 1;
press(facts, e);
});
listen("pointerup", (e) => finished(e, factsOf(e)));
listen("pointercancel", (e) => {
const facts = factsOf(e);
if (down.has(e.pointerId)) facts.cancelled++;
finished(e, facts);
});
window.addEventListener("pagehide", send);
send(); // which browser this is, before anyone has written anything
}
return { noteVoices, watchDevice };
})();
