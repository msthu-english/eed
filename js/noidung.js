import { plain } from "./khoa.js";
const { letters, courses, lessons } = JSON.parse(plain());
export const TRACKS = [
  { id: "work", name: "Người đi làm", desc: "4 level, từ giao tiếp cơ bản đến đàm phán" },
  { id: "toeic", name: "Luyện thi TOEIC", desc: "Nghe, đọc và từ vựng theo từng Part" },
  { id: "kids", name: "Tiểu học", desc: "Lớp 1 đến lớp 5, học qua tranh và trò chơi" },
  { id: "school", name: "Cấp 2, cấp 3", desc: "Lớp 6 đến lớp 12, theo từng Unit" },
];
const meta = new Map(), byCourse = new Map();
export const words = new Map();
for (const c of courses) {
  byCourse.set(c.id, c);
  for (const u of c.units) for (const id of u.lessons) {
    meta.set(id, { free: u.free, course: c.id, track: c.track, unit: u });
    for (const s of lessons[id].steps) if (s.t === "word") words.set(`${id}:${s.k}`, s);
  }
}
export const course = (id) => byCourse.get(id);
export const lesson = (id) => (Object.hasOwn(lessons, id) ? { ...lessons[id], letters, ...pickMeta(id) } : null);
const pickMeta = (id) => { const m = meta.get(id); return { free: m.free, course: m.course, track: m.track, unit: m.unit.title }; };
export const catalog = TRACKS.map((t) => ({ ...t, courses: courses.filter((c) => c.track === t.id).map((c) => ({ id: c.id, title: c.title, units: c.units.length, ...(c.cefr && { cefr: c.cefr, desc: c.desc }) })) }));
export const outline = (c) => ({ id: c.id, track: c.track, title: c.title, units: c.units.map((u) => ({ ...u, lessons: u.lessons.map((id) => ({ id, title: lessons[id].title, kind: lessons[id].kind, n: lessons[id].steps.length })) })) });
/** Từ trong bài kèm đáp án nhiễu cùng bài, cho phần ôn tập. */
export function reviewItem(key) {
  const w = words.get(key); if (!w) return null;
  const sib = lessons[key.split(":")[0]].steps.filter((s) => s.t === "word" && s.en !== w.en && s.vi !== w.vi).sort(() => Math.random() - 0.5).slice(0, 3);
  return { key, en: w.en, vi: w.vi, ipa: w.ipa, img: w.img, glyph: w.glyph, a: w.a, ens: sib.map((s) => s.en), vis: sib.map((s) => s.vi) };
}

const unitOf = new Map(courses.flatMap((c) => c.units.map((u, i) => [u.id, { c, u, i }])));
/** Từ và câu cho trò chơi: lấy của Unit, thiếu thì mượn thêm từ các Unit gần nhất (chưa mua Pro thì chỉ mượn Unit miễn phí). */
export function gamePool(id, pro) {
  const at = unitOf.get(id); if (!at) return null;
  const { c, u, i } = at, near = [u, ...c.units.slice(0, i).reverse(), ...c.units.slice(i + 1)].filter((x) => x === u || pro || x.free);
  const ws = new Map(), ss = new Map(), vis = new Set();
  for (const x of near) {
    if (ws.size >= 10 && ss.size >= 8) break;
    const needW = ws.size < 10, needS = ss.size < 8;
    for (const l of x.lessons) for (const s of lessons[l].steps) {
      if (needW && s.t === "word" && !ws.has(s.en.toLowerCase()) && !vis.has(s.vi)) { vis.add(s.vi); ws.set(s.en.toLowerCase(), { key: `${l}:${s.k}`, en: s.en, vi: s.vi, img: s.img, a: s.a }); }
      // Câu lấy từ bài xếp câu, câu mẫu, câu ví dụ hoặc hội thoại; câu nào cũng có nghĩa hoặc giọng đọc làm gợi ý.
      if (!needS) continue;
      const qs = s.t === "order" ? [[s.ans, s.vi, s.a]] : s.t === "tip" ? s.ex || [] : s.t === "word" ? [[s.ex, s.exVi, s.exA]] : s.t === "listen" ? s.turns.map((t) => [t.x, t.vi, t.a]) : [];
      for (const [ans, vi, a] of qs) { const n = ans ? ans.trim().split(/\s+/).length : 0; if (n >= 3 && n <= 9 && (vi || a) && !/[_[\]\n/→]|\s-\s/.test(ans) && !ss.has(ans)) ss.set(ans, { ans, vi, a }); }
    }
  }
  return { id, no: u.no, title: u.title, free: u.free, course: c.id, track: c.track, words: [...ws.values()], sentences: [...ss.values()].slice(0, 16) };
}
/** Tổng hợp một Unit: mọi từ, mẫu câu và ngữ pháp, bỏ phần trùng. */
export function summary(id) {
  const at = unitOf.get(id); if (!at) return null; const ws = new Map(), ps = new Map();
  for (const l of at.u.lessons) for (const s of lessons[l].steps) {
    if (s.t === "word") { const k = `${s.en.toLowerCase()}|${s.vi}`, w = ws.get(k); if (w) w.keys.push(`${l}:${s.k}`); else ws.set(k, { keys: [`${l}:${s.k}`], en: s.en, vi: s.vi, ipa: s.ipa, img: s.img, a: s.a }); }
    if (s.t === "tip" && !ps.has(`${s.title}|${s.body}`)) ps.set(`${s.title}|${s.body}`, { title: s.title, body: s.body, ex: s.ex || [], kind: lessons[l].kind });
  }
  return { id, no: at.u.no, title: at.u.title, free: at.u.free, course: at.c.id, track: at.c.track, words: [...ws.values()], points: [...ps.values()] };
}
/** Kiểm tra đầu vào: chia khóa thành các chặng, mỗi chặng 4 câu trắc nghiệm lấy từ chính các Unit của chặng đó. Người đi làm: xếp level, chạy qua cả 4 level. */
export function placement(id) {
  const now = course(id), work = now.track === "work", list = work ? courses.filter((c) => c.track === "work") : [now], mix = (a) => a.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const bands = [], steps = [], main = (s) => s.t === "qr" || (s.t === "mc" && !s.tf && s.o.length > 2);
  list.forEach((c, k) => {
    const units = c.units.filter((u) => !u.lessons.every((l) => lessons[l].kind === "test")), n = work ? (k ? 2 : 1) : Math.min(5, Math.max(1, Math.floor(units.length / 2)));
    for (let i = 0; i < n; i++) {
      const us = units.slice(Math.round((i * units.length) / n), Math.round(((i + 1) * units.length) / n)), got = [];
      // xếp level thì chỉ hỏi mẫu câu, ngữ pháp: câu hỏi nghĩa một từ dễ đoán, khó phân biệt level
      const per = us.map((u) => mix(u.lessons.flatMap((l) => (work && lessons[l].kind !== "grammar" ? [] : lessons[l].steps.filter(main)))));
      for (let j = 0; got.length < 4 && j < 12; j++) for (const p of mix(per)) if (got.length < 4 && p[j] && !got.some((g) => g.done && g.done === p[j].done)) got.push(p[j]);
      const at = bands.length; bands.push({ course: c.id, level: work ? c.title : "", unit: us[0].id, no: us[0].no, title: us[0].title, free: us[0].free, to: us.at(-1).no }); steps.push(...got.map((s) => ({ ...s, band: at })));
    }
  });
  return { title: work ? "Người đi làm: xếp level" : now.title, bands, steps };
}
