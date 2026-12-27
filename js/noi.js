/** Luyện nói: so câu nói với câu mẫu, mẹo sửa âm, góp ý câu tự do. Phần đầu chỉ tính toán (dùng được trong kiểm thử), phần cuối mở micro. */
const FULL = { "can't": "cannot", "won't": "will not", "shan't": "shall not", "let's": "let us" };
export const norm = (s) => s.toLowerCase().replace(/[’‘`]/g, "'").replace(/\b(can't|won't|shan't|let's)\b/g, (m) => FULL[m]).replace(/can not/g, "cannot")
  .replace(/n't\b/g, " not").replace(/'re\b/g, " are").replace(/'m\b/g, " am").replace(/'ll\b/g, " will").replace(/'ve\b/g, " have").replace(/\b(he|she|it|that|what|where|who|there|here)'s\b/g, "$1 is")
  .replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();

const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" "), TENS = "x x twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
/** Trình duyệt hay ghi số bằng chữ số: đổi về chữ để so cho đúng. */
export function spellNum(n) {
  if (n < 20) return ONES[n]; if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : "");
  if (n < 1000) return ONES[Math.floor(n / 100)] + " hundred" + (n % 100 ? " and " + spellNum(n % 100) : "");
  if (n < 1e6) return spellNum(Math.floor(n / 1000)) + " thousand" + (n % 1000 ? " " + spellNum(n % 1000) : ""); return String(n);
}
/** Giờ, tiền, phần trăm mà trình duyệt tự viết gọn. */
const loose = (s) => s.replace(/(\d),(?=\d{3})/g, "$1").replace(/\$\s?(\d[\d.]*)/g, "$1 dollars").replace(/%/g, " percent").replace(/(\d+):(\d\d)/g, (_, h, m) => `${h} ${+m ? m : ""}`).replace(/\b(a|p)\.?m\b\.?/gi, "$1m");
const words = (s) => norm(loose(s)).replace(/\b\d{1,6}\b/g, (n) => spellNum(+n)).split(" ").filter(Boolean);
const SAME = [["to", "two", "too"], ["for", "four"], ["there", "their"], ["your", "you're"], ["right", "write"], ["no", "know"], ["hear", "here"], ["by", "buy", "bye"], ["won", "one"], ["ate", "eight"], ["meet", "meat"], ["week", "weak"], ["see", "sea"], ["our", "hour"], ["its", "it's"], ["ok", "okay"], ["mr", "mister"], ["whether", "weather"], ["wear", "where"], ["break", "brake"], ["principal", "principle"], ["colour", "color"], ["centre", "center"], ["programme", "program"]];
const twin = (a, b) => a === b || SAME.some((g) => g.includes(a) && g.includes(b));
function dist(a, b) { const d = Array.from({ length: b.length + 1 }, (_, j) => j); for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] !== b[j - 1])); p = t; } } return d[b.length]; }
const near = (a, b) => 1 - dist(a, b) / Math.max(a.length, b.length);

/** Căn hai dãy từ. Trả về mỗi từ mẫu kèm từ nghe được ("" là thiếu) và các từ thừa. */
function align(want, said) {
  const n = want.length, m = said.length, D = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i ? (j ? 0 : i) : j)));
  const sub = (i, j) => (twin(want[i], said[j]) ? 0 : 1.6 - near(want[i], said[j]));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j - 1] + sub(i - 1, j - 1), D[i - 1][j] + 1, D[i][j - 1] + 1);
  const heard = Array(n).fill(""), extra = []; let i = n, j = m;
  while (i || j) { if (i && j && Math.abs(D[i][j] - D[i - 1][j - 1] - sub(i - 1, j - 1)) < 1e-9) heard[--i] = said[--j]; else if (i && Math.abs(D[i][j] - D[i - 1][j] - 1) < 1e-9) i--; else extra.unshift(said[--j]); }
  return { heard, extra, cost: D[n][m] };
}
/** So câu mẫu với các cách trình duyệt nghe được, lấy cách sát nhất.
 *  list: [{w: từ như trong câu, ok, free: tên riêng nên không trừ, heard}], pct 0-100. */
export function compare(ans, alts) {
  const shown = ans.split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)), parts = shown.map(words), want = parts.flat();
  const best = (alts.length ? alts : [""]).map((t) => align(want, words(t))).sort((a, b) => a.cost - b.cost)[0]; let at = 0;
  const list = shown.map((w, i) => {
    const mine = parts[i], heard = best.heard.slice(at, at + mine.length), ok = mine.every((x, k) => heard[k] && twin(x, heard[k])); at += mine.length;
    // tên riêng (viết hoa giữa câu) thì trình duyệt thường ghi sai chính tả: không trừ điểm
    const free = !ok && i > 0 && /^[A-Z][a-z]/.test(w) && !/[.?!]$/.test(shown[i - 1]); return { w, key: mine.join(" "), ok, free, heard: heard.filter(Boolean).join(" ") };
  });
  const sc = list.filter((x) => !x.free), good = sc.filter((x) => x.ok).length; return { list, extra: best.extra, good, of: sc.length, pct: sc.length ? Math.round((good / sc.length) * 100) : 100 };
}

const SMALL = new Set("a an the to of in on at for is are am was were be been do does did have has had will would and or it he she that".split(" "));
/** Các lỗi người Việt hay gặp. Mỗi mục: [kiểm tra(từ mẫu, từ nghe được), lời khuyên]. */
const cut = (w) => w.replace(/e$/, "");
const TIPS = [
  [(w, h) => /(s|z)$/.test(w) && h && w.replace(/e?s$/, "") === h, (w) => `“${w}”: đừng bỏ âm “s” ở cuối.`],
  [(w, h) => /ed$/.test(w) && h && (w.slice(0, -2) === h || w.slice(0, -1) === h), (w) => `“${w}”: đuôi “-ed” cần đọc nhẹ thành /t/, /d/ hoặc /ɪd/.`],
  [(w, h) => /th/.test(w) && !/th/.test(h), (w) => `“${w}”: với âm “th”, đặt đầu lưỡi giữa hai hàm răng rồi đẩy hơi ra.`],
  [(w, h) => h && /[tdkpgbf]$|ch$|sh$|ce$|ge$|ve$/.test(cut(w)) && w[0] === h[0] && cut(h).slice(-1) !== cut(w).slice(-1), (w) => `“${w}”: đọc rõ phụ âm cuối, đừng nuốt âm.`],
  [(w, h) => /^sh/.test(w) !== /^sh/.test(h) && /^(sh?|ch)/.test(w) && /^(sh?|ch)/.test(h), (w) => `“${w}”: phân biệt “s” (môi mở) với “sh” (môi chu ra).`],
  [(w, h) => /^r/.test(w) && /^[lzwgy]/.test(h), (w) => `“${w}”: âm “r” cong lưỡi lên, không chạm vòm miệng.`],
  [(w, h) => (/^l/.test(w) && /^n/.test(h)) || (/^n/.test(w) && /^l/.test(h)), (w) => `“${w}”: phân biệt “l” (hơi ra hai bên lưỡi) với “n” (hơi ra mũi).`],
  [(w, h) => (/^v/.test(w) && /^[wbdy]/.test(h)) || (/^w/.test(w) && /^[vgh]/.test(h)), (w) => `“${w}”: “v” chạm răng vào môi dưới, còn “w” thì tròn môi.`],
  [(w, h) => /^p/.test(w) && /^b/.test(h), (w) => `“${w}”: âm “p” cần bật hơi mạnh.`],
  [(w, h) => /ee|ea/.test(w) && h && w.replace(/ee|ea/, "i") === h.replace(/e$/, ""), (w) => `“${w}”: kéo dài âm “ee”, miệng hơi cười.`],
  [(w, h) => h && /^[^aeiou]i[^aeiou]+$/.test(w) && /ee|ea/.test(h), (w) => `“${w}”: đọc âm “i” ngắn, dứt khoát.`],
  [(w, h) => /^[^aeiou']{2,}/.test(w) && h && w[0] === h[0] && !h.startsWith(w.match(/^[^aeiou']+/)[0]), (w) => `“${w}”: đọc liền cụm phụ âm “${w.match(/^[^aeiou']+/)[0]}” ở đầu, đừng bỏ âm nào.`],
];
/** Tối đa 3 lời khuyên cho một lần nói. */
export function advise({ list, extra, pct }) {
  const out = [], miss = list.filter((x) => !x.ok && !x.free), small = miss.filter((x) => !x.heard && SMALL.has(x.key));
  for (const x of miss.filter((y) => y.heard && !y.key.includes(" "))) { const t = TIPS.find(([f]) => f(x.key, x.heard)); if (t && !out.includes(t[1](x.key))) out.push(t[1](x.key)); }
  if (small.length) out.push(`Bạn bỏ sót ${small.map((x) => `“${x.key}”`).slice(0, 3).join(", ")}. Từ nhỏ đọc lướt nhưng vẫn phải có.`);
  const gone = miss.filter((x) => !x.heard && !SMALL.has(x.key)); if (gone.length > 1 && pct < 70) out.push("Chia câu thành cụm 3 đến 4 từ, nói chậm từng cụm rồi mới ghép lại.");
  if (extra.length > 1) out.push(`App nghe thừa ${extra.slice(0, 3).map((x) => `“${x}”`).join(", ")}. Nói liền mạch, đừng lặp từ.`);
  if (!out.length && miss.length) out.push("Nhại theo từ màu đỏ 2 đến 3 lần rồi nói lại cả câu.");
  return out.slice(0, 3);
}
export const praise = (p) => (p === 100 ? "Rất tốt, nghe rõ từng từ." : p >= 80 ? "Tốt, chỉ còn vài từ chưa rõ." : p >= 50 ? "Khá ổn, luyện thêm các từ màu đỏ nhé." : "Chưa rõ lắm. Nghe mẫu chậm rồi thử lại nhé.");

/** Lỗi ngữ pháp thường gặp của người Việt: [mẫu, cách sửa ($1...), giải thích]. */
const V = "work|live|like|want|need|go|have|know|think|speak|study|help|make|use|play|eat|feel|say|get|take|come|look|love|call|start|finish|buy|sell|teach|learn|manage", PAST = { go: "went", have: "had", eat: "ate", buy: "bought", see: "saw", meet: "met", make: "made", take: "took", get: "got", come: "came", do: "did", work: "worked", visit: "visited", finish: "finished", start: "started", call: "called", send: "sent", write: "wrote", speak: "spoke", learn: "learned", play: "played" };
const third = (v) => (v === "have" ? "has" : /(o|sh|ch|s|x)$/.test(v) ? v + "es" : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + "ies" : v + "s");
const RULES = [
  [/\b(i|you|we|they) (am|are|'m|'re)? ?(not )?agree\b/i, (m) => (/\b(am|are)\b|'/.test(m[0]) ? `${m[1]} ${m[3] ? "don't " : ""}agree` : null), "“agree” là động từ, không dùng với am, is, are."],
  [/\bvery (like|love|enjoy|want)\b/i, (m) => `really ${m[1]}`, "Trước động từ dùng “really”, không dùng “very”."],
  [/\b(like|love|enjoy) (.{2,30}?) very much more\b/i, (m) => `${m[1]} ${m[2]} much more`, "Bỏ “very” khi so sánh."],
  [new RegExp(`\\b(he|she|it) (${V})\\b(?! to be)`, "i"), (m, s) => (/^it like/i.test(m[0]) || /\b(yesterday|ago|last (week|month|year|night))\b/i.test(s) || /\b(did|does|do|can|will|would|should|could|must|may|might|let|make|makes|made|have|had|help|to|is|was|see|saw|hear|heard|watch|doesn't|didn't)\b[^.?!,]*$/i.test(s.slice(0, m.index)) ? null : `${m[1]} ${third(m[2].toLowerCase())}`), "Chủ ngữ he, she, it ở hiện tại đơn: động từ thêm -s."],
  [/\b(he|she|it) (don't|do not)\b/i, (m) => `${m[1]} doesn't`, "he, she, it đi với “doesn't”."],
  [/\b(i|you|we|they) (doesn't|does not)\b/i, (m) => `${m[1]} don't`, "I, you, we, they đi với “don't”."],
  [/\b(doesn't|does not|didn't|did not) (\w+?)(ed|es|s)\b/i, (m) => (/^(ne|spe|fe|succe|excee|proce|pas|discus|focu|mis|gues|proces|acces|expres|cros|addres|alway|thi|hi|i|a|busines|les|unles|pres|dres|impres|stres|los|sometime|perhap)$/i.test(m[2]) ? null : `${m[1]} + động từ gốc`), "Sau doesn't, didn't dùng động từ gốc, không thêm -s, -ed."],
  [/\b(i|we|you|they) (was|is)\b/i, (m, s) => (!/(^|[.?!,] |\b(and|but|because|that|if|so|when|think|know) )$/i.test(s.slice(0, m.index)) ? null : m[1].toLowerCase() === "i" ? (m[2].toLowerCase() === "is" ? "I am" : null) : `${m[1]} ${m[2].toLowerCase() === "is" ? "are" : "were"}`), "Chia động từ “to be” theo chủ ngữ."],
  [/\bpeople (is|was|has|does)\b/i, (m) => `people ${{ is: "are", was: "were", has: "have", does: "do" }[m[1].toLowerCase()]}`, "“people” là số nhiều."],
  [/\bmore (better|bigger|smaller|cheaper|faster|easier|harder|higher|lower|older|younger|worse|longer)\b/i, (m) => `much ${m[1]}`, "So sánh hơn đã có đuôi -er thì bỏ “more”."],
  [/\bi have (\d+|\w+(?:[- ]\w+)?) years? old\b/i, (m) => `I am ${m[1]} years old`, "Nói tuổi dùng “I am”."],
  [/\b(discuss|discussed|discussing) about\b/i, (m) => m[1], "Sau “discuss” không có “about”."],
  [/\b(contact|contacted) (with|to)\b/i, (m) => m[1], "Sau động từ “contact” không có giới từ."],
  [/\b(married) with\b/i, () => "married to", "“married” đi với “to”."],
  [/\bdepend(s|ed)? (in|of|to)\b/i, (m) => `depend${m[1] || ""} on`, "“depend” đi với “on”."],
  [/\b(good|bad) in (math|english|sports?|cooking|speaking|sales|my job|work)/i, (m) => `${m[1]} at ${m[2]}`, "“good”, “bad” đi với “at” khi nói về kỹ năng."],
  [/\binterested (about|on|for)\b/i, () => "interested in", "“interested” đi với “in”."],
  [/\b(look|looking) forward to (meet|see|hear|work|visit|receive|start)\b/i, (m) => `${m[1]} forward to ${m[2]}ing`, "Sau “look forward to” dùng V-ing."],
  [/\b(can|must|should|could|will|would|may|might) to (\w+)\b/i, (m) => `${m[1]} ${m[2]}`, "Sau động từ khuyết thiếu không có “to”."],
  [/\b(want|need|hope|plan|decide|decided|would like) (go|buy|learn|make|have|be|get|find|become|improve|meet|see|do)\b/i, (m) => `${m[1]} to ${m[2]}`, "Cần “to” trước động từ thứ hai."],
  [new RegExp(`\\b(yesterday|last (?:week|month|year|night))\\b,? (i|we|he|she|they) (${Object.keys(PAST).join("|")})\\b`, "i"), (m) => `${m[1]} ${m[2]} ${PAST[m[3].toLowerCase()]}`, "Có mốc thời gian quá khứ thì dùng quá khứ đơn."],
  [new RegExp(`\\b(i|we|they|he|she) (${Object.keys(PAST).filter((v) => v !== "have" && v !== "do").join("|")}) ([\\w' ]{0,40}?)(yesterday|last (?:week|month|year|night)|\\w+ (?:days?|weeks?|months?|years?) ago)\\b`, "i"), (m) => `${m[1]} ${PAST[m[2].toLowerCase()]} ${m[3]}${m[4]}`, "Có mốc thời gian quá khứ thì dùng quá khứ đơn."],
  [/\b(although|though|even though) ([^.]{3,60}?),? but\b/i, (m) => `${m[1]} ${m[2]},`, "Đã có “although” thì bỏ “but”."],
  [/\bbecause ([^.]{3,60}?),? so (i|we|he|she|they|it|you)\b/i, (m) => `because ${m[1]}, ${m[2]}`, "Đã có “because” thì bỏ “so”."],
  [/\b(many|few|several|two|three|four|five|six|ten) (year|month|day|week|hour|thing|friend|customer|problem|meeting|email|project|colleague|student|question|company)\b/i, (m, s) => (/\b(a|an|the|my|our|this|every)\s+$/i.test(s.slice(0, m.index)) ? null : `${m[1]} ${m[2] === "company" ? "companies" : m[2] + "s"}`), "Danh từ đếm được sau số nhiều cần thêm -s."],
  [/\b(informations|advices|equipments|homeworks|furnitures|knowledges|feedbacks|softwares)\b/i, (m) => m[1].slice(0, -1), "Danh từ này không đếm được, không thêm -s."],
  [/\bgo to (home|there|here|abroad|shopping)\b/i, (m) => `go ${m[1]}`, "“go home, go there, go shopping” không có “to”."],
  [/\bin the (morning|afternoon|evening) (yesterday|today|tomorrow)\b/i, (m) => (m[2].toLowerCase() === "today" ? `this ${m[1]}` : `${m[2]} ${m[1]}`), "Nói “yesterday morning”, “this morning”."],
];
/** Góp ý đoạn nói hoặc viết tự do: lỗi chắc chắn kèm câu sửa, rồi gợi ý để trả lời hay hơn. */
export function review(text, { oral, min = 25, keys = [] } = {}) {
  const t = text.replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim(), low = t.toLowerCase(), n = t ? t.split(" ").length : 0, fix = [], more = [];
  for (const [re, to, why] of RULES) { const m = re.exec(t); const good = m && to(m, t); if (good && good.toLowerCase() !== m[0].toLowerCase()) fix.push({ bad: m[0].trim(), good: good.replace(/^i\b/, "I"), why }); }
  if (!oral) { if (/(^|[^\w'])i(?=[ '])/.test(t)) fix.push({ bad: "i", good: "I", why: "Đại từ “I” luôn viết hoa." }); if (n > 6 && !/[.!?]["”)]?$/.test(t)) more.push("Kết câu cuối bằng dấu chấm."); if (/[.!?] +[a-z]/.test(t)) more.push("Viết hoa chữ đầu mỗi câu."); }
  if (n && n < min) more.push(oral ? `Bạn nói ${n} từ. Thử nói thêm lý do hoặc ví dụ, mục tiêu khoảng ${min} từ.` : `Bài có ${n} từ, nên viết khoảng ${min} từ.`);
  if (n > 8 && !/\b(because|since|as a result|so that|due to)\b/.test(low)) more.push("Thêm một lý do bằng “because…”.");
  else if (n > 14 && !/\b(for example|for instance|such as)\b/.test(low)) more.push("Thêm một ví dụ bằng “For example, …”.");
  if (n > 40 && !/\b(first|then|also|however|finally|after that|in addition)\b/.test(low)) more.push("Nối ý bằng “First, … Also, … However, …”.");
  const top = Object.entries((low.match(/\b(very|good|nice|thing|things|so|really)\b/g) || []).reduce((a, w) => ((a[w] = (a[w] || 0) + 1), a), {})).find(([, c]) => c > 2); if (top) more.push(`Bạn dùng “${top[0]}” ${top[1]} lần, thử thay bằng từ khác.`);
  const used = keys.filter((k) => low.includes(k.toLowerCase())); return { n, fix: fix.slice(0, 5), more: more.slice(0, 3), used };
}

// ---------- Micro
const SR = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
export const canHear = !!SR;
export const canRecord = !!(globalThis.MediaRecorder && globalThis.navigator?.mediaDevices?.getUserMedia);
const WHY = {
  "not-allowed": "App chưa được phép dùng micro. Bấm biểu tượng ổ khóa cạnh địa chỉ trang, bật Micro rồi thử lại.", "service-not-allowed": "Trình duyệt này chặn nhận giọng nói. Hãy mở app bằng Chrome hoặc Edge.",
  "audio-capture": "Không tìm thấy micro. Kiểm tra tai nghe, hoặc xem có ứng dụng khác đang dùng micro không.", network: "Nhận giọng nói cần có mạng. Kiểm tra kết nối rồi thử lại.",
  "no-speech": "Chưa nghe thấy tiếng bạn. Nói to hơn một chút, ngay khi thấy chữ “Nói đi”.", "language-not-supported": "Trình duyệt này chưa hỗ trợ nghe tiếng Anh. Hãy dùng Chrome hoặc Edge.",
};
let now = null;
/** Ngắt micro đang mở (đổi câu, thoát bài). */
export const hush = () => { const r = now; now = null; r?.quit(); };
/** Mở micro một lần. on.ready: micro đã mở; on.text(chữ tạm); on.done([các cách nghe]); on.fail(lời báo). Trả về hàm bấm để dừng nói. */
export function listen(on, { long } = {}) {
  hush(); const r = new SR(), phone = /Android|iPhone|iPad/i.test(navigator.userAgent); let done = false, finals = [], live = "", timer, err = "";
  r.lang = "en-US"; r.interimResults = true; r.maxAlternatives = 3; r.continuous = !phone; // máy Android lặp chữ khi nghe liên tục
  const me = { quit() { if (!done) on.off?.(); done = true; clearTimeout(timer); try { r.abort(); } catch { /* đã tắt */ } } }; now = me;
  const over = () => { try { r.stop(); } catch { /* đã tắt */ } }, wait = (ms) => { clearTimeout(timer); timer = setTimeout(over, ms); };
  const end = () => {
    if (done) return; done = true; clearTimeout(timer); if (now === me) now = null;
    const alts = finals.length ? [0, 1, 2].map((k) => finals.map((f) => f[k] ?? f[0]).join(" ")) : live ? [live] : [];
    alts.length && alts[0].trim() ? on.done([...new Set(alts)]) : on.fail((err === "not-allowed" && !isSecureContext && "Micro chỉ dùng được khi mở app bằng địa chỉ https hoặc localhost.") || (err === "service-not-allowed" && /iPhone|iPad/i.test(navigator.userAgent) && "Trên iPhone, hãy mở app bằng Safari và bật Siri cùng Đọc chính tả trong Cài đặt.") || WHY[err] || (err && err !== "aborted" ? "Micro vừa bị ngắt. Hãy thử lại." : WHY["no-speech"]));
  };
  r.onaudiostart = () => { if (done) return; on.ready?.(); wait(long ? 12e3 : 8e3); };
  r.onresult = (e) => { if (done) return; finals = []; live = ""; for (const x of e.results) { if (x.isFinal) finals.push([...x].map((a) => a.transcript.trim())); live += x[0].transcript; } live = live.trim(); on.text?.(live); wait(long ? 3500 : 1600); };
  r.onerror = (e) => { err = e.error; if (err !== "no-speech") setTimeout(end, 300); }; r.onend = end;
  timer = setTimeout(() => { err ||= "not-allowed"; try { r.abort(); } catch { /* đã tắt */ } end(); }, 3e4); // hộp xin quyền bị bỏ quên
  try { r.start(); } catch { err = "aborted!"; end(); }
  return over;
}
/** Trình duyệt không nhận giọng nói (Firefox): ghi âm để tự nghe lại, không gửi đi đâu. */
export async function record(max = 15e3) {
  const s = await navigator.mediaDevices.getUserMedia({ audio: true }), m = new MediaRecorder(s), parts = []; m.ondataavailable = (e) => parts.push(e.data);
  const out = new Promise((ok) => (m.onstop = () => { s.getTracks().forEach((t) => t.stop()); ok(URL.createObjectURL(new Blob(parts, { type: m.mimeType }))); }));
  m.start(); const t = setTimeout(() => m.state !== "inactive" && m.stop(), max); return { stop: () => { clearTimeout(t); m.state !== "inactive" && m.stop(); }, out };
}
