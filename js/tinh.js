// Bản dùng thử: thay máy chủ bằng dữ liệu lưu ngay trong trình duyệt (cùng cách tính với server/api.mjs)
import { anyUser, can, content, enter, isFull, leave, resume, takeInvite, who } from "./khoa.js";
let catalog = [], course, gamePool, lesson, outline, reviewItem, summary, words;
import { THEMES } from "./theme.js"; import { allDone, BONUS, grade, liveStreak, nextStreak, quests } from "./thoiquen.js"; import { cleanWord, dictOf, MAX_WORDS, ownCard, sameKey, withOthers } from "./bothe.js";
const KEY = () => "eed-thu:" + (who?.id || "khach"), DAY = 864e5, dayOf = (t = Date.now()) => new Date(t + 7 * 36e5).toISOString().slice(0, 10);
let mem = null;
let dict, pool; const own = (k) => (k.startsWith("my:") && Object.hasOwn(mem?.mine || {}, k.slice(3)) ? ownCard(+k.slice(3), mem.mine[k.slice(3)], dict) : null), wordOf = (k) => own(k) || words.get(k), itemOf = (k) => { const w = own(k); return w ? withOthers(w, Object.values(mem.mine), pool) : reviewItem(k); };
/** Nạp bài học và tiến độ của người đang dùng (chưa đăng nhập là khách). */
async function ready() { await content(); ({ catalog, course, gamePool, lesson, outline, reviewItem, summary, words } = await (isFull() ? import("./noidung.js?tat-ca") : import("./noidung.js"))); dict = dictOf(words.values()); pool = [...dict.values()]; try { mem = JSON.parse(localStorage.getItem(KEY())); } catch { mem = null; } }
const keep = () => { try { mem ? localStorage.setItem(KEY(), JSON.stringify(mem)) : localStorage.removeItem(KEY()); } catch { /* bộ nhớ đầy hoặc bị chặn */ } };
const need = (ok, m, code) => { if (!ok) throw Object.assign(new Error(m), { code }); }, me = () => { need(mem, "Hãy chọn lộ trình trước.", "auth"); return mem; };
const due = (u) => Object.entries(u.cards).filter(([k, c]) => !c[2] && c[1] <= Date.now() && wordOf(k)).sort((a, b) => a[1][1] - b[1][1]);
const dayRow = (u) => { const [xp = 0, seconds = 0, lessons = 0, reviews = 0, games = 0, bonus = 0] = u.days[dayOf()] || []; return { xp, seconds, lessons, reviews, games, bonus }; }, chain = (u) => ({ streak: u.streak, last: u.last, freeze: u.freeze ?? 1 });
const toItems = (keys) => keys.slice(0, 15).map((k) => { const w = itemOf(k); return w && { ...w, box: me().cards[k][0] }; }).filter(Boolean), weak = (u) => Object.keys(u.cards).filter((k) => u.cards[k][0] === 0 && !u.cards[k][2] && wordOf(k));
const pub = (u) => u && { id: who?.id.slice(0, 8) || "khach", email: "", name: u.name, role: "user", track: u.track, course: u.course, goal: u.goal, xp: u.xp, tracks: catalog.map((t) => t.id), remind: "", theme: u.theme, pro: true, proUntil: 0, streak: liveStreak(chain(u), dayOf()), freeze: u.freeze ?? 1, today: dayRow(u).xp, quests: quests(dayRow(u)), bonus: !!dayRow(u).bonus, weak: weak(u).length, due: due(u).length };
function addXp(u, xp, sec, kind, n = 1) {
  const t = dayOf(), s = nextStreak(chain(u), t); u.streak = s.streak; u.freeze = s.freeze; u.best = Math.max(u.best || 0, s.streak); u.last = t;
  const d = dayRow(u); d.xp += xp; d.seconds += sec; d[kind] += n; const bonus = !d.bonus && allDone(d) ? BONUS : 0; if (bonus) { d.xp += bonus; d.bonus = 1; }
  u.xp += xp + bonus; u.days[t] = [d.xp, d.seconds, d.lessons, d.reviews, d.games, d.bonus]; return { bonus, saved: s.used };
}
const low = (a) => new Set((a || []).map((w) => String(w).toLowerCase())), pick = (b) => { const c = course(b.course); need(c && c.track === b.track, "Hãy chọn lộ trình và lớp học."); return c; };
const R = {
  "POST login": async (_, b) => { await enter(b.user, b.password); try { await ready(); } catch (e) { leave(); await ready(); throw e; } return {}; },
  "POST logout": async () => { leave(); await ready(); return {}; },
  "GET config": async () => { let moi = "", note = ""; if (!catalog.length) { moi = await takeInvite(); try { await resume(); await ready(); } catch (e) { if (!e.het) throw e; note = e.message; leave(); await ready(); } } return ({ moi, note, han: who?.han || 0, user: pub(mem), ready: !!who, accounts: !!who || (await anyUser()), name: who?.name || "", tracks: catalog, trial: true, full: isFull(), admin: can(), support: "", business: "", mail: false, dip: "auto", plans: { month: { name: "", amount: 0 }, year: { name: "", amount: 0 } } }); },
  "POST register": (_, b) => { const c = pick(b), name = String(b.name || "").trim().slice(0, 60) || "Bạn"; mem = { name, track: c.track, course: c.id, goal: 30, theme: "", xp: 0, streak: 0, last: "", days: {}, done: {}, cards: {}, games: {}, gx: {} }; return { user: pub(mem) }; },
  "PATCH me": (_, b) => { const u = me(); if (b.course !== undefined) { const c = pick(b); u.track = c.track; u.course = c.id; } if (b.name !== undefined) { need(String(b.name).trim(), "Hãy nhập tên."); u.name = String(b.name).trim().slice(0, 60); } if (b.goal !== undefined) u.goal = b.goal; if (b.theme !== undefined) { need(!b.theme || THEMES.some((t) => t.id === b.theme), "Không có theme này."); u.theme = b.theme; } return { user: pub(u) }; },
  "POST me/delete": () => { mem = null; return {}; },
  "GET me/stats": () => { const u = me(), cs = Object.values(u.cards), next = Array(7).fill(0), day0 = Date.parse(dayOf()) - 7 * 36e5; for (const [k, c] of Object.entries(u.cards)) if (wordOf(k) && !c[2] && c[1] < day0 + 7 * DAY) next[Math.max(0, Math.floor((c[1] - day0) / DAY))]++; return { next, best: Math.max(u.best || 0, pub(u).streak), week: Array.from({ length: 7 }, (_, i) => dayOf(Date.now() - (6 - i) * DAY)).map((day) => ({ day, xp: u.days[day]?.[0] || 0, seconds: u.days[day]?.[1] || 0 })), lessons: Object.keys(u.done).length, words: { n: cs.length, known: cs.filter((c) => c[0] >= 4).length }, minutes: Math.round(Object.values(u.days).reduce((s, d) => s + d[1], 0) / 60) }; },
  "GET classes": () => ({ mine: [], joined: [], tasks: [] }),
  "GET course": (id) => { const c = course(id); need(c, "Không tìm thấy khóa học."); return { ...outline(c), done: mem?.done || {}, games: mem?.games || {}, start: null }; },
  "GET lesson": (id) => { const l = lesson(id); need(l, "Bài này không có trong bản dùng thử."); return l; },
  "POST lesson": (id, b) => {
    const u = me(), l = lesson(id); need(l, "Bài này không có trong bản dùng thử."); const score = b.total ? Math.round((b.right / b.total) * 100) : 100, xp = Math.round((10 + score / 10) / (id in u.done ? 2 : 1)), wrong = low(b.wrong);
    u.done[id] = Math.max(u.done[id] || 0, score);
    for (const s of l.steps) if (s.t === "word") { const k = `${id}:${s.k}`, miss = wrong.has(s.en.toLowerCase()), old = u.cards[k]; if (!old) u.cards[k] = [miss ? 0 : 1, Date.now() + (miss ? 36e5 : DAY)]; else if (miss) u.cards[k] = [0, Date.now() + 36e5, old[2]]; }
    const more = addXp(u, xp, Math.min(b.seconds, 3600), "lessons"); return { xp, score, ...more, user: pub(u) };
  },
  "GET game": (id) => { const p = gamePool(id, true); need(p, "Unit này không có trong bản dùng thử."); return p; },
  "POST game": (id, b) => {
    const u = me(), p = gamePool(id, true), g = (u.games[id] ||= {}), old = g[b.game] || 0, t = dayOf(), used = u.gx[t] || 0, xp = Math.max(0, Math.min(10, Math.ceil(b.right / 2), 40 - used)), wrong = low(b.wrong); g[b.game] = Math.max(old, b.score); u.gx = { [t]: used + xp };
    for (const w of p.words) if (wrong.has(w.en.toLowerCase()) && u.cards[w.key]) u.cards[w.key] = [0, Math.min(u.cards[w.key][1], Date.now()), u.cards[w.key][2]]; const more = b.right > 0 && addXp(u, xp, Math.min(b.seconds, 600), "games"); return { xp, ...more, best: g[b.game], record: b.score > old, user: pub(u) };
  },
  "GET words": () => { const seen = new Map(); for (const [k, [box, , off]] of Object.entries(me().cards).reverse()) { const w = words.get(k); if (!w) continue; const id = `${w.en.toLowerCase()}|${w.vi}`, o = seen.get(id); if (o) { o.box = Math.min(o.box, box); o.off &&= !!off; } else seen.set(id, { key: k, off: !!off, en: w.en, vi: w.vi, ipa: w.ipa, img: w.img, a: w.a, box }); } const mine = Object.keys(me().mine || {}).reverse().map((id) => ({ ...own("my:" + id), key: "my:" + id, box: me().cards["my:" + id]?.[0] ?? 1, off: !!me().cards["my:" + id]?.[2] })); return { words: [...mine, ...seen.values()] }; },
  "POST words": (id, b) => {
    const u = me(), many = id === "import", list = (many ? b.words : [b]).map(cleanWord); need(many || list[0], "Hãy nhập cả từ và nghĩa."); u.mine ||= {};
    const seen = new Set(Object.values(u.mine).map(sameKey)), room = MAX_WORDS - seen.size, now = Date.now(); let n = 0;
    for (const w of list) { if (!w || n >= room || seen.has(sameKey(w))) continue; seen.add(sameKey(w)); const k = (u.nid = (u.nid || 0) + 1); u.mine[k] = w; u.cards["my:" + k] = [1, now + (many ? Math.floor((b.from + n) / b.per) : 0) * DAY]; n++; }
    const full = room - n <= 0; need(many || n, full ? `Bạn đã có ${MAX_WORDS} từ, là mức tối đa.` : "Từ này đã có trong danh sách của bạn."); return { n, full, user: pub(u) };
  },
  "PATCH words": (id, b) => { const u = me(), w = cleanWord(b); need(own("my:" + id), "Không tìm thấy từ này."); need(w, "Hãy nhập cả từ và nghĩa."); need(!Object.entries(u.mine).some(([k, x]) => k !== id && sameKey(x) === sameKey(w)), "Từ này đã có trong danh sách của bạn."); u.mine[id] = w; return { user: pub(u) }; },
  "DELETE words": (id) => { const u = me(); need(own("my:" + id), "Không tìm thấy từ này."); delete u.mine[id]; delete u.cards["my:" + id]; return { user: pub(u) }; },
  "POST cards": (_, b) => { const u = me(), w = wordOf(b.key); need(w && u.cards[b.key], "Không tìm thấy từ này."); for (const k of b.key.startsWith("my:") ? [b.key] : Object.keys(u.cards)) { const x = wordOf(k); if (k === b.key || (!k.startsWith("my:") && x?.en.toLowerCase() === w.en.toLowerCase() && x.vi === w.vi)) u.cards[k][2] = b.off ? 1 : 0; } return { user: pub(u) }; },
  "GET review": (id) => ({ items: toItems(id === "weak" ? weak(me()) : due(me()).map(([k]) => k)) }),
  "POST review": (_, b) => { const u = me(), now = Date.now(); let n = 0; for (const r of b.results) { const c = u.cards[r.key]; const g = r.g ?? (r.ok ? 2 : 0); if (!c || (c[1] > now && (c[0] || g < 2))) continue; const x = grade(c[0], g); u.cards[r.key] = [x.box, now + x.gap, c[2]]; n++; } const more = n > 0 && addXp(u, n, Math.min(b.seconds, 3600), "reviews", n); return { xp: n, ...more, user: pub(u) }; },
  "GET summary": (id) => { const u = me(), s = summary(id); need(s, "Unit này không có trong bản dùng thử."); return { ...s, words: s.words.map(({ keys, ...w }) => { const b = keys.map((k) => u.cards[k]?.[0]).filter((x) => x !== undefined); return { ...w, box: b.length ? Math.min(...b) : null }; }) }; },
};
export async function local(path, body, method) {
  const m = method || (body ? "POST" : "GET"), [a, b] = path.split("?")[0].split("/"), fn = R[`${m} ${path}`] || R[`${m} ${a}`]; need(fn, "Phần này chỉ có ở bản đầy đủ.");
  const out = structuredClone(await fn(b, body || {})); if (m !== "GET" && path !== "login") keep(); return out;
}
