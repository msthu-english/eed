import { nguon, tep } from "./khoa.js";
export class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
export const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const out = (v) => (v === undefined || v === null || v === false || v === true ? "" : v instanceof Safe ? v.s : Array.isArray(v) ? v.map(out).join("") : esc(v));
/** Mẫu HTML tự mã hóa mọi giá trị chèn vào. */
export const html = (st, ...vs) => new Safe(st.reduce((a, s, i) => a + s + (i < vs.length ? out(vs[i]) : ""), ""));
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const money = (n) => n.toLocaleString("vi-VN") + "đ";
export const date = (t) => new Date(t).toLocaleDateString("vi-VN");

let timer;
export function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(timer); timer = setTimeout(() => t.classList.remove("on"), 4000); }

export const api = async (...a) => (await import("./tinh.js")).local(...a);

const player = new Audio();
let run = 0;
for (const e of ["playing", "pause", "ended"]) player.addEventListener(e, () => document.documentElement.classList.toggle("sound", e === "playing"));
export const stop = () => { run++; player.pause(); window.speechSynthesis?.cancel(); };
/** Từ người học tự thêm chưa có tệp giọng đọc thì nhờ trình duyệt đọc. */
let saying;
const speak = (text, rate) => new Promise((ok) => {
  const s = window.speechSynthesis; if (!s) return ok(false); const vs = s.getVoices(), en = vs.filter((v) => /^en[-_]US/i.test(v.lang)); saying = new SpeechSynthesisUtterance(text);
  saying.lang = "en-US"; saying.rate = rate * 0.9; const v = en.find((x) => x.localService) || en[0]; if (v) saying.voice = v; saying.onend = () => ok(true); saying.onerror = () => ok(false); s.speak(saying);
});
const one = (id, rate) => id.startsWith("noi:") ? speak(decodeURIComponent(id.slice(4)), rate) : new Promise((ok) => {
  player.onended = () => ok(true); player.onerror = () => ok(false);
  const me = run; nguon(id).then((u) => { if (me !== run) return ok(false); player.src = u; player.playbackRate = rate; return player.play(); }).catch(() => ok(false));
});
const warmed = new Set();
/** Tải trước giọng và tranh của câu kế tiếp để bấm là có ngay. */
export function warm(ids = [], imgs = []) {
  if (navigator.connection?.saveData) return;
  for (const [u, img] of [...ids.flatMap((a) => String(a || "").split(",")).filter((a) => /^[0-9a-f]{16}$/.test(a)).map((a) => [tep(a)]), ...imgs.filter(Boolean).map((i) => [`/eed/img/${i}`, 1])]) { if (warmed.has(u)) continue; warmed.add(u); if (img) new Image().src = u; else fetch(u, { priority: "low" }).then((r) => r.arrayBuffer()).catch(() => warmed.delete(u)); }
}
/** Gọi ngay trong lần chạm đầu tiên để điện thoại cho phép tự phát tiếng về sau. */
export const unlock = () => { player.src = "/eed/audio/im-lang.wav"; player.play().catch(() => {}); };
/** Phát lần lượt nhiều câu; câu mới bấm sẽ ngắt câu cũ. */
export async function play(ids, { rate = 1, gap = 350, on } = {}) {
  const me = ++run; window.speechSynthesis?.cancel(); player.pause(); ids = [].concat(ids).filter(Boolean);
  for (let i = 0; i < ids.length; i++) {
    on?.(i); const ok = await one(ids[i], rate);
    if (me !== run) return false;
    if (!ok) { on?.(-1); return false; }
    if (i < ids.length - 1) await new Promise((r) => setTimeout(r, Array.isArray(gap) ? gap[i] : gap));
    if (me !== run) return false;
  }
  on?.(-1); return true;
}

const P = {
  home: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.500a2.500 2.500 0 0 0 0 5H20"/><path d="M4 20.500v-15"/>',
  review: '<path d="M3 12a9 9 0 0 1 15.500-6.200L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.500 6.200L3 16"/><path d="M3 21v-5h5"/>',
  book: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.500L5 21V4a1 1 0 0 1 1-1z"/><path d="M9 8h6"/>', group: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.6-4 3-5.500 6.500-5.500s5.900 1.500 6.500 5.500"/><path d="M15.500 4.800a3.500 3.500 0 0 1 0 6.400M18 14.800c2 .7 3.100 2.300 3.500 5.200"/>', next: '<path d="m9 6 6 6-6 6"/>',
  chart: '<path d="M5 20V11M12 20V4M19 20v-6"/>', gear: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.500 4-6 8-6s7 1.500 8 6"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.500 0 2-1 1.600-2.200-.5-1.600.4-2.800 2-2.800H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10z"/><path d="M7.500 12h.01M9.500 7.800h.01M14.500 7.800h.01"/>', bell: '<path d="M6 10a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7zM10 20.500h4"/>', star: '<path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/>', shield: '<path d="M12 3 4 6v6c0 5 3.500 8 8 9 4.500-1 8-4 8-9V6z"/>',
  sound: '<path d="M4 9.500v5h3.500L13 19V5L7.500 9.500z"/><path d="M16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  game: '<path d="M7 7h10a5 5 0 0 1 4.900 6l-.9 4a2.500 2.500 0 0 1-4.400 1L15 16H9l-1.600 2A2.500 2.500 0 0 1 3 17l-.9-4A5 5 0 0 1 7 7z"/><path d="M8 10v3M6.500 11.500h3M15.500 11.500h.01M18 11.500h.01"/>', mute: '<path d="M4 9.500v5h3.500L13 19V5L7.500 9.500z"/><path d="m17 9.500 5 5M22 9.500l-5 5"/>',
  check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  fire: '<path d="M12 3c1 4 5 5.500 5 10.500A5 5 0 0 1 7 14c0-2 1-3 1.500-4.500C10 10.500 11 9 12 3z"/>', down: '<path d="m6 9 6 6 6-6"/>', play: '<path d="M7 4.500v15l12-7.500z"/>', back: '<path d="M15 5l-7 7 7 7"/>',
  word: '<path d="M4 19 9.500 5h1L16 19M6 14h8"/><path d="M19 9v10"/>', talk: '<path d="M4 5h16v11H11l-5 4v-4H4z"/>', listen: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.500"/><rect x="17" y="14" width="4" height="6" rx="1.500"/>',
  read: '<path d="M12 6c-2-1.500-5-2-9-2v14c4 0 7 .5 9 2 2-1.500 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14"/>', grammar: '<path d="M5 6h14M5 12h14M5 18h8"/>', eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>', eyeoff: '<path d="M9.900 5.700A9.500 9.500 0 0 1 12 5.500c6 0 9.500 6.500 9.500 6.500a17 17 0 0 1-2.700 3.400M6.200 7.300A17 17 0 0 0 2.500 12S6 18.500 12 18.500a9 9 0 0 0 4.500-1.200M4 4l16 16"/>', undo: '<path d="M8 5 4 9l4 4"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', write: '<path d="m4 20 1-5L16 4l4 4L9 19z"/>', test: '<path d="M6 3h12v18H6z"/><path d="m9 12 2 2 4-4"/>',
};
export const icon = (n) => new Safe(`<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ""}</svg>`);
export const spk = (id, label = "Nghe") => html`<button type="button" class="spk" data-a="${id}" aria-label="${label}">${icon("sound")}</button>`;
document.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b) play(b.dataset.a.split(","), { rate: +b.dataset.rate || 1, gap: b.dataset.gap ? b.dataset.gap.split(",").map(Number) : 350 }); });

/** Pháo giấy: mảnh màu bung ra từ một điểm rồi tự xóa. */
export function confetti(n = 24, x = 50, y = 60) {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const c = document.createElement("div"); c.className = "conf"; c.setAttribute("aria-hidden", "true"); const col = ["#f3d58a", "#aab4f0", "#a9dcc6", "#f2b6c8"];
  c.innerHTML = Array.from({ length: n }, (_, i) => { const a = Math.random() * 6.28, r = 90 + Math.random() * 260; return `<i style="left:${x}%;top:${y}%;background:${col[i % 4]};--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r - 140}px;--r:${Math.random() * 900 - 450}deg;animation-delay:${Math.random() * 0.12}s"></i>`; }).join("");
  document.body.append(c); setTimeout(() => c.remove(), 2200);
}
/** Bong bóng thoại nét mảnh lấy từ logo; bên trong là số hoặc chữ. */
export const mark = (t) => html`<span class="mark" aria-hidden="true"><svg viewBox="20 20 472 476"><path d="M190 36H322A154 154 0 0 1 476 190V246A154 154 0 0 1 322 400H232C204 436 162 468 108 480C98 482 92 472 98 464C114 442 122 418 122 384A154 154 0 0 1 36 246V190A154 154 0 0 1 190 36Z"/></svg><b>${t}</b></span>`;
const G = {
  orb: '<circle class="f" cx="24" cy="24" r="17"/><path d="M14.500 20a11 11 0 0 1 7-7"/>', card: '<rect x="18" y="7" width="20" height="29" rx="4.500" transform="rotate(12 28 21)"/><rect class="f" x="9" y="11" width="20" height="29" rx="4.500" transform="rotate(-8 19 25)"/>',
  bolt: '<path class="f" d="M27 6 12 27h10l-2.500 15L36 20H25.500z"/>', letters: '<path class="f" d="M8 37 18.500 11 29 37zM12 28h13"/><path d="M40 25v12M40 31a5.500 5.500 0 1 0-11 0 5.500 5.500 0 0 0 11 0z"/>',
  flag: '<path d="M13 7v35"/><path class="f" d="M13 10c8-5 13 4 23-1v17c-10 5-15-4-23 1z"/>', star: '<path class="f" d="m24 7 5.200 10.800 11.800 1.600-8.600 8.200 2.100 11.700L24 33.600l-10.500 5.700 2.100-11.700L7 19.400l11.800-1.600z"/>',
  heart: '<path class="f" d="M24 40C11 31 7 25 8 18c1-8 12-10 16-2 4-8 15-6 16 2 1 7-3 13-16 22z"/>', check: '<circle class="f" cx="24" cy="24" r="17"/><path d="m16 24.500 5.500 5.500L32.500 18.500"/>', clock: '<circle class="f" cx="24" cy="24" r="17"/><path d="M24 14v10.500l7 4"/>',
};
/** Hình minh họa nét mảnh. */
export const shape = (n, cls = "") => html`<svg class="obj ${cls}" viewBox="0 0 48 48" aria-hidden="true">${new Safe(G[n])}</svg>`;
/** Thư mục chứa app khi không nằm ở gốc tên miền (bản dùng thử trên GitHub Pages); bình thường là chuỗi rỗng. */
export const BASE = document.documentElement.dataset.base || "";
if (BASE) { const fix = () => { for (const a of document.querySelectorAll('a[href^="/"]')) { const h = a.getAttribute("href"); if (!h.startsWith(BASE + "/")) a.setAttribute("href", BASE + h); } }; new MutationObserver(fix).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["href"] }); }
export const bare = (p) => (BASE && (p + "/").startsWith(BASE + "/") ? p.slice(BASE.length) || "/" : p);
