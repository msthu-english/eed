// Bản dùng thử: thay máy chủ bằng dữ liệu lưu ngay trong trình duyệt (cùng cách tính với server/api.mjs)
import { anyUser, content, enter, leave, resume, who } from "./khoa.js";
let catalog = [], course, gamePool, lesson, outline, reviewItem, summary, words;
import { THEMES } from "./theme.js";
const KEY = () => "eed-thu:" + (who?.id || "khach"), DAY = 864e5, dayOf = (t = Date.now()) => new Date(t + 7 * 36e5).toISOString().slice(0, 10);
let mem = null;
/** Nạp bài học và tiến độ của người đang dùng (chưa đăng nhập là khách). */
async function ready() { await content(); ({ catalog, course, gamePool, lesson, outline, reviewItem, summary, words } = await import("./noidung.js")); try { mem = JSON.parse(localStorage.getItem(KEY())); } catch { mem = null; } }
const keep = () => { try { mem ? localStorage.setItem(KEY(), JSON.stringify(mem)) : localStorage.removeItem(KEY()); } catch { /* bộ nhớ đầy hoặc bị chặn */ } };
const need = (ok, m, code) => { if (!ok) throw Object.assign(new Error(m), { code }); }, me = () => { need(mem, "Hãy chọn lộ trình trước.", "auth"); return mem; };
const due = (u) => Object.entries(u.cards).filter(([k, c]) => c[1] <= Date.now() && words.has(k)).sort((a, b) => a[1][1] - b[1][1]);
const pub = (u) => u && { id: who?.id.slice(0, 8) || "khach", email: "", name: u.name, role: "user", track: u.track, course: u.course, goal: u.goal, xp: u.xp, tracks: catalog.map((t) => t.id), remind: "", theme: u.theme, pro: true, proUntil: 0, streak: [dayOf(), dayOf(Date.now() - DAY)].includes(u.last) ? u.streak : 0, today: u.days[dayOf()]?.[0] || 0, due: due(u).length };
function addXp(u, xp, sec) { const t = dayOf(); u.streak = u.last === t ? u.streak : u.last === dayOf(Date.now() - DAY) ? u.streak + 1 : 1; u.last = t; u.xp += xp; const d = (u.days[t] ||= [0, 0]); d[0] += xp; d[1] += sec; }
const low = (a) => new Set((a || []).map((w) => String(w).toLowerCase())), pick = (b) => { const c = course(b.course); need(c && c.track === b.track, "Hãy chọn lộ trình và lớp học."); return c; };
const R = {
  "POST login": async (_, b) => { await enter(b.user, b.password); await ready(); return {}; },
  "POST logout": async () => { leave(); await ready(); return {}; },
  "GET config": async () => { if (!catalog.length) { await resume(); await ready(); } return ({ user: pub(mem), ready: !!who, accounts: !!who || (await anyUser()), name: who?.name || "", tracks: catalog, trial: true, support: "", business: "", mail: false, dip: "auto", plans: { month: { name: "", amount: 0 }, year: { name: "", amount: 0 } } }); },
  "POST register": (_, b) => { const c = pick(b), name = String(b.name || "").trim().slice(0, 60) || "Bạn"; mem = { name, track: c.track, course: c.id, goal: 30, theme: "", xp: 0, streak: 0, last: "", days: {}, done: {}, cards: {}, games: {}, gx: {} }; return { user: pub(mem) }; },
  "PATCH me": (_, b) => { const u = me(); if (b.course !== undefined) { const c = pick(b); u.track = c.track; u.course = c.id; } if (b.name !== undefined) { need(String(b.name).trim(), "Hãy nhập tên."); u.name = String(b.name).trim().slice(0, 60); } if (b.goal !== undefined) u.goal = b.goal; if (b.theme !== undefined) { need(!b.theme || THEMES.some((t) => t.id === b.theme), "Không có theme này."); u.theme = b.theme; } return { user: pub(u) }; },
  "POST me/delete": () => { mem = null; return {}; },
  "GET me/stats": () => { const u = me(), cs = Object.values(u.cards); return { week: Array.from({ length: 7 }, (_, i) => dayOf(Date.now() - (6 - i) * DAY)).map((day) => ({ day, xp: u.days[day]?.[0] || 0, seconds: u.days[day]?.[1] || 0 })), lessons: Object.keys(u.done).length, words: { n: cs.length, known: cs.filter((c) => c[0] >= 4).length }, minutes: Math.round(Object.values(u.days).reduce((s, d) => s + d[1], 0) / 60) }; },
  "GET classes": () => ({ mine: [], joined: [], tasks: [] }),
  "GET course": (id) => { const c = course(id); need(c, "Không tìm thấy khóa học."); return { ...outline(c), done: mem?.done || {}, games: mem?.games || {}, start: null }; },
  "GET lesson": (id) => { const l = lesson(id); need(l, "Bài này không có trong bản dùng thử."); return l; },
  "POST lesson": (id, b) => {
    const u = me(), l = lesson(id); need(l, "Bài này không có trong bản dùng thử."); const score = b.total ? Math.round((b.right / b.total) * 100) : 100, xp = Math.round((10 + score / 10) / (id in u.done ? 2 : 1)), wrong = low(b.wrong);
    u.done[id] = Math.max(u.done[id] || 0, score);
    for (const s of l.steps) if (s.t === "word") { const k = `${id}:${s.k}`, miss = wrong.has(s.en.toLowerCase()), old = u.cards[k]; if (!old) u.cards[k] = [miss ? 0 : 1, Date.now() + (miss ? 36e5 : DAY)]; else if (miss) u.cards[k] = [0, Date.now() + 36e5]; }
    addXp(u, xp, Math.min(b.seconds, 3600)); return { xp, score, user: pub(u) };
  },
  "GET game": (id) => { const p = gamePool(id, true); need(p, "Unit này không có trong bản dùng thử."); return p; },
  "POST game": (id, b) => {
    const u = me(), p = gamePool(id, true), g = (u.games[id] ||= {}), old = g[b.game] || 0, t = dayOf(), used = u.gx[t] || 0, xp = Math.max(0, Math.min(10, Math.ceil(b.right / 2), 40 - used)), wrong = low(b.wrong); g[b.game] = Math.max(old, b.score); u.gx = { [t]: used + xp };
    for (const w of p.words) if (wrong.has(w.en.toLowerCase()) && u.cards[w.key]) u.cards[w.key] = [0, Math.min(u.cards[w.key][1], Date.now())]; if (b.right > 0) addXp(u, xp, Math.min(b.seconds, 600)); return { xp, best: g[b.game], record: b.score > old, user: pub(u) };
  },
  "GET words": () => { const seen = new Map(); for (const [k, [box]] of Object.entries(me().cards).reverse()) { const w = words.get(k); if (!w) continue; const id = `${w.en.toLowerCase()}|${w.vi}`, o = seen.get(id); if (o) o.box = Math.min(o.box, box); else seen.set(id, { en: w.en, vi: w.vi, ipa: w.ipa, img: w.img, a: w.a, box }); } return { words: [...seen.values()] }; },
  "GET review": () => ({ items: due(me()).slice(0, 15).map(([k]) => reviewItem(k)).filter(Boolean) }),
  "POST review": (_, b) => { const u = me(), GAP = [36e5, DAY, 3 * DAY, 7 * DAY, 16 * DAY, 40 * DAY]; let n = 0; for (const r of b.results) { const c = u.cards[r.key]; if (!c || c[1] > Date.now()) continue; const box = r.ok ? Math.min(c[0] + 1, 5) : 0; u.cards[r.key] = [box, Date.now() + GAP[box]]; n++; } if (n) addXp(u, n, Math.min(b.seconds, 3600)); return { xp: n, user: pub(u) }; },
  "GET summary": (id) => { const u = me(), s = summary(id); need(s, "Unit này không có trong bản dùng thử."); return { ...s, words: s.words.map(({ keys, ...w }) => { const b = keys.map((k) => u.cards[k]?.[0]).filter((x) => x !== undefined); return { ...w, box: b.length ? Math.min(...b) : null }; }) }; },
};
export async function local(path, body, method) {
  const m = method || (body ? "POST" : "GET"), [a, b] = path.split("?")[0].split("/"), fn = R[`${m} ${path}`] || R[`${m} ${a}`]; need(fn, "Phần này chỉ có ở bản đầy đủ.");
  const out = structuredClone(await fn(b, body || {})); if (m !== "GET" && path !== "login") keep(); return out;
}
