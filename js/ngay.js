/** Trang ngoài: cuộn trang là một ngày trôi qua. Cảnh ở /brand/ngay/{n|d}-{sang,trua,chieu,toi}.webp (n: màn ngang, d: màn dọc), kiểu dáng ở css/ngay.css. */
import { $$, html, icon } from "./ui.js";

const CARD = {
  sang: html`<b>coffee</b><small>cà phê</small><em>${icon("sound")} Nghe và nhắc lại</em>`,
  trua: html`<span class="wave">${Array.from({ length: 19 }, (_, i) => html`<i style="--h:${[30, 55, 80, 45, 95, 60, 35, 70, 100, 50, 75, 40, 88, 58, 30, 66, 90, 48, 34][i]}%;--i:${i}"></i>`)}</span><b class="s">Are you free for lunch?</b><small>Bạn rảnh ăn trưa không?</small>`,
  chieu: html`<small>Đâu là “hoàng hôn”?</small><span class="pops"><i>bridge</i><i class="ok">sunset</i><i>river</i></span>`,
  toi: html`<span class="dots">${[1, 3, 7, 16, 40].map((d) => html`<i>${d}</i>`)}</span><small>Gặp lại “coffee” sau 1, 3, 7, 16 rồi 40 ngày</small>`,
};
const BEATS = [
  ["sang", "7:00", "Sáng, học từ mới", "Mỗi bài khoảng 10 phút, vừa hết tách cà phê."],
  ["trua", "12:00", "Trưa, luyện nghe", "Nghe từng câu ngắn rồi chọn ý đúng."],
  ["chieu", "17:30", "Chiều, chơi một ván", "5 trò chơi dùng chính từ bạn vừa học."],
  ["toi", "21:00", "Tối, ôn trước khi ngủ", "Mỗi từ quay lại 5 lần, đúng lúc sắp quên."],
];
const AT = [0.28, 0.5, 0.72, 0.94], STEP = 0.22; // điểm giữa của từng buổi trên đoạn cuộn

export const dayStage = (hero, festive) => html`<section class="day"><div class="pin"><div class="scn" aria-hidden="true">${BEATS.map(([k]) => html`<i class="${k}"></i>`)}${festive && html`<i class="fest"></i>`}</div>
  <div class="say first">${hero}</div>${BEATS.map(([k, t, h, p], i) => html`<div class="say gio ${k}"><time>${t}</time><h2>${h}</h2><p>${p}</p><div class="demo" aria-hidden="true">${CARD[k]}</div>${i === 3 && html`<a class="btn big" href="/hoc-thu">Học thử ngay</a>`}</div>`)}
  <div class="times"><s></s>${BEATS.map(([, t, h], i) => html`<button type="button" data-go="${i}" aria-label="${t}, ${h}">${t}</button>`)}</div></div></section>`;

const cl = (x) => Math.min(1, Math.max(0, x)), ramp = (p, a, b) => { const t = cl((p - a) / (b - a)); return t * t * (3 - 2 * t); };
export function driveDay(root) {
  const el = root.querySelector(".day"), flat = matchMedia("(prefers-reduced-motion:reduce),(max-height:540px)");
  const first = el.querySelector(".first"), beats = $$(".gio", el), scenes = $$(".scn i", el), scn = el.querySelector(".scn"), fest = el.querySelector(".fest"), times = el.querySelector(".times"), dots = $$("[data-go]", el);
  setTimeout(() => el.classList.add("more"), 700); // ba cảnh sau tải sau, để trang hiện nhanh
  const show = (n, o, y) => { n.style.opacity = o; n.style.visibility = o < 0.02 ? "hidden" : "visible"; n.style.transform = `translateY(${y}px)`; };
  const span = () => el.offsetHeight - innerHeight;
  let tick = 0;
  const draw = () => {
    tick = 0; if (!el.isConnected) { removeEventListener("scroll", ask); removeEventListener("resize", ask); return; }
    if (flat.matches) { for (const n of [first, ...beats, scn, ...scenes, times]) n.removeAttribute("style"); return; }
    const p = cl(-el.getBoundingClientRect().top / span()), out = ramp(p, 0.05, 0.14);
    show(first, 1 - out, -out * 90);
    beats.forEach((b, i) => { const a = ramp(p, AT[i] - 0.11, AT[i] - 0.05), z = i < 3 ? ramp(p, AT[i] + 0.06, AT[i] + 0.11) : 0; show(b, a * (1 - z), (1 - a) * 46 - z * 46); b.style.setProperty("--k", ramp(p, AT[i] - 0.09, AT[i] - 0.03)); });
    for (let i = 1; i < 4; i++) scenes[i].style.opacity = ramp(p, AT[i] - STEP / 2 - 0.05, AT[i] - STEP / 2 + 0.05);
    if (fest) { fest.style.opacity = 1 - ramp(p, 0.08, 0.18); }
    scn.style.transform = `scale(${1 + 0.24 * p})`;
    times.style.opacity = ramp(p, 0.12, 0.18); times.style.visibility = p < 0.12 ? "hidden" : "visible"; times.style.setProperty("--p", cl((p - AT[0]) / (AT[3] - AT[0])));
    dots.forEach((d, i) => d.classList.toggle("on", p >= AT[i] - 0.09)); times.classList.toggle("moon", p > AT[3] - 0.11);
  };
  const ask = () => { tick ||= requestAnimationFrame(draw); };
  addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
  dots.forEach((d, i) => (d.onclick = () => scrollTo({ top: el.offsetTop + AT[i] * span(), behavior: "smooth" })));
  draw();
}

/** Trang đăng nhập: cảnh và lời chào theo giờ của người dùng. */
export function nowScene(h = new Date().getHours()) {
  const k = h >= 5 && h < 11 ? "sang" : h >= 11 && h < 16 ? "trua" : h >= 16 && h < 19 ? "chieu" : "toi";
  const [en, vi] = h >= 5 && h < 12 ? ["Good morning!", "Chào buổi sáng"] : h >= 12 && h < 18 ? ["Good afternoon!", "Chào buổi chiều"] : ["Good evening!", "Chào buổi tối"];
  return { k, en, vi };
}
