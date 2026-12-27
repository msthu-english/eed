import { $, $$, confetti, html, icon, play, shape, shuffle, spk, stop, warm } from "./ui.js";

export const GAMES = {
  pop: { name: "Bắn bóng từ", obj: "orb", how: "Bấm đúng quả bóng trước khi nó bay mất. Bạn có 3 mạng." },
  flip: { name: "Lật thẻ", obj: "card", how: "Lật hai thẻ để ghép từ với nghĩa. Nhớ vị trí để lật ít nhất." },
  fast: { name: "Đúng hay sai", obj: "bolt", how: "Từ và nghĩa có khớp không? Trả lời thật nhanh trong 45 giây.", pc: "Phím ← là Sai, → là Đúng." },
  spell: { name: "Xếp chữ", obj: "letters", how: "Bấm từng chữ theo thứ tự để ghép thành từ. Xong mỗi từ được cộng giờ.", pc: "Gõ thẳng từ bằng bàn phím cũng được." },
  race: { name: "Đua câu", obj: "flag", how: "Ghép câu để tiến lên. Về đích trước đối thủ là thắng.", pc: "Bấm phím số ghi trên mỗi từ để chọn nhanh." },
};
let ac; const quiet = () => { try { return localStorage.getItem("mute") === "1"; } catch { return false; } };
/** Tiếng động ngắn tự tạo, không cần tệp âm thanh. */
function sfx(kind) {
  if (quiet()) return;
  try {
    ac ||= new AudioContext(); ac.resume();
    const N = { ok: [[660, 0], [990, 0.07]], bad: [[200, 0], [150, 0.09]], tap: [[520, 0]], win: [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.3]] }[kind];
    for (const [f, d] of N) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + d; o.type = kind === "bad" ? "sawtooth" : "triangle"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(kind === "bad" ? 0.05 : 0.13, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.2); }
  } catch { /* máy không hỗ trợ thì chơi không tiếng */ }
}
const still = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
const size = (t) => (t.length > 18 ? "xs" : t.length > 9 ? "sm" : "");
/** Tranh "w-" minh họa từ trừu tượng (đồng ý, đề xuất...), nên luôn đi kèm nghĩa, không dùng một mình làm đáp án. */
const drawn = (w) => w.img?.startsWith("w-");
const face = (w) => (w.img ? html`<img src="/eed/img/${w.img}" alt="${w.vi}">` : html`<span class="${size(w.vi)}">${w.vi}</span>`);
/** Hai từ có nghĩa gần như nhau (goodbye / bye) hoặc chung tranh: không cho làm đáp án nhiễu của nhau. */
const core = (vi) => vi.toLowerCase().replace(/\(.*?\)/g, " ").split(/[/,;]/).map((t) => ` ${t.split(/[^\p{L}\d]+/u).filter((x) => x && !["xin", "bạn", "nhé", "ạ", "ơi", "cái", "sự", "một"].includes(x)).join(" ")} `).filter((t) => t.trim());
const alike = (a, b) => (a.img && a.img === b.img) || a.vi === b.vi || core(a.vi).some((x) => core(b.vi).some((y) => x.includes(y) || y.includes(x)));
const fresh = (list) => { let q = []; return () => (q.length ? q : (q = shuffle(list))).pop(); };

/** Chờ sang từ mới: đủ `wait` giây và giọng đọc cũ đã dứt được `gap` giây. Trả về 0 khi được đi tiếp. */
const rest = (g, wait, dt, gap) => (wait <= dt && g.idle >= gap ? 0 : Math.max(wait - dt, 0.001));

/* Giọng chỉ tự đọc khi phải nghe mới trả lời được (câu “Nghe và bấm đúng”, câu ghép không có nghĩa); chỗ khác có nút loa để tự bấm. */
/* Mỗi trò chơi nhận (vùng chơi, dữ liệu, g). g.hit/g.miss chấm điểm, g.end kết thúc, g.tick(fn) chạy theo thời gian thật. */
const run = {
  pop(box, { words }, g) {
    const next = fresh(words), W = () => box.clientWidth, H = () => box.clientHeight; let round = 0, lives = 3, set = [], dia = 0, target, wait = 0, prev;
    const pics = words.filter((w) => w.img && !drawn(w)).length >= 5; box.className = "arena sky";
    const hearts = () => g.info(html`${[1, 2, 3].map((i) => shape("heart", i > lives ? (i === lives + 1 ? "off vo" : "off") : ""))}<span class="sr">${lives} mạng</span>`);
    const lose = (el) => { lives--; hearts(); g.miss(target.en, el, "−1 mạng"); wait = 1.4; set.forEach((b) => b.w === target && b.el.classList.add("show")); };
    function deal() {
      if (!lives) return g.end(); if (round >= 20) return g.end(true); // hết mạng vẫn kịp thấy đáp án đúng
      do target = next(); while (target === prev && words.length > 1); prev = target;
      const hear = round % 2 === 1, n = Math.min(round < 6 ? 4 : 5, words.length), others = shuffle(words.filter((w) => w !== target && !alike(w, target))).slice(0, n - 1);
      g.ask(hear ? html`${spk(target.a, "Nghe lại")}<b>Nghe và bấm đúng</b>` : html`${target.img && html`<img src="/eed/img/${target.img}" alt="">`}<b>${target.vi}</b>`);
      if (hear) g.say(target.a);
      box.innerHTML = ""; const cols = W() < 560 ? 3 : 5, lane = W() / cols, order = shuffle([...Array(cols).keys()]), low = [...order, ...shuffle([...Array(cols).keys()])], d = Math.min(lane - 12, 150, H() * 0.42), speed = (H() + d) / Math.max(5.2, 9.5 - round * 0.24);
      dia = d; set = shuffle([target, ...others]).map((w, i) => {
        const el = document.createElement("button"), use = hear ? face(pics ? w : { ...w, img: null }) : html`<span lang="en" class="${size(w.en)}">${w.en}</span>`; el.type = "button"; el.className = "ball o" + ((i + round) % 4); el.style.width = el.style.height = d + "px"; el.innerHTML = use; el.style.padding = "8px"; const long = Math.max(...el.textContent.split(/[\s-]+/).map((x) => x.length)); $("span", el)?.style.setProperty("font-size", Math.max(10.5, Math.min(d / 7.2, 19, (d - 20) / (long * 0.61))) + "px");
        const b = { w, el, x: low[i] * lane + (lane - d) / 2, y: still() ? 20 + Math.floor(i / cols) * (d + 12) : H() + Math.floor(i / cols) * (d + 26) + (i % 2) * 34, v: still() ? 0 : speed };
        el.onclick = () => { if (wait > 0 || b.gone) return; b.gone = true; if (w === target) { el.classList.add("burst"); g.hit(10, el); wait = 0.8; } else { el.classList.add("nope"); lose(el); } };
        box.append(el); return b;
      }); round++; g.bar(round / 20); left = 10;
    }
    let left = 10; hearts(); deal();
    g.tick((dt) => {
      if (wait > 0) { wait = rest(g, wait, dt, 0.8); if (!wait) deal(); return; }
      left -= dt; for (const b of set) { b.y -= b.v * dt; b.el.style.transform = `translate(${b.x + Math.sin(b.y / 46) * 5}px,${b.y}px)`; }
      const t = set.find((b) => b.w === target); if (t.y < -dia || (!t.v && left <= 0)) lose();
    });
  },
  flip(box, { words }, g) {
    const pick = shuffle(words).reduce((p, w) => (p.length < 6 && !p.some((x) => alike(x, w)) ? [...p, w] : p), []), cards = shuffle(pick.flatMap((w) => [{ w, en: true }, { w }])); let open = [], left = pick.length, moves = 0, busy = false, seen = new Set();
    box.className = "arena cards"; g.ask(html`<b>Tìm các cặp giống nghĩa</b>`); g.info(html`<b>0 lượt</b>`);
    box.innerHTML = html`${cards.map((c, i) => html`<button type="button" class="flip" data-i="${i}" aria-label="Thẻ ${i + 1}"><span class="back">${shape("star")}</span><span class="front">${c.en ? html`<span lang="en" class="${size(c.w.en)}">${c.w.en}</span>` : html`${face(c.w)}${drawn(c.w) && html`<small class="cap">${c.w.vi}</small>`}`}</span></button>`)}`;
    $$(".flip", box).forEach((el, i) => (el.onclick = () => {
      if (busy || el.classList.contains("up")) return;
      el.classList.add("up"); el.ariaLabel = cards[i].en ? cards[i].w.en : cards[i].w.vi; sfx("tap"); open.push({ el, i }); if (open.length < 2) return;
      moves++; g.info(html`<b>${moves} lượt</b>`); const [a, b] = open, known = seen.has(a.i) && seen.has(b.i); open = [];
      if (cards[a.i].w === cards[b.i].w) { a.el.classList.add("won"); b.el.classList.add("won"); g.hit(10, b.el); g.bar((pick.length - --left) / pick.length); if (!left) { g.add(Math.max(0, 60 - (moves - pick.length) * 5)); setTimeout(() => g.end(true), 900); } }
      else { busy = true; g.cool(known); for (const x of [a, b]) { seen.add(x.i); setTimeout(() => x.el.classList.add("sai"), 380); } setTimeout(() => { for (const x of [a, b]) { x.el.classList.remove("up", "sai"); x.el.ariaLabel = `Thẻ ${x.i + 1}`; } busy = false; }, 1000); }
    }));
  },
  fast(box, { words, solo }, g) {
    const next = fresh(words); let left = solo ? 1e9 : 45, w, ok, lock = false; box.className = "arena fast";
    const deal = () => {
      w = next(); ok = Math.random() < 0.5; const v = ok ? w : (shuffle(words.filter((x) => x !== w && !alike(x, w)))[0] || w); ok = v === w; lock = false;
      box.innerHTML = html`<div class="duo"><p lang="en">${w.en}</p><div>${v.img ? html`<img src="/eed/img/${v.img}" alt="">` : ""}<b>${v.vi}</b></div><small>&nbsp;</small></div><div class="yn"><button type="button" class="btn red" data-v="0">${icon("x")} Sai <kbd>←</kbd></button><button type="button" class="btn green" data-v="1">${icon("check")} Đúng <kbd>→</kbd></button></div>`;
      $$("[data-v]", box).forEach((b) => (b.onclick = () => answer(b.dataset.v === "1")));
    };
    const answer = (v) => { if (lock) return; lock = true; const good = v === ok; const d = $(".duo", box); d.classList.add(good ? "dung" : "sai"); if (good) g.hit(10, d); else { g.miss(w.en, d, "Chưa đúng"); $("small", d).textContent = `${w.en} = ${w.vi}`; } wait = good ? 0.5 : 1.3; };
    let wait = 0; g.ask(html`<b>Từ và nghĩa có khớp không?</b>`); g.keys = (k) => (k === "ArrowLeft" ? answer(false) : k === "ArrowRight" && answer(true)); deal();
    g.tick((dt) => { left -= dt; if (!solo) { g.bar(Math.max(0, left / 45)); g.info(html`<b>${Math.max(0, Math.ceil(left))} giây</b>`); } if (left <= 0) return g.end(true); if (wait > 0) { wait = rest(g, wait, dt, 0.4); if (!wait) deal(); } });
  },
  spell(box, { words, solo }, g) {
    const good = words.filter((w) => /^[a-z]+([ -][a-z]+)*$/i.test(w.en) && w.en.length > 1 && w.en.length < 15), next = fresh(good.length ? good : words); let left = solo ? 1e9 : 60, n = 0;
    box.className = "arena spell"; let wait = 0;
    const deal = () => { if (n >= 8) return g.end(true); const w = next(); g.ask(html`${spk(w.a, "Nghe từ")}${w.img && html`<img src="/eed/img/${w.img}" alt="">`}<b>${w.vi}</b>`); chain(box, g, [...w.en], "", { letters: true, done: (clean) => { n++; if (!solo) left = Math.min(60, left + 5); if (!clean) g.note(w.en); wait = 0.9; } }); };
    deal(); g.tick((dt) => { if (!wait) left -= dt; g.bar(solo ? n / 8 : Math.max(0, left / 60)); g.info(html`<b>${n}/8 từ</b>`); if (wait > 0) { wait = rest(g, wait, dt, 0.7); if (!wait) deal(); return; } if (left <= 0) g.end(); });
  },
  race(box, { sentences, kid, solo }, g) {
    const list = shuffle(sentences).slice(0, 6), total = list.reduce((s, x) => s + x.ans.split(/\s+/).length, 0), pace = 1 / (total * (kid ? 3.6 : 3) + 8); let me = 0, foe = 0, n = 0, wait = 0;
    box.className = "arena race"; box.innerHTML = html`<div class="road"><p><i data-me><small>Bạn</small></i></p>${!solo && html`<p><i data-foe><small>Đối thủ</small></i></p>`}${shape("flag", "goalflag")}</div><div class="work"></div>`;
    const A = $("[data-me]", box), B = $("[data-foe]", box); let wide = 0; const slide = (el, k) => { const v = `translateX(${(k * wide).toFixed(1)}px)`; if (el.v !== v) el.style.transform = el.v = v; };
    const put = () => { slide(A, me * (solo ? 0.76 : 0.84)); if (!solo) slide(B, Math.min(1, foe) * 0.84); };
    const deal = () => { wide = A.parentElement.clientWidth; const s = list[n]; if (!s) return g.end(true, "Bạn về đích trước"); g.ask(html`${s.a && spk(s.a, "Nghe câu")}<b>${s.vi || "Nghe rồi ghép lại câu"}</b>`); if (!s.vi) g.say(s.a); const parts = s.ans.trim().split(/\s+/); chain($(".work", box), g, parts, " ", { step: () => { me += 1 / total; }, done: () => { n++; wait = 1.1; } }); };
    deal(); g.tick((dt) => { if (wait > 0) { wait = rest(g, wait, dt, 0.7); if (!wait) deal(); put(); return; } if (!solo) foe += dt * pace; put(); g.bar(me); g.info(html`<b>Câu ${Math.min(n + 1, list.length)}/${list.length}</b>`); if (foe >= 1) g.end(false, "Đối thủ về trước rồi"); });
  },
};
/** Bấm các mảnh theo đúng thứ tự; dùng cho Xếp chữ và Đua câu. */
function chain(box, g, parts, sep, { letters, step, done }) {
  let mix = shuffle(parts.map((p, i) => ({ p, i })).filter((x) => x.p !== " ")), at = 0, slip = 0, clean = true, over = false;
  if (mix.length > 1 && mix.every((x, i) => !i || x.i > mix[i - 1].i)) mix.push(mix.shift());
  const same = (a, b) => (letters ? a.toLowerCase() === b.toLowerCase() : a === b);
  box.innerHTML = html`<div class="built ${letters ? "ab" : ""}" lang="en" aria-live="polite">${parts.map((p) => (p === " " ? html`<i class="sp"></i>` : html`<i></i>`))}</div><div class="bits ${letters ? "ab" : ""}">${mix.map((x, k) => html`<button type="button" class="bit" lang="en" data-n="${letters || k > 8 ? "" : k + 1}">${x.p}</button>`)}</div>`;
  const slots = $$(".built i", box), bits = $$(".bit", box);
  const push = (b) => {
    if (over || b.disabled) return; while (parts[at] === " ") at++;
    if (!same(b.textContent, parts[at])) { clean = false; b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); g.cool(true, b); if (++slip === 3) bits.find((x) => !x.disabled && same(x.textContent, parts[at]))?.classList.add("goi"); return; } // sai ba lần liền thì gợi ý mảnh đúng
    slip = 0; b.classList.remove("shake", "goi"); b.disabled = true; slots[at].textContent = parts[at]; slots[at].classList.add("in"); at++; step?.(); sfx("tap");
    if (at >= parts.length) { over = true; $(".built", box).classList.add("yes"); g.hit(clean ? 10 : 5, $(".built", box)); done(clean); }
  };
  bits.forEach((b) => { b.onclick = () => push(b); b.onanimationend = () => b.classList.remove("shake"); });
  if (letters) g.keys = (k) => { if (!/^[a-z-]$/i.test(k)) return; const b = bits.find((x) => !x.disabled && same(x.textContent, k)); if (b) push(b); };
  else g.keys = (k) => { if (/^[1-9]$/.test(k) && bits[k - 1]) push(bits[k - 1]); };
}

/** Mở một trò chơi. Xong gọi onDone({score,right,total,seconds,wrong,win,text}). */
export function playGame(root, id, data, { onDone, onExit, live }) {
  const G = GAMES[id]; const memo = {}; let score = live?.score || 0, combo = 0, right = 0, total = 0, secs = 0, tick, raf, over = false; const wrong = new Set();
  root.innerHTML = html`<div class="game g-${id}"><header><button type="button" class="ico" data-exit aria-label="Thoát trò chơi">${icon("x")}</button><div class="bar"><i></i></div>${live && html`<span class="lv"><b data-left></b><small data-rank></small></span>`}<button type="button" class="ico" data-mute></button></header>
    <div class="hud"><span class="pts"><b data-pts>0</b> điểm</span><span class="cmb" data-cmb hidden></span><span class="inf"></span></div><div class="ask" aria-live="polite"></div><div class="arena"></div></div>`;
  const box = $(".arena", root), pts = $("[data-pts]", root), cmb = $("[data-cmb]", root), mute = $("[data-mute]", root);
  const paint = () => { live?.on(score, [...wrong]); pts.textContent = score; cmb.hidden = combo < 3; cmb.textContent = `x${combo} liên tiếp`; if (combo >= 3) { cmb.classList.remove("bump"); void cmb.offsetWidth; cmb.classList.add("bump"); } };
  /** Hiệu ứng tại chỗ vừa bấm: điểm bay lên và tia sáng khi đúng; viền đỏ thoáng qua và rung nhẹ khi sai. */
  const fx = (el, ok, text) => {
    const top = root.firstElementChild; if (!ok) { top.classList.remove("lech"); void top.offsetWidth; top.classList.add("lech"); setTimeout(() => top.classList.remove("lech"), 420); }
    if (!el) return; const r = el.getBoundingClientRect(), f = document.createElement("div"); f.className = "fx " + (ok ? "ok" : "ko"); f.setAttribute("aria-hidden", "true"); f.style.left = r.left + r.width / 2 + "px"; f.style.top = Math.max(70, r.top + Math.min(r.height / 2, 60)) + "px";
    f.innerHTML = html`${text && html`<b>${text}</b>`}${ok && [0, 1, 2, 3, 4, 5, 6, 7].map((i) => html`<i style="--a:${i * 45 + 20}deg;--r:${i % 2 ? 46 : 64}px"></i>`)}`; top.append(f); setTimeout(() => f.remove(), 900);
  };
  const g = {
    idle: 9, say(id) { g.idle = 0; play(id); },
    hit(base = 10, el) { right++; total++; combo++; const n = base + Math.min(combo - 1, 5) * 2; score += n; fx(el, true, `+${n}`); pts.classList.remove("bump"); void pts.offsetWidth; pts.classList.add("bump"); sfx("ok"); if (combo % 5 === 0) confetti(14, 50, 45); paint(); },
    miss(w, el, text) { total++; combo = 0; if (w) wrong.add(w); sfx("bad"); fx(el, false, text); paint(); }, cool(bad, el) { if (bad) { fx(el, false, score > 0 ? "−1" : ""); combo = 0; score = Math.max(0, score - 1); sfx("bad"); paint(); } },
    note(w) { wrong.add(w); }, add(n) { score += n; paint(); },
    ask(h) { $(".ask", root).innerHTML = h; }, info(h) { h = String(h); if (memo.i !== h) $(".inf", root).innerHTML = memo.i = h; }, bar(p) { const v = ((1 - Math.max(0, Math.min(1, p))) * -100).toFixed(1); if (memo.b !== v) $(".bar i", root).style.transform = `translateX(${memo.b = v}%)`; }, tick(fn) { tick = fn; },
    end(win = false, text = "") { if (over || pause) return; if (live && performance.now() < live.end) { pause = true; tick = null; g.keys = null; g.ask(html`<b>${win ? "Giỏi lắm, chơi tiếp nào" : "Hết lượt, chờ chút rồi chơi lại"}</b>`); if (win) sfx("win"); setTimeout(() => { if (over) return; pause = false; deal(); }, win ? 900 : 2500); return; } off(); if (win) sfx("win"); setTimeout(() => onDone({ score, right, total, seconds: Math.round(secs), wrong: [...wrong], win, text }), 350); },
  };
  let last = 0, pause = false; const deal = () => { box.onclick = null; box.style.cssText = ""; run[id](box, { ...data, solo: !!live }, g); };
  const loop = (t) => { if (over) return; if (live) { const l = live.end - performance.now(); const sec = Math.max(0, Math.ceil(l / 1000)) + "s"; if (memo.l !== sec) $("[data-left]", root).textContent = memo.l = sec; if (id === "fast") g.bar(l / live.total); if (l <= 0) { pause = false; return g.end(true); } } const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t; secs += dt; g.idle = document.documentElement.classList.contains("sound") ? 0 : g.idle + dt; tick?.(dt); if (!over) raf = requestAnimationFrame(loop); };
  const keys = (e) => { if (!e.ctrlKey && !e.metaKey && !e.altKey) g.keys?.(e.key); };
  const off = () => { over = true; cancelAnimationFrame(raf); stop(); document.removeEventListener("keydown", keys); };
  const vol = () => { mute.innerHTML = icon(quiet() ? "mute" : "sound"); mute.ariaLabel = quiet() ? "Bật tiếng động" : "Tắt tiếng động"; };
  mute.onclick = () => { try { localStorage.setItem("mute", quiet() ? "0" : "1"); } catch { /* chế độ ẩn danh */ } vol(); }; vol(); if (live) paint();
  $("[data-exit]", root).onclick = () => { off(); onExit(); }; warm((data.words || []).slice(0, 14).map((w) => w.a), (data.words || []).map((w) => w.img));
  box.className = "arena intro"; box.innerHTML = html`${shape(G.obj)}<h1>${G.name}</h1><p>${G.how}</p>${G.pc && html`<p class="keys">${G.pc}</p>`}<p class="mut">Unit ${data.no}: ${data.title}</p><button type="button" class="btn big" data-go>Bắt đầu</button>`;
  $("[data-go]", box).onclick = () => { root.firstElementChild.classList.add("on"); deal(); document.addEventListener("keydown", keys); raf = requestAnimationFrame(loop); }; live ? $("[data-go]", box).click() : $("[data-go]", box).focus({ preventScroll: true });
  return () => { if (!over) off(); };
}
