const __mod_gestures = (() => {
const MIN_POINTS = 12;
const MIN_REVERSALS = 4; // back-and-forth sweeps: "Z" has 2, a scratch-out 4+
const COVERAGE = 0.6; // share of a stroke's points that must lie under the scribble (with a margin)
const UNDER = 0.3; // ... and the share within the scribble itself, without the margin
function scratchOutTargets(scribble, strokes) {
const pts = scribble.points;
if (pts.length < MIN_POINTS) return null;
const box = bounds(pts);
const span = Math.max(box.w, box.h);
if (span < 20) return null;
if (Math.max(reversals(pts, 0, box.w), reversals(pts, 1, box.h)) < MIN_REVERSALS) return null;
const padX = box.w * 0.1;
const padY = box.h * 0.1;
const inside = ([x, y]) =>
x >= box.x - padX && x <= box.x + box.w + padX && y >= box.y - padY && y <= box.y + box.h + padY;
const under = ([x, y]) => x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
const targets = [];
strokes.forEach((s, i) => {
const covered = s.points.filter(inside).length;
const beneath = s.points.filter(under).length;
if (covered > 0 && covered / s.points.length >= COVERAGE && beneath / s.points.length >= UNDER) targets.push(i);
});
return targets.length ? targets : null;
}
const MIN_LINE_LENGTH = 30;
const MAX_WANDER = 1.15; // path length / end-to-end distance for a stroke that is "meant" straight
const AXIS_SNAP_DEG = 5;
function straightLine(stroke) {
const pts = stroke.points;
if (pts.length < 2) return null;
const a = pts[0];
const b = pts[pts.length - 1];
const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
if (length < MIN_LINE_LENGTH) return null;
let path = 0;
let wander = 0;
for (let i = 1; i < pts.length; i++) {
path += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
wander = Math.max(wander, Math.abs((b[0] - a[0]) * (a[1] - pts[i][1]) - (a[0] - pts[i][0]) * (b[1] - a[1])) / length);
}
if (path / length > MAX_WANDER || wander > Math.max(6, Math.min(40, length * 0.08))) return null;
return [a.slice(), lineEnd(a, b)];
}
function lineEnd(a, b) {
const deg = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
const off = Math.abs(deg % 90);
if (Math.min(off, 90 - off) > AXIS_SNAP_DEG) return b.slice();
const horizontal = Math.abs(Math.abs(deg) - 90) > 45;
return horizontal ? [b[0], a[1], b[2]] : [a[0], b[1], b[2]];
}
function reversals(pts, axis, extent) {
const minTravel = Math.max(8, extent * 0.3);
let dir = 0;
let extreme = pts[0][axis];
let count = 0;
for (const p of pts) {
const v = p[axis];
if (dir === 0) {
if (Math.abs(v - extreme) > minTravel) {
dir = Math.sign(v - extreme);
extreme = v;
}
} else if ((v - extreme) * dir > 0) {
extreme = v;
} else if (Math.abs(v - extreme) > minTravel) {
count++;
dir = -dir;
extreme = v;
}
}
return count;
}
function bounds(pts) {
let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
for (const [x, y] of pts) {
minX = Math.min(minX, x);
minY = Math.min(minY, y);
maxX = Math.max(maxX, x);
maxY = Math.max(maxY, y);
}
return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}
return { scratchOutTargets, straightLine, lineEnd, bounds };
})();
