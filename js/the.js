/** Lật thẻ: tự nhớ, lật xem đáp án rồi tự chấm. Thẻ "Quên" quay lại cuối lượt; chỉ lần chấm đầu được tính.
 *  Hoàn tác được từng bước, kể cả thẻ cuối. onHide(thẻ, ẩn?) lưu việc tạm ẩn. */
import { $, $$, html, icon, play, spk, stop, toast } from "./ui.js";
import { GRADES, grade, wait } from "./thoiquen.js";

const KEY = "chieu-the", HOLD = 8;
export function playCards(root, { items, onExit, onDone, onHide }) {
  let queue = [...items], vi = false, shown = false, busy = false, timer, over = false; const got = new Map(), past = [], t0 = Date.now(), total = items.length;
  try { vi = localStorage.getItem(KEY) === "vi"; } catch { /* chế độ ẩn danh */ }
  const say = (w) => play(String(w.a || "").split(","));
  const end = () => { over = true; clearInterval(timer); stop(); removeEventListener("keydown", key); };
  const finish = () => { if (over) return; end(); if (!got.size) return onExit(); onDone({ results: [...got].map(([key, g]) => ({ key, g })), seconds: Math.round((Date.now() - t0) / 1000), good: [...got.values()].filter((g) => g > 0).length }); };
  root.innerHTML = html`<div class="player thecard"><header><button type="button" class="ico" data-exit aria-label="Thoát lượt ôn">${icon("x")}</button><div class="bar" role="progressbar" aria-label="Tiến độ" aria-valuemin="0" aria-valuemax="${total}"><i></i></div><span class="count"></span><button type="button" class="ico" data-undo aria-label="Hoàn tác" title="Hoàn tác (Z)">${icon("undo")}</button></header><main></main><footer></footer></div>`;
  const back = $("[data-undo]", root);
  const head = () => { const done = total - new Set(queue.map((x) => x.key)).size; $(".bar i", root).style.width = (done / total) * 100 + "%"; $(".bar", root).setAttribute("aria-valuenow", done); $(".count", root).textContent = `${done}/${total}`; back.disabled = !past.length; };
  const draw = (sound = true) => {
    const w = queue[0], main = $("main", root), foot = $("footer", root); head();
    const en = html`<div class="r1"><b class="w" lang="en">${w.glyph || w.en}</b>${w.a && spk(w.a, "Nghe " + w.en)}</div>${w.ipa && html`<p class="mut">${w.ipa}</p>`}`, mean = html`${w.img && html`<img src="/eed/img/${w.img}" alt="">`}<p class="v">${w.vi}</p>${shown && w.ex && html`<p class="mut" lang="en">${w.ex}</p>`}`;
    main.innerHTML = html`<button type="button" class="link" data-dir>${vi ? "Đang hỏi: Việt → Anh" : "Đang hỏi: Anh → Việt"} · Đổi chiều</button><div class="the ${shown ? "lat" : ""}" aria-live="polite"><div class="hoi">${vi ? mean : en}</div>${shown ? html`<hr><div class="dap">${vi ? en : mean}</div>` : html`<p class="mut nhac">${vi ? "Nhớ lại từ tiếng Anh rồi lật thẻ" : "Nhớ lại nghĩa rồi lật thẻ"}</p>`}</div><button type="button" class="link anthe" data-hide title="Ẩn (H)">${icon("eyeoff")} Đã thuộc, tạm ẩn từ này</button>`;
    foot.innerHTML = shown ? html`<div class="cham4" tabindex="-1" role="group" aria-label="Bạn nhớ thế nào?">${GRADES.map((t, g) => html`<button type="button" data-g="${g}" class="g${g}"><b>${t}</b><small>${got.has(w.key) ? "" : wait(grade(w.box, g).gap)}</small></button>`)}</div>` : html`<button type="button" class="btn big" data-flip>Lật thẻ</button>`;
    $("[data-dir]", root).onclick = () => { vi = !vi; shown = false; try { localStorage.setItem(KEY, vi ? "vi" : "en"); } catch { /* bỏ qua */ } draw(); };
    $("[data-hide]", root).onclick = hide;
    if (shown) $$("[data-g]", root).forEach((b) => (b.onclick = () => rate(+b.dataset.g))); else { $("[data-flip]", root).onclick = flip; $(".the", root).onclick = (e) => { if (!e.target.closest("button")) flip(); }; }
    if (sound) (shown === vi ? say(w) : stop());
  };
  /** Hết thẻ: chờ vài giây rồi mới lưu, để còn sửa được thẻ cuối bấm nhầm. */
  const last = () => {
    stop(); head(); let s = HOLD; const good = [...got.values()].filter((g) => g > 0).length;
    $("main", root).innerHTML = html`<div class="the het"><h2>${got.size ? `Nhớ ${good}/${got.size} từ` : "Đã ẩn hết thẻ của lượt này"}</h2><p class="mut">Bấm nhầm thẻ vừa rồi? Hãy hoàn tác trước khi lưu.</p></div>`;
    $("footer", root).innerHTML = html`<div class="haiN"><button type="button" class="btn big ghost" data-u2>Hoàn tác</button><button type="button" class="btn big" data-done>Xong (${s})</button></div>`;
    const b = $("[data-done]", root); b.onclick = finish; $("[data-u2]", root).onclick = undo; b.focus({ preventScroll: true });
    timer = setInterval(() => (--s > 0 ? (b.textContent = `Xong (${s})`) : finish()), 1000);
  };
  const flip = () => { if (!shown && queue.length) { shown = true; draw(vi); $(".cham4", root).focus({ preventScroll: true }); } };
  const step = () => { shown = false; queue.length ? draw() : last(); };
  const rate = (g) => {
    if (busy || !queue.length) return; busy = true; setTimeout(() => (busy = false), 180); // chặn bấm đúp chấm nhầm thẻ sau
    const w = queue[0]; past.push({ queue: [...queue], key: w.key, first: !got.has(w.key), shown: true }); queue.shift(); if (!got.has(w.key)) got.set(w.key, g); if (g === 0) queue.push(w); step();
  };
  const hide = async () => {
    if (busy || !queue.length) return; busy = true; const w = queue[0], was = shown;
    try { await onHide(w, true); if (over) return; past.push({ queue: [...queue], hid: w, shown: was }); queue = queue.filter((x) => x.key !== w.key); toast(`Đã ẩn “${w.en}”. Muốn hỏi lại thì vào Sổ từ, mục Đang ẩn.`); step(); } catch (e) { toast(e.message); } finally { busy = false; }
  };
  const undo = async () => {
    if (busy || !past.length) return; busy = true; clearInterval(timer); const p = past.at(-1);
    try { if (p.hid) await onHide(p.hid, false); if (over) return; past.pop(); if (p.first) got.delete(p.key); queue = p.queue; shown = p.shown; draw(false); ($(".cham4", root) || $("[data-flip]", root)).focus({ preventScroll: true }); } catch (e) { toast(e.message); if (!queue.length && !over) last(); } finally { busy = false; }
  };
  const key = (e) => {
    const k = e.key.toLowerCase(); if (k === "z" && !e.altKey && !e.repeat) { e.preventDefault(); return void undo(); }
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || !queue.length) return;
    if (!shown && (e.key === " " || e.key === "Enter") && !e.target.closest?.("button:not([data-flip])")) { e.preventDefault(); flip(); }
    else if (shown && /^[1-4]$/.test(e.key)) { e.preventDefault(); rate(+e.key - 1); }
    else if (k === "r") say(queue[0]); else if (k === "h") hide();
  };
  addEventListener("keydown", key); back.onclick = undo; $("[data-exit]", root).onclick = finish;
  draw(); return end;
}
