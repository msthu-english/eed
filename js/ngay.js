/** Trang ngoài: mỗi lần cuộn sang một buổi trong ngày. Cảnh ở /brand/ngay/{n|d}-{sang,trua,chieu,toi}.webp (n: màn ngang, d: màn dọc), kiểu dáng ở css/ngay.css. */
import { $$, Safe, html, icon } from "./ui.js";

const CARD = {
  sang: html`<b>coffee</b><small>cà phê</small><em>${icon("sound")} Nghe và nhắc lại</em>`,
  trua: html`<span class="wave">${Array.from({ length: 19 }, (_, i) => html`<i style="--h:${[30, 55, 80, 45, 95, 60, 35, 70, 100, 50, 75, 40, 88, 58, 30, 66, 90, 48, 34][i]}%;--i:${i}"></i>`)}</span><b class="s">Are you free for lunch?</b><small>Bạn rảnh ăn trưa không?</small>`,
  chieu: html`<small>Đâu là “hoàng hôn”?</small><span class="pops"><i>bridge</i><i class="ok">sunset</i><i>river</i></span>`,
  toi: html`<span class="dots">${[1, 3, 7, 16, 40].map((d) => html`<i>${d}</i>`)}</span><small>Gặp lại “coffee” sau 1, 3, 7, 16 rồi 40 ngày</small>`,
};
const sun = (d) => new Safe(`<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`);
const ICON = {
  sang: sun('<path d="M3 19h18M7 19a5 5 0 0 1 10 0M12 10V4M9.500 6.500 12 4l2.500 2.500M4.200 11.200l1.400 1.400M19.800 11.200l-1.400 1.400"/>'),
  trua: sun('<circle cx="12" cy="12" r="4.200"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>'),
  chieu: sun('<path d="M3 17h18M7 17a5 5 0 0 1 10 0M8 21h8M12 3v5M9.500 5.700 12 8.200l2.500-2.500M4.200 9.200l1.400 1.400M19.800 9.200l-1.400 1.400"/>'),
  toi: sun('<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/><path d="M17 3.500v4M15 5.500h4"/>'),
};
const BEATS = [
  ["sang", "Sáng", "Sáng, học từ mới", "Mỗi bài khoảng 10 phút, vừa hết tách cà phê."],
  ["trua", "Trưa", "Trưa, luyện nghe", "Nghe từng câu ngắn rồi chọn ý đúng."],
  ["chieu", "Chiều", "Chiều, chơi một ván", "5 trò chơi dùng chính từ bạn vừa học."],
  ["toi", "Tối", "Tối, ôn trước khi ngủ", "Mỗi từ quay lại 5 lần, đúng lúc sắp quên."],
];

export const dayStage = (hero, festive) => html`<section class="day"><div class="pin"><div class="scn" aria-hidden="true">${BEATS.map(([k]) => html`<i class="${k}"></i>`)}${festive && html`<i class="fest"></i>`}</div>
  <div class="say first">${hero}</div>${BEATS.map(([k, , h, p], i) => html`<div class="say gio ${k}"><span class="buoi">${ICON[k]}</span><h2>${h}</h2><p>${p}</p><div class="demo" aria-hidden="true">${CARD[k]}</div>${i === 3 && html`<a class="btn big" href="/hoc-thu">Học thử ngay</a>`}</div>`)}
  <div class="times">${BEATS.map(([k, t], i) => html`<button type="button" class="${k}" data-go="${i + 1}">${ICON[k]}<span>${t}</span></button>`)}</div></div></section>`;

/** Năm chặng: 0 lời chào, 1-4 bốn buổi. Lăn, vuốt hoặc bấm phím một lần là sang hẳn chặng kế; hình đổi theo chặng, không theo từng điểm cuộn. */
export function driveDay(root) {
  const el = root.querySelector(".day"), flat = matchMedia("(prefers-reduced-motion:reduce),(max-height:540px)"), off = new AbortController(), on = (t, f, passive = true) => addEventListener(t, f, { passive, signal: off.signal });
  const says = $$(".say", el), scenes = $$(".scn i:not(.fest)", el), dots = $$("[data-go]", el), LAST = 4;
  setTimeout(() => el.classList.add("more"), 700); // ba cảnh sau tải sau, để trang hiện nhanh
  let cur = -1, free = 0, seen = 0, force = 0, y0 = null;
  const unit = () => (el.offsetHeight - 40 - innerHeight) / LAST, top = () => scrollY - el.offsetTop;
  const paint = (n) => {
    if (n === cur) return; cur = n; el.dataset.i = n;
    says.forEach((s, i) => { s.classList.toggle("on", i === n); s.classList.toggle("was", i < n); }); scenes.forEach((s, i) => s.classList.toggle("on", i < Math.max(n, 1)));
    dots.forEach((d, i) => { d.classList.toggle("on", i + 1 === n); i + 1 === n ? d.setAttribute("aria-current", "step") : d.removeAttribute("aria-current"); });
  };
  const gone = () => !el.isConnected && (off.abort(), true);
  const sync = () => { if (gone() || flat.matches) return; const x = Math.min(LAST, Math.max(0, top() / unit())); if (Math.abs(x - cur) > 0.15) paint(x > cur ? Math.ceil(x - 0.15) : Math.floor(x + 0.15)); };
  const go = (n) => { free = performance.now() + 620; paint(n); scrollTo({ top: el.offsetTop + n * unit(), behavior: "instant" }); };
  const inside = () => !gone() && !flat.matches && top() < LAST * unit() + 2, ends = (d) => (d > 0 ? cur >= LAST : cur <= 0);
  on("wheel", (e) => {
    if (e.ctrlKey || !inside() || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    const now = performance.now(), v = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 800 : 1), drift = e.timeStamp - seen < 250 && v < force; seen = e.timeStamp; force = v; // đà trượt của bàn di chuột yếu dần thì bỏ qua
    if (now < free) return e.preventDefault(); if (ends(e.deltaY)) return; e.preventDefault(); if (!drift && v > 3) go(cur + Math.sign(e.deltaY));
  }, false);
  on("touchstart", (e) => { y0 = e.touches.length === 1 && inside() ? e.touches[0].clientY : null; });
  on("touchmove", (e) => {
    if (y0 === null || e.touches.length > 1 || !e.cancelable) return; const d = y0 - e.touches[0].clientY; if (y0 !== "xong" && ends(d)) return;
    e.preventDefault(); if (y0 !== "xong" && Math.abs(d) > 28) { y0 = "xong"; go(cur + Math.sign(d)); }
  }, false);
  on("keydown", (e) => {
    const d = { ArrowDown: 1, PageDown: 1, " ": e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key]; if (!d || !inside() || ends(d) || e.ctrlKey || e.altKey || e.metaKey || (e.key === " " && e.target.closest("a,button"))) return;
    e.preventDefault(); if (performance.now() >= free) go(cur + d);
  }, false);
  on("scroll", sync); on("resize", () => { if (!gone() && !flat.matches && cur > 0 && top() < LAST * unit() + innerHeight / 2) scrollTo({ top: el.offsetTop + cur * unit(), behavior: "instant" }); });
  dots.forEach((d) => (d.onclick = () => go(+d.dataset.go)));
  paint(0); sync();
}

/** Trang đăng nhập: cảnh và lời chào theo giờ của người dùng. */
export function nowScene(h = new Date().getHours()) {
  const k = h >= 5 && h < 11 ? "sang" : h >= 11 && h < 16 ? "trua" : h >= 16 && h < 19 ? "chieu" : "toi";
  const [en, vi] = h >= 5 && h < 12 ? ["Good morning!", "Chào buổi sáng"] : h >= 12 && h < 18 ? ["Good afternoon!", "Chào buổi chiều"] : ["Good evening!", "Chào buổi tối"];
  return { k, en, vi };
}
