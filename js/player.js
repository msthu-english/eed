import { $, $$, api, html, icon, play, shuffle, spk, stop, toast, warm } from "./ui.js";
import { advise, canHear, canRecord, compare, hush, listen, norm, praise, record, review } from "./noi.js";

const mark = (s) => { const [a, b, c] = s.split(/[[\]]/); return b === undefined ? s : html`${a}<u>${b}</u>${c}`; };
const pic = (s) => (s.img ? html`<img src="/eed/img/${s.img}" alt="">` : s.glyph?.color ? html`<span class="swatch" style="background:${s.glyph.color}"></span>` : s.glyph?.text ? html`<span class="digit">${s.glyph.text}</span>` : "");
const opt = (o) => (typeof o === "string" ? mark(o) : html`<img src="/eed/img/${o.img}" alt="${o.alt}">`);
const tfs = (q) => ["Đúng", "Sai"].map((o) => ({ o, ok: o === q.o[0] }));
const plain = (o) => (typeof o === "string" ? o.replace(/[[\]]/g, "") : o.alt);

const SR = canHear;
const wave = html`<span class="wave" aria-hidden="true">${[9, 18, 30, 16, 36, 22, 40, 26, 14, 32, 20, 10].map((h, i) => html`<i style="height:${h}px;animation-delay:-${i * 0.13}s"></i>`)}</span>`;
/** Tô đậm từ đang học trong câu ví dụ, kể cả khi từ có đuôi -s, -ed, -ing. */
const lit = (x, en) => { const k = en.toLowerCase().replace(/[^a-z' -]/g, "").trim(), at = k ? x.toLowerCase().search(new RegExp(`\\b${k}`)) : -1; if (at < 0) return x; const end = at + k.length + /^[a-z]*/i.exec(x.slice(at + k.length))[0].length; return html`${x.slice(0, at)}<mark>${x.slice(at, end)}</mark>${x.slice(end)}`; };
/** Khung đề bài: tranh, lời thoại hoặc nút nghe nằm trên nền màu của lộ trình. */
const stage = (img, bubble, only) => html`<div class="stage ${only ? "ear" : ""}">${img && html`<div class="pic">${img}</div>`}${bubble}${only && wave}</div>`;
const two = (os) => (os.length % 2 === 0 && os.every((x) => plain(x.o).length < 30) ? "two" : "");

/* Mỗi dạng bài vẽ vào `box`, trả về hàm chấm; dạng không chấm điểm trả về undefined.
   Kết quả chấm: {right, total, answer, note, wrong, soft} */
const kinds = {
  word(s, box, ui) {
    const all = ui.words, me = all.indexOf(s), p = pic(s);
    box.innerHTML = html`<div class="wordcard"><div class="face ${p ? "" : "txt"}">${p || html`<div class="en" lang="en">${s.en}</div>`}${wave}</div>
      <div class="info">${p && html`<div class="en" lang="en">${s.en}</div>`}<div class="vi">${s.vi}</div><div class="ipa">${s.ipa}${s.pos && html` · <i>${s.pos}</i>`}</div>
        <div class="says"><button type="button" class="btn" data-a="${s.a}">${icon("sound")} Nghe</button><button type="button" class="btn ghost" data-a="${s.a}" data-rate="0.65">Nghe chậm</button>${SR && html`<button type="button" class="btn ghost mic">${icon("mic")} Nói thử</button>`}</div><div class="heard" aria-live="polite" hidden></div>
        ${s.ex && html`<div class="ex">${spk(s.exA, "Nghe câu ví dụ")}<p lang="en">${lit(s.ex, s.en)}</p>${s.exVi && html`<p class="mut">${s.exVi}</p>`}</div>`}</div></div>
      ${all.length > 1 && me >= 0 && html`<div class="strip"><b>Từ ${me + 1}/${all.length}</b>${all.map((w, i) => (i <= me ? html`<button type="button" class="${i === me ? "now" : ""}" data-a="${w.a}" lang="en">${w.en}</button>` : html`<i></i>`))}</div>`}`;
    play(s.a); if (SR) { const out = $(".heard", box), b = $(".mic", box); mic(b, out, s.en); }
  },
  tip(s, box) {
    box.innerHTML = html`<div class="tip"><h2>${s.title}</h2><div class="pre">${s.body}</div>${(s.ex || []).map(([en, vi, a]) => html`<div class="ex">${spk(a)}<p lang="en">${en}</p>${vi && html`<p class="mut">${vi}</p>`}</div>`)}</div>`;
  },
  mc(s, box, ui) {
    const os = s.tf ? tfs(s) : shuffle(s.o.map((o, i) => ({ o, ok: !i }))), pics = typeof s.o[0] !== "string";
    box.innerHTML = html`<h2 class="q">${s.q}</h2>
      ${(s.img || s.ask || s.a) && stage(s.img && pic(s), (s.ask || s.a) && html`<div class="bubble ${s.hideAsk || !s.ask ? "only" : ""}">${s.a && spk(s.a, "Nghe lại")}<span class="pre" ${s.hideAsk || !s.ask ? "hidden" : ""}>${s.ask}</span></div>`, s.a && (s.hideAsk || !s.ask))}
      <div class="opts ${pics ? "pics" : two(os)}" role="radiogroup" aria-label="Các đáp án">${os.map((x, i) => html`<button type="button" class="opt" role="radio" aria-checked="false" data-i="${i}"><kbd>${i + 1}</kbd><span>${opt(x.o)}</span></button>`)}</div>`;
    if (s.a) play(s.a);
    let sel = -1; const bs = $$(".opt", box);
    bs.forEach((b, i) => (b.onclick = () => { sel = i; bs.forEach((x, j) => x.setAttribute("aria-checked", i === j)); ui.ready(true); if (ui.quick) ui.submit(); }));
    return () => {
      const ok = os[sel].ok;
      bs.forEach((b, i) => { b.disabled = true; if (os[i].ok) b.classList.add("good"); else if (i === sel) b.classList.add("bad"); });
      if (s.ask) $(".bubble span", box)?.removeAttribute("hidden");
      if (s.a2) play(s.a2);
      return { right: +ok, total: 1, answer: ok || plain(s.o[0]) === "tranh" ? "" : plain(s.o[0]), note: s.e || s.done, wrong: s.done?.split(" = ")[0] };
    };
  },
  qr(s, box, ui) {
    const os = shuffle(s.o.map((o, i) => ({ t: o[0], a: o[1], ok: !i }))), L = ["A", "B", "C"];
    const seq = [s.a, ...os.flatMap((x, i) => [ui.letters[L[i]], x.a])].join(",");
    box.innerHTML = html`<h2 class="q">Nghe câu hỏi rồi chọn câu đáp phù hợp</h2>${stage("", html`<div class="bubble only">${spk(seq, "Nghe lại cả câu")}<span hidden>${s.ask}</span></div>`, true)}
      <div class="opts" role="radiogroup" aria-label="Các đáp án">${os.map((x, i) => html`<button type="button" class="opt" role="radio" aria-checked="false"><kbd>${L[i]}</kbd><span class="blur">Câu ${L[i]}</span></button>`)}</div>`;
    // nghỉ sau câu hỏi và giữa các đáp án, chữ cái thì liền với câu của nó
    const gap = [900, ...os.flatMap(() => [300, 750])]; $(".spk", box).dataset.gap = gap; play(seq.split(","), { gap });
    let sel = -1; const bs = $$(".opt", box);
    bs.forEach((b, i) => (b.onclick = () => { sel = i; bs.forEach((x, j) => x.setAttribute("aria-checked", i === j)); ui.ready(true); }));
    return () => {
      stop(); $(".bubble span", box).hidden = false;
      bs.forEach((b, i) => { b.disabled = true; const t = $("span", b); t.className = ""; t.textContent = os[i].t; if (os[i].ok) b.classList.add("good"); else if (i === sel) b.classList.add("bad"); });
      return { right: +os[sel].ok, total: 1, answer: os[sel].ok ? "" : s.o[0][0], note: s.e };
    };
  },
  match(s, box, ui) {
    const R = shuffle(s.pairs.map((_, i) => i)); let a = null, left = s.pairs.length, miss = 0;
    box.innerHTML = html`<h2 class="q">${s.q}</h2><div class="match"><div>${shuffle(s.pairs.map((_, i) => i)).map((i) => html`<button type="button" class="opt" data-l="${i}">${s.pairs[i][0]}</button>`)}</div><div>${R.map((i) => html`<button type="button" class="opt" data-r="${i}">${s.pairs[i][1]}</button>`)}</div></div>`;
    box.onclick = (e) => {
      const b = e.target.closest(".opt"); if (!b || b.disabled) return;
      const side = b.dataset.l !== undefined ? "l" : "r";
      if (side === "l") play(s.pairs[b.dataset.l][2]);
      if (!a || a.side === side) { a?.b.classList.remove("on"); b.classList.add("on"); a = { b, side }; return; }
      const [x, y] = [a.b, b], ok = (x.dataset.l ?? x.dataset.r) === (y.dataset.l ?? y.dataset.r); x.classList.remove("on"); a = null;
      if (ok) { for (const z of [x, y]) { z.disabled = true; z.classList.add("good"); } if (!--left) { ui.ready(true); ui.submit(); } }
      else { miss++; for (const z of [x, y]) { z.classList.add("shake"); setTimeout(() => z.classList.remove("shake"), 400); } }
    };
    return () => ({ right: +(miss <= 1), total: 1, note: miss ? `Bạn ghép nhầm ${miss} lần.` : "Ghép đúng hết ngay lần đầu.", noAgain: true });
  },
  order(s, box, ui) { return tiles(s, box, ui, s.ans.split(/\s+/), " "); },
  spell(s, box, ui) { return tiles(s, box, ui, [...s.ans], ""); },
  lines(s, box, ui) {
    const src = shuffle(s.lines.map((x, i) => ({ x, i }))), pick = [];
    box.innerHTML = html`<h2 class="q">${s.q}</h2><p class="mut">Bấm lần lượt từ dòng đầu tiên. Bấm lại để bỏ chọn.</p><div class="opts">${src.map((l, i) => html`<button type="button" class="opt" data-i="${i}"><kbd></kbd><span>${l.x}</span></button>`)}</div>`;
    const bs = $$(".opt", box), draw = () => { bs.forEach((b, i) => { const n = pick.indexOf(i); $("kbd", b).textContent = n < 0 ? "" : n + 1; b.classList.toggle("on", n >= 0); }); ui.ready(pick.length === src.length); };
    bs.forEach((b, i) => (b.onclick = () => { const n = pick.indexOf(i); n < 0 ? pick.push(i) : pick.splice(n, 1); draw(); }));
    return () => { const ok = pick.every((p, n) => src[p].x === s.lines[n]); bs.forEach((b) => (b.disabled = true)); return { right: +ok, total: 1, answer: ok ? "" : s.lines.map((l, i) => `${i + 1}. ${l}`).join("\n") }; };
  },
  type(s, box, ui) {
    box.innerHTML = html`<h2 class="q">${s.q}</h2>${stage(s.img && pic(s), html`<div class="bubble">${s.a && spk(s.a, "Nghe lại")}<span>${s.ask}${s.hint && html` <b class="hint">${s.hint}</b>`}</span></div>`)}
      <textarea class="field" rows="${s.long ? 3 : 1}" lang="en" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Câu trả lời của bạn" placeholder="Viết bằng tiếng Anh">${s.start ? s.start + " " : ""}</textarea>`;
    if (s.a) play(s.a);
    const f = $(".field", box); f.oninput = () => ui.ready(f.value.trim().length > (s.start || "").length); f.focus({ preventScroll: true }); f.setSelectionRange(f.value.length, f.value.length);
    f.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); ui.submit(); } };
    return () => { const ok = norm(f.value) === norm(s.ans); f.disabled = true; f.classList.add(ok ? "good" : "bad"); return { right: +ok, total: 1, answer: ok ? "" : s.ans, note: s.e || s.vi, soft: s.long && !ok, wrong: s.a ? s.ans : undefined }; };
  },
  listen(s, box, ui) {
    box.innerHTML = html`<h2 class="q">${s.intro}</h2><div class="deck"><button type="button" class="btn" data-go>${icon("play")} Nghe</button><button type="button" class="btn ghost" data-slow aria-pressed="false">Chậm lại</button><span class="mut" data-pos></span>${wave}</div><div data-text></div>${qsHtml(s)}`;
    let slow = false, on = false; const go = $("[data-go]", box), pos = $("[data-pos]", box);
    const idle = () => { on = false; go.innerHTML = html`${icon("play")} Nghe lại`; pos.textContent = ""; };
    go.onclick = async () => { if (on) { stop(); return idle(); } on = true; go.textContent = "Dừng"; await play(s.turns.map((t) => t.a), { rate: slow ? 0.8 : 1, gap: 450, on: (i) => (pos.textContent = i < 0 ? "" : `${i + 1}/${s.turns.length}`) }); if (on && go.isConnected) idle(); };
    $("[data-slow]", box).onclick = (e) => { slow = !slow; e.currentTarget.setAttribute("aria-pressed", slow); };
    const grade = bindQs(s, box, ui);
    return () => { if (on) { stop(); idle(); } $("[data-text]", box).innerHTML = html`<div class="script">${s.turns.map((t) => html`<div>${spk(t.a)}<p lang="en">${t.s && html`<b>${t.s}:</b> `}${t.x}</p>${t.vi && html`<p class="mut">${t.vi}</p>`}</div>`)}</div>`; return grade(); };
  },
  read(s, box, ui) {
    const parts = s.text.split(/(\(\d+\)\s*_+)/).map((p) => { const m = /^\((\d+)\)/.exec(p); return m ? html`<b class="gap" data-gap="${m[1] - 1}">(${m[1]}) ____</b>` : p; });
    box.innerHTML = html`<h2 class="q">${s.cloze ? "Đọc và điền vào chỗ trống" : "Đọc và trả lời câu hỏi"}</h2><article class="passage" lang="en"><h3>${s.title}</h3><div class="pre">${parts}</div></article>${qsHtml(s)}`;
    return bindQs(s, box, ui, (n, text) => { const g = $(`[data-gap="${n}"]`, box); if (g) g.textContent = text; });
  },
  speak(s, box) {
    box.innerHTML = html`<h2 class="q">${s.q}</h2>${stage("", html`<div class="bubble">${spk(s.a, "Nghe mẫu")}<span lang="en">${s.ans}</span></div>${s.vi && html`<p class="mut">${s.vi}</p>`}`)}
      ${SR ? html`<button type="button" class="btn mic">${icon("mic")} Bấm rồi nói</button><div class="heard" aria-live="polite"></div>` : html`${canRecord && html`<button type="button" class="btn mic" data-rec>${icon("mic")} Ghi âm rồi nghe lại</button><div class="heard"></div>`}<p class="mut">Nghe mẫu rồi nói theo 2 đến 3 lần. Trình duyệt này chưa chấm được phát âm, hãy dùng Chrome hoặc Edge để app chấm.</p>`}`;
    play(s.a); if (SR) return void mic($(".mic", box), $(".heard", box), s.ans);
    const b = $("[data-rec]", box); let on = null; if (b) b.onclick = async () => {
      if (on) return on.stop(); stop(); const out = $(".heard", box); try { on = await record(); b.classList.add("live"); b.innerHTML = html`${icon("mic")} Dừng`; const url = await on.out; out.innerHTML = html`<audio controls src="${url}"></audio>`; $("audio", out).play().catch(() => {}); } catch { out.innerHTML = html`<p class="err">Chưa mở được micro. Hãy cho phép micro trong cài đặt trình duyệt.</p>`; } on = null; b.classList.remove("live"); b.innerHTML = html`${icon("mic")} Ghi âm lại`;
    };
  },
  write(s, box) {
    box.innerHTML = html`<h2 class="q">${s.q}</h2><p>${s.oral ? "Trả lời to từng câu, mỗi câu 2 đến 3 ý:" : "Gợi ý:"}</p><ul class="hints">${s.hints.map((h, i) => html`<li lang="en">${h}${s.oral && SR && html` <button type="button" class="btn ghost nho mic" data-q="${i}">${icon("mic")} Trả lời</button><div class="heard" aria-live="polite" hidden></div>`}</li>`)}</ul>
      ${!s.oral && html`<textarea class="field" rows="6" lang="en" spellcheck="false" aria-label="Bài viết của bạn" placeholder="Viết bài của bạn"></textarea><p class="mut" data-n>0 từ</p><div class="go2 trai"><button type="button" class="btn" data-gy disabled>Góp ý bài viết</button><button type="button" class="btn ghost" data-m>Xem bài mẫu</button></div><div class="heard" aria-live="polite" hidden></div><div class="passage pre" lang="en" hidden>${s.model}</div>`}`;
    if (s.oral) return void $$("[data-q]", box).forEach((b) => { const out = b.nextElementSibling; talk(b, out, (alts) => (out.innerHTML = notes(alts[0], { oral: true, min: 25, keys: s.keys })), { long: true }); });
    const gy = $("[data-gy]", box), min = +(/(\d+) đến \d+ từ/.exec(s.q)?.[1] || 40); gy.onclick = () => { const out = $(".heard", box); out.hidden = false; out.innerHTML = notes($(".field", box).value, { min, keys: s.keys }); out.scrollIntoView({ block: "nearest", behavior: "smooth" }); };
    $(".field", box).oninput = (e) => { gy.disabled = e.target.value.trim().length < 12; $("[data-n]", box).textContent = `${e.target.value.trim().split(/\s+/).filter(Boolean).length} từ`; };
    $("[data-m]", box).onclick = (e) => { $(".passage", box).hidden = false; e.target.remove(); };
  },
};
const RETRY = "Chưa nghe rõ. Hãy thử lại.";
/** Nút micro dùng chung: bấm để nói, bấm lần nữa để dừng. use(các cách nghe được). */
function talk(b, out, use, more) {
  const idle = b.innerHTML; let halt = null; const rest = () => { halt = null; b.classList.remove("live"); b.innerHTML = idle; };
  b.onclick = () => {
    if (halt) return halt(); stop(); out.hidden = false; out.innerHTML = html`<p class="mut">Đang mở micro. Nếu trình duyệt hỏi, hãy bấm Cho phép.</p>`; b.classList.add("live"); b.innerHTML = html`${icon("mic")} Đang mở…`;
    halt = listen({
      ready() { b.innerHTML = html`${icon("mic")} Xong, chấm luôn`; out.innerHTML = html`<p class="nghe"><b>Nói đi, app đang nghe</b><i></i><i></i><i></i></p>`; },
      text(t) { out.innerHTML = html`<p class="tam" lang="en">${t}</p>`; }, done(alts) { rest(); use(alts); }, fail(m) { rest(); out.innerHTML = html`<p class="err">${m || RETRY}</p>`; }, off() { rest(); out.innerHTML = ""; },
    }, more) || null; if (!b.classList.contains("live")) halt = null;
  };
}
/** Chấm câu nói theo câu mẫu: tô từng từ, điểm phần trăm, mẹo sửa âm. Bấm vào từ để nghe riêng từ đó. */
function mic(b, out, ans) {
  let last = null;
  talk(b, out, (alts) => {
    const r = compare(ans, alts), tips = advise(r), bad = r.list.filter((x) => !x.ok && !x.free), up = last === null ? "" : r.pct > last ? `Tăng từ ${last}% lên ${r.pct}%. ` : ""; last = r.pct;
    out.innerHTML = html`<div class="cham"><p class="diem"><b class="${r.pct >= 80 ? "ok" : r.pct >= 50 ? "vua" : "kem"}">${r.pct}%</b><span>${up}${praise(r.pct)}</span></p><p class="cau" lang="en">${r.list.map((x) => html`<button type="button" class="${x.ok ? "ok" : x.free ? "ten" : "sai"}" data-a="noi:${encodeURIComponent(x.w.replace(/[^\w'’-]/g, ""))}" data-rate="0.8" aria-label="${x.w}, ${x.ok ? "rõ" : x.free ? "tên riêng, không tính điểm" : "chưa rõ"}, bấm để nghe">${x.w}</button> `)}</p>${bad.length > 0 && html`<p class="mut">${bad.some((x) => x.heard) ? html`App nghe thành: ${bad.filter((x) => x.heard).slice(0, 3).map((x, i) => html`${i ? ", " : ""}“${x.key}” → “${x.heard}”`)}. ` : ""}Bấm vào từ để nghe lại.</p>`}${tips.length > 0 && html`<ul class="meo">${tips.map((t) => html`<li>${t}</li>`)}</ul>`}</div>`;
  });
}
/** Khung góp ý cho phần nói hoặc viết tự do. */
const notes = (text, o) => {
  const r = review(text, o), left = (o.keys || []).filter((k) => !r.used.includes(k)).slice(0, 3);
  return html`<div class="cham gy">${o.oral && html`<p class="mut">App nghe được:</p><p class="tam" lang="en">${text}</p>`}<p><b>${r.fix.length ? `${r.fix.length} chỗ nên sửa` : r.n < 4 ? "Nói hoặc viết thêm để app góp ý" : "Chưa thấy lỗi thường gặp nào"}</b></p>${r.fix.length > 0 && html`<ul class="sua2">${r.fix.map((f) => html`<li><s lang="en">${f.bad}</s> <b lang="en">${f.good}</b><small>${f.why}</small></li>`)}</ul>`}${r.used.length > 0 && html`<p>Bạn đã dùng được từ của Unit: <b lang="en">${r.used.join(", ")}</b>.</p>`}${(r.more.length > 0 || left.length > 0) && html`<p class="mut">Để hay hơn</p><ul class="meo">${r.more.map((t) => html`<li>${t}</li>`)}${left.length > 0 && !r.used.length && html`<li>Thử dùng từ của Unit: <b lang="en">${left.join(", ")}</b>.</li>`}</ul>`}<p class="mut nho">App chỉ bắt các lỗi hay gặp, không thay được giáo viên.</p></div>`;
};
function tiles(s, box, ui, parts, sep) {
  const src = shuffle(parts), pick = [];
  if (src.length > 1 && src.join(sep) === s.ans) src.push(src.shift());
  box.innerHTML = html`<h2 class="q">${s.q}</h2>${stage(s.img && pic(s), html`<div class="bubble">${s.a && !s.re && spk(s.a, "Nghe câu")}<span>${s.vi || s.ask || "Nghe rồi xếp lại"}</span></div>`)}<div class="slots" aria-label="Câu trả lời của bạn"></div><div class="tiles"></div>`;
  const draw = () => {
    $(".slots", box).innerHTML = html`${pick.map((i, n) => html`<button type="button" class="tile" data-off="${n}">${src[i] === " " ? "␣" : src[i]}</button>`)}`;
    $(".tiles", box).innerHTML = html`${src.map((x, i) => html`<button type="button" class="tile" data-on="${i}" ${pick.includes(i) ? "disabled" : ""}>${x === " " ? "␣" : x}</button>`)}`;
    ui.ready(pick.length === src.length);
  };
  let locked = false; draw(); if (!s.re) play(s.a);
  box.onclick = (e) => { const b = e.target.closest(".tile"); if (!b || locked) return; b.dataset.on ? pick.push(+b.dataset.on) : pick.splice(+b.dataset.off, 1); draw(); };
  return () => { locked = true; const ok = pick.map((i) => src[i]).join(sep) === s.ans; $(".slots", box).classList.add(ok ? "good" : "bad"); play(s.a); return { right: +ok, total: 1, answer: ok ? "" : s.ans, note: s.t === "spell" ? s.ask : s.vi || s.e, wrong: s.t === "spell" ? s.ans : undefined }; };
}
const qsHtml = (s) => html`<ol class="qs">${s.qs.map((q, n) => { q.os ||= q.tf ? tfs(q) : shuffle(q.o.map((o, i) => ({ o, ok: !i }))); return html`<li data-q="${n}">${q.q && html`<p lang="en">${q.q}</p>`}<div class="chips" role="radiogroup" aria-label="Câu ${n + 1}">${q.os.map((x) => html`<button type="button" class="chip" role="radio" aria-checked="false">${x.o}</button>`)}</div></li>`; })}</ol>`;
function bindQs(s, box, ui, onPick) {
  const sel = s.qs.map(() => -1), li = $$("[data-q]", box);
  li.forEach((el, n) => { const bs = $$(".chip", el); bs.forEach((b, i) => (b.onclick = () => { sel[n] = i; bs.forEach((x, j) => x.setAttribute("aria-checked", i === j)); onPick?.(n, s.qs[n].os[i].o); ui.ready(sel.every((x) => x >= 0)); })); });
  return () => {
    let right = 0;
    li.forEach((el, n) => { const os = s.qs[n].os, ok = os[sel[n]]?.ok; right += +!!ok; $$(".chip", el).forEach((b, i) => { b.disabled = true; if (os[i].ok) b.classList.add("good"); else if (i === sel[n]) b.classList.add("bad"); }); });
    return { right, total: s.qs.length, noAgain: true };
  };
}

/** Gợi ý phím tắt, chỉ hiện trên máy tính. */
const tips = (s) => { const k = [["Enter", s.t === "word" || s.t === "tip" ? "tiếp tục" : "kiểm tra"]]; if (s.t === "mc") k.unshift(["1", "…", String(s.o.length), "chọn"]); if (s.t === "qr") k.unshift(["1", "2", "3", "chọn"]); if (s.a && s.t !== "type") k.push(["N", "nghe lại"]); return html`${k.map((x) => html`<span>${x.slice(0, -1).map((c) => (c === "…" ? " đến " : html`<kbd>${c}</kbd>`))} ${x.at(-1)}</span>`)}`; };

/** Chạy một chuỗi bài tập. Xong gọi onDone({right,total,seconds,wrong,log}). */
export function start(root, { title, steps, letters = {}, minutes, quick, onDone, onExit, resume, onSave, exam, halt }) {
  const queue = (resume?.q || steps.map((_, i) => [i, 0])).map(([i, again]) => ({ s: steps[i], again: !!again })), t0 = Date.now() - (resume?.ms || 0), wrong = new Set(resume?.wrong), log = [];
  let combo = 0, at = resume?.at || 0, right = resume?.right || 0, total = resume?.total || 0, grade, checked = false, clock, over = false;
  root.innerHTML = html`<div class="player ${quick ? "kid" : ""}"><header><button type="button" class="ico" data-exit aria-label="Thoát bài học">${icon("x")}</button><div class="bar" role="progressbar" aria-label="Tiến độ bài học" aria-valuemin="0" aria-valuemax="100"><i></i></div><span class="count"></span>${minutes && html`<span class="clock"></span>`}</header>
    <main tabindex="-1" aria-label="${title}"><div class="step"></div></main><footer><p class="keys"></p><div class="fb" role="status"></div>${exam && html`<button type="button" class="btn big ghost" data-skip>Chưa biết</button>`}<button type="button" class="btn big" data-next></button></footer></div>`;
  const main = $("main", root), next = $("[data-next]", root), fb = $(".fb", root), foot = $("footer", root), bar = $(".bar", root);
  const ui = { letters, quick, words: steps.filter((s) => s.t === "word"), ready: (v) => { if (!checked && grade) next.disabled = !v; }, submit: () => { if (!next.disabled) press(); } };
  const skip = $("[data-skip]", root), keep = onSave && !minutes; // giữ chỗ bài dở; đề có tính giờ thì không
  function show() {
    if (keep && at > 0) onSave({ q: queue.map((x) => [steps.indexOf(x.s), +x.again]), at, right, total, wrong: [...wrong], ms: Date.now() - t0 });
    stop(); hush(); checked = false; fb.innerHTML = ""; foot.className = ""; main.scrollTop = 0;
    const pc = Math.round((at / queue.length) * 100); $("i", bar).style.width = pc + "%"; bar.setAttribute("aria-valuenow", pc); $(".count", root).textContent = `${at + 1}/${queue.length}`;
    const old = $(".step", main), box = document.createElement("div"); box.className = "step"; old.replaceWith(box);
    const { s, again } = queue[at]; grade = undefined; $(".keys", root).innerHTML = tips(s); grade = kinds[s.t](s, box, ui);
    for (const q of queue.slice(at + 1, at + 3)) warm([q.s.a, q.s.exA, ...(q.s.turns || []).map((t) => t.a)], [q.s.img, ...(q.s.o || []).map((o) => o?.img)]);
    if (again) box.insertAdjacentHTML("afterbegin", '<p class="again">Làm lại câu lúc nãy</p>');
    if (skip) skip.hidden = !grade; next.disabled = !!grade; next.textContent = grade ? "Kiểm tra" : "Tiếp tục";
  }
  function press() {
    if (over) return;
    if (!grade || checked) return ++at < queue.length && !halt?.(log) ? show() : finish();
    const item = queue[at], r = grade(); checked = true; if (skip) skip.hidden = true; next.disabled = false; next.textContent = "Tiếp tục";
    const ok = r.right === r.total;
    if (!item.again) { right += r.right; total += r.total; log.push({ s: item.s, ok }); if (!ok) { if (r.wrong) wrong.add(r.wrong); if (!r.noAgain && !minutes && !exam) queue.push({ s: item.s, again: true }); } }
    foot.className = ok ? "good" : "bad";
    combo = ok ? combo + 1 : 0;
    fb.innerHTML = html`<b>${ok ? (combo >= 3 ? `Đúng ${combo} câu liền` : "Chính xác") : r.total > 1 ? `Đúng ${r.right}/${r.total} câu` : "Chưa đúng"}</b>${r.answer && html`<p class="pre">Đáp án: <strong lang="en">${r.answer}</strong></p>`}${r.note && html`<p>${r.note}</p>`}${r.soft && html`<button type="button" class="link" data-soft>Câu của tôi cũng đúng</button>`}`;
    const soft = $("[data-soft]", fb);
    if (soft) soft.onclick = () => { if (!item.again) { right++; log.at(-1).ok = true; const k = queue.findLastIndex((x) => x.again && x.s === item.s); if (k > at) queue.splice(k, 1); } foot.className = "good"; soft.replaceWith("Đã tính là đúng."); };
    next.focus({ preventScroll: true });
  }
  function finish() {
    if (over) return; over = true; end(); if (keep) onSave(null);
    if (minutes) for (const { s } of queue.slice(at + +checked)) if (!["word", "tip", "speak", "write"].includes(s.t)) total += s.qs?.length || 1;
    onDone({ right, total, seconds: Math.round((Date.now() - t0) / 1000), wrong: [...wrong], log });
  }
  const keys = (e) => {
    if (e.target.matches("textarea,input")) return;
    if (e.key === "Enter" && !e.target.matches("button")) { e.preventDefault(); ui.submit(); }
    else if (e.key.toLowerCase() === "n" && !e.ctrlKey && !e.metaKey) $("[data-a]", main)?.click();
    else if (/^[1-4]$/.test(e.key) && !checked) $$(".opts[role=radiogroup] .opt", main)[e.key - 1]?.click();
  };
  const end = () => { stop(); hush(); clearInterval(clock); document.removeEventListener("keydown", keys); };
  if (skip) skip.onclick = () => { if (over || checked) return; total++; log.push({ s: queue[at].s, ok: false }); combo = 0; checked = true; press(); };
  main.addEventListener("click", (e) => { if (e.target.closest("[data-a]")) hush(); }, true); // nghe mẫu thì ngắt micro, khỏi thu nhầm tiếng loa
  next.onclick = press; document.addEventListener("keydown", keys);
  $("[data-exit]", root).onclick = () => { if (at > 0 && !keep && !confirm("Thoát bài? Kết quả lần này sẽ không được lưu.")) return; if (at > 0 && keep) toast("Đã giữ chỗ. Lần sau bạn học tiếp từ đây."); end(); onExit(); };
  if (minutes) { const stopAt = t0 + minutes * 6e4, tick = () => { const l = Math.max(0, Math.round((stopAt - Date.now()) / 1000)); $(".clock", root).textContent = `${Math.floor(l / 60)}:${String(l % 60).padStart(2, "0")}`; if (!l) { toast("Hết giờ. Đây là kết quả của bạn."); finish(); } }; tick(); clock = setInterval(tick, 1000); }
  show(); return end;
}
/** Bài ôn từ vựng: xen kẽ nghĩa, nghe và viết. */
export const reviewSteps = (items) => items.map((w, i) => ({ key: w.key, ...(i % 3 === 0 ? { t: "mc", q: "Từ này nghĩa là gì?", ask: w.en, a: w.a, o: [w.vi, ...w.vis] } : i % 3 === 1 || w.en.length > 14 ? { t: "mc", q: "Chọn từ tiếng Anh đúng", ask: w.vi, o: [w.en, ...w.ens], a2: w.a } : { t: "type", q: "Nghe và viết từ tiếng Anh", ask: w.vi, a: w.a, ans: w.en }), done: `${w.en} = ${w.vi}` }));
