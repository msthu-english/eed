/** Giao diện theo dịp. Đổi ngày, lời chào hoặc thêm dịp ở bảng DIPS; hình nằm ở /brand/dip/{art}-den.svg và {art}-{canh,goc}.webp (tools/dip/tranh.py), màu ở css/dip.css. */
// Mùng 1 Tết và rằm tháng 8 theo âm lịch Việt Nam (giờ GMT+7), năm 2026 đến 2045
const TET = "2026-02-17 2027-02-06 2028-01-26 2029-02-13 2030-02-02 2031-01-23 2032-02-11 2033-01-31 2034-02-19 2035-02-08 2036-01-28 2037-02-15 2038-02-04 2039-01-24 2040-02-12 2041-02-01 2042-01-22 2043-02-10 2044-01-30 2045-02-17".split(" ");
const RAM = "2026-09-25 2027-09-15 2028-10-03 2029-09-22 2030-09-12 2031-10-01 2032-09-19 2033-09-08 2034-09-26 2035-09-16 2036-10-04 2037-09-24 2038-09-13 2039-10-02 2040-09-20 2041-09-09 2042-09-28 2043-09-17 2044-10-05 2045-09-25".split(" ");
const utc = (s) => Date.parse(s + "T00:00:00Z") / 864e5;
/** Khoảng ngày dương cố định "MM-DD"; hoặc quanh một ngày âm: trước a ngày, sau b ngày. */
const solar = (from, to) => (md) => (from <= to ? md >= from && md <= to : md >= from || md <= to);
const lunar = (list, a, b) => (_, n) => list.some((d) => n >= utc(d) - a && n <= utc(d) + b);
// Trùng ngày thì dịp đứng trước được ưu tiên
export const DIPS = [
  { id: "tet", art: "tet", name: "Tết Nguyên đán", when: "14 ngày trước đến mùng 10", en: "Happy Lunar New Year", vi: "Chúc mừng năm mới", on: lunar(TET, 14, 9), fall: ["petal", "#f7b7c5", "#f8d667", "#f9ccd6"] },
  { id: "quoc-khanh", art: "le", name: "Quốc khánh 2/9", when: "30/8 đến 3/9", en: "Happy National Day", vi: "Mừng Quốc khánh 2/9", on: solar("08-30", "09-03"), fall: ["star", "#f3cf62", "#ee9a9d", "#f3cf62"] },
  { id: "trung-thu", art: "trungthu", name: "Trung thu", when: "10 ngày trước đến rằm tháng 8", en: "Happy Mid-Autumn Festival", vi: "Trung thu vui vẻ", on: lunar(RAM, 10, 0), fall: ["star", "#f0c866", "#c9b3ec", "#f3a996"] },
  { id: "khai-giang", art: "khaigiang", name: "Khai giảng", when: "4/9 đến 12/9", en: "Welcome back to school", vi: "Chào năm học mới", on: solar("09-04", "09-12"), fall: ["leaf", "#a9d6b6", "#f0c98a", "#a9cfe6"] },
  { id: "noel", art: "noel", name: "Giáng sinh", when: "1/12 đến 28/12", en: "Merry Christmas", vi: "Giáng sinh an lành", on: solar("12-01", "12-28"), fall: ["snow", "#7fa9c4"] },
  { id: "nam-moi", art: "nammoi", name: "Năm mới dương lịch", when: "29/12 đến 5/1", en: "Happy New Year", vi: "Chúc mừng năm mới", on: solar("12-29", "01-05"), fall: ["star", "#f0c65a", "#aab4f0", "#f2b6c8"] },
  { id: "phu-nu-8-3", art: "phunu", name: "Quốc tế Phụ nữ 8/3", when: "4/3 đến 9/3", en: "Happy Women's Day", vi: "Mừng ngày 8/3", on: solar("03-04", "03-09"), fall: ["petal", "#f4b3c8", "#d8c2f1", "#f7c9d4"] },
  { id: "le-30-4", art: "le", name: "Lễ 30/4 và 1/5", when: "28/4 đến 2/5", en: "Happy holidays", vi: "Mừng lễ 30/4 và 1/5", on: solar("04-28", "05-02"), fall: ["star", "#f3cf62", "#ee9a9d", "#f3cf62"] },
  { id: "thieu-nhi", art: "thieunhi", name: "Quốc tế Thiếu nhi 1/6", when: "28/5 đến 3/6", en: "Happy Children's Day", vi: "Mừng ngày 1/6", on: solar("05-28", "06-03"), fall: ["dot", "#f6b5b9", "#a9d2ef", "#f5d67c"] },
  { id: "phu-nu-20-10", art: "phunu", name: "Phụ nữ Việt Nam 20/10", when: "15/10 đến 21/10", en: "Happy Vietnamese Women's Day", vi: "Mừng ngày 20/10", on: solar("10-15", "10-21"), fall: ["petal", "#f4b3c8", "#d8c2f1", "#f7c9d4"] },
  { id: "halloween", art: "halloween", name: "Halloween", when: "25/10 đến 1/11", en: "Happy Halloween", vi: "Halloween vui vẻ", on: solar("10-25", "11-01"), fall: ["leaf", "#efa66b", "#b7a5d6", "#f2cf8f"] },
  { id: "nha-giao", art: "nhagiao", name: "Nhà giáo Việt Nam 20/11", when: "14/11 đến 21/11", en: "Happy Teachers' Day", vi: "Mừng ngày Nhà giáo 20/11", on: solar("11-14", "11-21"), fall: ["petal", "#f7bfc6", "#bfe0c9", "#fbd9a4"] },
];
/** Dịp của một ngày trên máy người dùng, không có thì trả undefined. */
export function dipOn(d) {
  const z = (n) => String(n).padStart(2, "0"), md = z(d.getMonth() + 1) + "-" + z(d.getDate()), n = utc(d.getFullYear() + "-" + md);
  return DIPS.find((x) => x.on(md, n));
}
const ARM = '<path d="M0 0V-10M0-6L-3-9M0-6L3-9"/>', SHAPE = {
  snow: (c) => `<g stroke="${c}" fill="none" stroke-width="1.5" stroke-linecap="round">${[0, 60, 120, 180, 240, 300].map((a) => `<g transform="rotate(${a})">${ARM}</g>`).join("")}</g>`,
  petal: (c) => `<path fill="${c}" d="M0-10C8-5 8 5 0 10C-8 5-8-5 0-10Z"/>`, star: (c) => `<path fill="${c}" d="M0-10L2.6-2.6L10 0L2.6 2.6L0 10L-2.6 2.6L-10 0L-2.6-2.6Z"/>`,
  leaf: (c) => `<path fill="${c}" d="M0-11C9-6 9 4 0 9C-9 4-9-6 0-11Z"/><path d="M0-7V12" stroke="#fff" stroke-width="1.2"/>`, dot: (c) => `<circle r="7" fill="${c}"/>`,
};
// Hiệu ứng nhẹ của từng bộ: burst = pháo hoa nở, rise = bay lên, fly = bay ngang, blink = lấp lánh
const wing = (a, b) => `<svg viewBox="0 0 40 32"><g class="flap"><path fill="${a}" d="M20 17C14 2 2 1 2 9C2 16 12 18 20 17Z"/><path fill="${b}" d="M20 17C12 17 6 21 9 27C12 31 18 25 20 17Z"/></g><g class="flap r"><path fill="${a}" d="M20 17C26 2 38 1 38 9C38 16 28 18 20 17Z"/><path fill="${b}" d="M20 17C28 17 34 21 31 27C28 31 22 25 20 17Z"/></g><path d="M20 11V25" stroke="#6b5a6e" stroke-width="1.6" stroke-linecap="round"/></svg>`;
const bird = (c, d) => `<svg viewBox="0 0 48 30"><path fill="${d}" class="beat" d="M24 16C22 6 14 1 6 2C10 8 14 14 21 18Z"/><path fill="${c}" d="M8 21C16 23 25 22 31 15C33 12 37 11 40 13L45 14.5L40 16.5C36 23 25 27 8 21Z"/><path fill="${c}" class="beat" d="M27 17C28 7 36 1 44 1C41 8 37 14 30 19Z"/></svg>`;
const air = (a, b) => `<svg viewBox="0 0 40 58"><path fill="${a}" d="M20 1C40 1 42 21 31 31L25 39H15L9 31C-2 21 0 1 20 1Z"/><path fill="${b}" d="M20 1C28 6 28 26 23 39H17C12 26 12 6 20 1Z"/><path d="M15 39L17 47M25 39L23 47" stroke="#a98a72" stroke-width="1"/><path fill="#c79a70" d="M15 47H25L24 55H16Z"/></svg>`;
const sky = `<svg viewBox="0 0 40 50"><defs><radialGradient id="kd" cy=".85"><stop stop-color="#fff4c4"/><stop offset="1" stop-color="#ee9c55"/></radialGradient></defs><circle cx="20" cy="30" r="19" fill="#ffd98a" opacity=".28"/><path fill="url(#kd)" d="M10 6Q20 0 30 6L33 34Q20 40 7 34Z"/><path fill="#c9733a" opacity=".5" d="M7 34Q20 40 33 34L32.5 37Q20 43 7.5 37Z"/></svg>`;
const paper = (c) => `<svg viewBox="0 0 48 36"><path fill="#fff" d="M2 18L46 2L30 32L20 23Z"/><path fill="${c}" d="M46 2L20 23L18 33L25 27.5L30 32Z" opacity=".75"/></svg>`;
const bat = (c) => `<svg viewBox="0 0 48 24"><path class="flapy" fill="${c}" d="M24 20C22 15 17 15 16 18C12 12 5 11 0 16C2 6 11 4 18 10L20 5L24 8L28 5L30 10C37 4 46 6 48 16C43 11 36 12 32 18C31 15 26 15 24 20Z"/></svg>`;
const ACT = {
  noel: ["blink", "#efc86c", "#ffffff"], nammoi: ["burst", "#efc25c", "#ee9fb6", "#9aa6ea", "#8ccbb2"], tet: ["fly", bird("#55607e", "#7c87a6"), bird("#55607e", "#7c87a6")],
  phunu: ["fly", wing("#f0a6be", "#f7cbd8"), wing("#c4abea", "#e0d2f5"), wing("#f9cf9a", "#fce5c6")], le: ["fly", bird("#ffffff", "#c9d6e6"), bird("#ffffff", "#c9d6e6"), bird("#ffffff", "#c9d6e6")],
  thieunhi: ["rise", air("#f1949d", "#fde3d3"), air("#8fc6ec", "#eaf5fd"), air("#c3a9ee", "#fbe6a8")], khaigiang: ["fly", paper("#94c4e2"), paper("#f4cf7c"), paper("#f0a7a8")],
  trungthu: ["rise", sky, sky, sky, sky], halloween: ["fly", bat("#8d78b8"), bat("#a795cf"), bat("#8d78b8")], nhagiao: ["fly", wing("#8cc6a2", "#c4e4d0"), wing("#f0a3ae", "#f9d3d8")],
};
function actors(art, r) {
  const [kind, ...x] = ACT[art];
  if (kind === "burst") return Array.from({ length: 5 }, (_, i) => `<u class="burst" style="left:${[14, 82, 30, 68, 92][i]}%;top:${[20, 16, 11, 27, 38][i]}%;--c:${x[i % x.length]};--z:${r(0.7, 1.15)};animation-delay:${i * 1.7}s">${Array.from({ length: 14 }, (_, k) => `<b style="--a:${(k * 360) / 14}deg;--d:${k % 2 ? 34 : 54}px;animation-delay:${i * 1.7}s"></b>`).join("")}</u>`).join("");
  if (kind === "blink") return Array.from({ length: 9 }, (_, i) => `<u class="blink" style="left:${r(3, 96)}%;top:${r(12, 60)}%;--w:${r(9, 17)}px;animation-delay:-${r(0, 5)}s"><svg viewBox="-12 -12 24 24">${SHAPE.star(x[0])}</svg></u>`).join("");
  return x.map((s, i) => { const t = r(26, 40); return `<u class="${kind}" style="--w:${r(26, 38)}px;${kind === "fly" ? `top:${12 + i * 13}%` : `left:${[8, 88, 72, 22][i]}%`};animation-duration:${t}s;animation-delay:-${((i + 0.35) / x.length) * t}s"><s style="animation-delay:-${i}s">${s}</s></u>`; }).join("");
}
export let dip = null;
let layer;
/** mode: "auto" theo ngày, "off" tắt, hoặc id của một dịp. */
export function setDip(mode = "auto") {
  dip = (mode === "off" ? null : mode === "auto" ? dipOn(new Date()) : DIPS.find((x) => x.id === mode)) || null;
  const h = document.documentElement; h.className = dip ? `dip dip-${dip.art}` : ""; layer?.remove(); layer = null;
  for (const k of ["den", "canh", "goc"]) dip ? h.style.setProperty("--" + k, `url(/eed/brand/dip/${dip.art}-${k}.${k == "den" ? "svg" : "webp"})`) : h.style.removeProperty("--" + k);
  if (!dip) return;
  const r = (a, b) => (a + Math.random() * (b - a)).toFixed(1), [kind, ...col] = dip.fall, big = kind === "snow" ? [8, 19] : [7, 14];
  layer = document.createElement("div"); layer.className = "fall"; layer.setAttribute("aria-hidden", "true");
  layer.innerHTML = Array.from({ length: innerWidth < 760 || navigator.hardwareConcurrency <= 4 ? 9 : 20 }, (_, i) => { const t = r(14, 26); return `<i style="left:${r(0, 98)}%;--s:${r(...big)}px;--x:${r(-60, 60)}px;animation-duration:${t}s;animation-delay:-${r(0, t)}s"><svg viewBox="-12 -12 24 24">${SHAPE[kind](col[i % col.length])}</svg></i>`; }).join("") + actors(dip.art, r);
  document.body.append(layer);
  // Trong trang học, hiệu ứng chỉ chạy khoảng 20 giây đầu rồi tan dần: đỡ tốn pin, máy yếu cuộn vẫn mượt
  const me = layer; let n = 0; const t = setInterval(() => { if (!me.isConnected) return clearInterval(t); if (!document.querySelector(".shell") || ++n < 10) return; clearInterval(t); me.classList.add("tan"); setTimeout(() => me.remove(), 1600); }, 2000);
}
