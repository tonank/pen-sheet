const __mod_dom = (() => {
const { texToHtml } = __mod_tex;
const { DOLLAR, inline, markdownToHtml } = __mod_text;
function h(tag, props = {}, ...children) {
const el = document.createElement(tag);
for (const [k, v] of Object.entries(props)) {
if (v == null || v === false) continue;
if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
else if (k === "class") el.className = v;
else if (k === "html") el.innerHTML = v;
else el.setAttribute(k, v === true ? "" : v);
}
el.append(...children.flat().filter((c) => c != null && c !== false));
if (tag === "button" && props.title && !props["aria-label"] && !/\p{L}/u.test(el.textContent)) el.setAttribute("aria-label", props.title);
return el;
}
function toast(message) {
let stack = document.querySelector(".hwq-toasts");
if (!stack) document.body.append((stack = h("div", { class: "hwq-toasts", "aria-live": "polite" })));
const el = h("div", { class: "hwq-toast" }, message);
stack.append(el);
setTimeout(() => el.remove(), 4500);
}
let textLang;
function setTextLang(lang) {
textLang = lang;
}
function rich(text, cls = "hwq-rich") {
const src = String(text).replaceAll("\\$", DOLLAR);
let html = "";
let last = 0;
for (const m of src.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g)) {
html += inline(src.slice(last, m.index));
html += m[1] != null ? `<div class="hwq-math-block">${texToHtml(m[1])}</div>` : `<span class="hwq-math">${texToHtml(m[2])}</span>`;
last = m.index + m[0].length;
}
html += inline(src.slice(last));
return h("div", { class: cls, lang: textLang, html: html.replaceAll(DOLLAR, "$") });
}
function richMarkdown(text, cls = "pen-md") {
return h("div", { class: cls, lang: textLang, html: markdownToHtml(text, texToHtml) });
}
return { h, toast, setTextLang, rich, richMarkdown };
})();
