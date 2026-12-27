// Từ tự thêm và tệp bộ thẻ (.txt của Anki, .csv của Excel). Máy chủ, trình duyệt và bản dùng thử dùng chung tệp này.
export const MAX_WORDS = 3000, MAX = { en: 120, vi: 300, ipa: 80, ex: 300 };
const flat = (s) => String(s ?? "").replace(/[\u0000-\u001f\u007f\s]+/g, " ").trim();
/** Làm sạch một từ; thiếu từ hoặc nghĩa thì trả về null. */
export function cleanWord(w) { const o = {}; for (const k of Object.keys(MAX)) o[k] = flat(w?.[k]).slice(0, MAX[k]); return o.en && o.vi ? o : null; }
export const sameKey = (w) => `${w.en}|${w.vi}`.toLowerCase();
/** Âm thanh của từ tự thêm: có sẵn trong bài học thì dùng, không thì trình duyệt đọc ("noi:"). */
export function ownCard(id, w, dict) { const d = dict.get(w.en.toLowerCase()); return { key: "my:" + id, id, own: true, en: w.en, vi: w.vi, ipa: w.ipa || d?.ipa || "", ex: w.ex, img: d && d.vi.toLowerCase() === w.vi.toLowerCase() ? d.img : undefined, a: d?.a || "noi:" + encodeURIComponent(w.en) }; }
export const dictOf = (words) => { const m = new Map(); for (const w of words) if (w.a && !w.glyph && !m.has(w.en.toLowerCase())) m.set(w.en.toLowerCase(), w); return m; };
/** Thêm đáp án nhiễu cho phần ôn tập: ưu tiên từ người học tự thêm, thiếu thì mượn từ trong bài. */
export function withOthers(card, own, pool) {
  const mix = (a) => a.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), seen = new Set([card.en.toLowerCase()]), vis = new Set([card.vi.toLowerCase()]), got = [];
  for (const w of [...mix(own), ...mix(pool)]) { if (got.length === 3) break; if (seen.has(w.en.toLowerCase()) || vis.has(w.vi.toLowerCase())) continue; seen.add(w.en.toLowerCase()); vis.add(w.vi.toLowerCase()); got.push(w); }
  return { ...card, ens: got.map((w) => w.en), vis: got.map((w) => w.vi) };
}

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const bare = (s) => s.replace(/\[sound:[^\]]*\]/gi, " ").replace(/\{\{c\d+::(.*?)(?:::.*?)?\}\}/g, "$1").replace(/<(style|script)[^>]*>[\s\S]*?<\/\1>/gi, " ").replace(/<\/?[a-z][^>]*>/gi, " ")
  .replace(/&(?:#(\d{1,6})|#x([\da-f]{1,5})|([a-z]+));/gi, (m, d, h, n) => (n ? ENT[n.toLowerCase()] ?? m : String.fromCodePoint(Math.min(d ? +d : parseInt(h, 16), 0x10ffff)))).replace(/^'(?=[=+@-])/, "").replace(/\s+/g, " ").trim();
function rowsOf(text, sep) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
    else if (c === '"' && !cell) q = true; else if (c === sep) { row.push(cell); cell = ""; } else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); } return rows;
}
const VIET = /[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/i, IPA = /^[/[].*[/\]]$|[ˈˌəɪʊæɔʃʒθðŋɑɜɛʌː]/, HEAD = /^(từ|từ vựng|tiếng anh|word|words|front|term|english|en|mặt trước|nghĩa|nghĩa tiếng việt|tiếng việt|meaning|back|definition|vietnamese|vi|mặt sau)$/i;
const SEPS = { tab: "\t", comma: ",", semicolon: ";", pipe: "|", colon: ":", space: " " };
/** Đọc tệp chữ: tự nhận dấu ngăn cột, bỏ dòng đầu đề và mã HTML của Anki, đoán cột nào là tiếng Việt. */
export function parseDeck(text) {
  text = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n"); let sep = ""; const skip = new Set();
  while (/^#[a-z][a-z ]*:/i.test(text)) { const [line] = text.split("\n", 1), i = line.indexOf(":"), k = line.slice(1, i).toLowerCase(), v = line.slice(i + 1); text = text.slice(line.length + 1); if (k === "separator") sep = SEPS[v.trim().toLowerCase()] || v[0] || "\t"; else if (/ column$/.test(k) && +v) skip.add(+v - 1); }
  if (!sep) { const top = text.split("\n").filter(Boolean).slice(0, 20), n = (s) => top.filter((l) => l.includes(s)).length; sep = ["\t", ";", ","].reduce((a, s) => (n(s) > n(a) ? s : a), "\t"); }
  let rows = rowsOf(text, sep).map((r) => r.filter((_, i) => !skip.has(i)).map(bare)).filter((r) => r.some(Boolean)); if (rows[0]?.length > 1 && HEAD.test(rows[0][0]) && HEAD.test(rows[0][1])) rows = rows.slice(1);
  const viet = (i) => rows.slice(0, 200).filter((r) => VIET.test(r[i] || "")).length, swap = viet(0) > viet(1);
  const words = [], bad = []; for (const r of rows) { const rest = r.slice(2), ipa = rest.find((x) => x.length <= MAX.ipa && IPA.test(x)) || "", w = cleanWord({ en: r[swap ? 1 : 0], vi: r[swap ? 0 : 1], ipa, ex: rest.find((x) => x && x !== ipa) }); w ? words.push(w) : bad.push(r.join(" ")); }
  return { words, bad: bad.length };
}
export const flip = (words) => words.map((w) => cleanWord({ ...w, en: w.vi, vi: w.en }));
const HEADS = ["Từ", "Nghĩa", "Phiên âm", "Ví dụ"], cells = (w) => [w.en, w.vi, w.ipa || "", w.ex || ""], safe = (s) => (/^[=+@-]/.test(s) ? "'" + s : s), quote = (s) => `"${s.replaceAll('"', '""')}"`;
export const toAnki = (words) => ["#separator:tab", "#html:false", "#columns:" + HEADS.join("\t"), ...words.map((w) => cells(w).map((s) => (/["\t\n]|^#/.test(s) ? quote(s) : s)).join("\t"))].join("\n") + "\n";
export const toCsv = (words) => "\uFEFF" + [HEADS, ...words.map((w) => cells(w).map(safe))].map((r) => r.map(quote).join(",")).join("\r\n") + "\r\n";
