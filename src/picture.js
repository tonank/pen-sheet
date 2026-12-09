const __mod_picture = (() => {
const PREFERRED_SIDE = 1200;
const MAX_SIDE = 2576;
const MAX_TOKENS = 4784;
const PATCH = 28;
const visualTokens = (w, h) => Math.ceil(w / PATCH) * Math.ceil(h / PATCH);
function exportScale(w, h) {
const preferred = Math.min(1.2, PREFERRED_SIDE / Math.max(w, h));
let fits = Math.min(1, MAX_SIDE / Math.max(w, h), PATCH * Math.sqrt(MAX_TOKENS / (w * h)));
while (visualTokens(Math.round(w * fits), Math.round(h * fits)) > MAX_TOKENS) fits *= 0.99;
return Math.max(preferred, fits);
}
return { visualTokens, exportScale };
})();
