/** Lật thẻ: tự nhớ, lật xem đáp án rồi tự chấm. Thẻ "Quên" quay lại cuối lượt; chỉ lần chấm đầu được tính. */
import { $, $$, html, icon, play, spk, stop, unlock } from "./ui.js";
import { GRADES, grade, wait } from "./thoiquen.js";

const KEY = "chieu-the";
export function playCards(root, { items, onExit, onDone }) {
  let queue = [...items], vi = false, shown = false, busy = false; const got = new Map(), t0 = Date.now(), total = items.length;
  try { vi = localStorage.getItem(KEY) === "vi"; } catch { /* chế độ ẩn danh */ }
  const say = (w) => play(String(w.a || "").split(","));
  const end = () => { stop(); removeEventListener("keydown", key); };
  const finish = () => { end(); onDone({ results: [...got].map(([key, g]) => ({ key, g })), seconds: Math.round((Date.now() - t0) / 1000), good: [...got.values()].filter((g) => g > 0).length }); };
  root.innerHTML = html`<div class="player thecard"><header><button type="button" class="ico" data-exit aria-label="Thoát lượt ôn">${icon("x")}</button><div class="bar" role="progressbar" aria-label="Tiến độ" aria-valuemin="0" aria-valuemax="${total}"><i></i></div><span class="count"></span></header><main></main><footer></footer></div>`;
  const draw = (sound = true) => {
    const w = queue[0], main = $("main", root), foot = $("footer", root), done = total - new Set(queue.map((x) => x.key)).size;
    $(".bar i", root).style.width = (done / total) * 100 + "%"; $(".bar", root).setAttribute("aria-valuenow", done); $(".count", root).textContent = `${done}/${total}`;
    const en = html`<div class="r1"><b class="w" lang="en">${w.glyph || w.en}</b>${w.a && spk(w.a, "Nghe " + w.en)}</div>${w.ipa && html`<p class="mut">${w.ipa}</p>`}`, mean = html`${w.img && html`<img src="/eed/img/${w.img}" alt="">`}<p class="v">${w.vi}</p>${shown && w.ex && html`<p class="mut" lang="en">${w.ex}</p>`}`;
    main.innerHTML = html`<button type="button" class="link" data-dir>${vi ? "Đang hỏi: Việt → Anh" : "Đang hỏi: Anh → Việt"} · Đổi chiều</button><div class="the ${shown ? "lat" : ""}" aria-live="polite"><div class="hoi">${vi ? mean : en}</div>${shown ? html`<hr><div class="dap">${vi ? en : mean}</div>` : html`<p class="mut nhac">${vi ? "Nhớ lại từ tiếng Anh rồi lật thẻ" : "Nhớ lại nghĩa rồi lật thẻ"}</p>`}</div>`;
    foot.innerHTML = shown ? html`<div class="cham4" tabindex="-1" role="group" aria-label="Bạn nhớ thế nào?">${GRADES.map((t, g) => html`<button type="button" data-g="${g}" class="g${g}"><b>${t}</b><small>${got.has(w.key) ? "" : wait(grade(w.box, g).gap)}</small></button>`)}</div>` : html`<button type="button" class="btn big" data-flip>Lật thẻ</button>`;
    $("[data-dir]", root).onclick = () => { vi = !vi; shown = false; try { localStorage.setItem(KEY, vi ? "vi" : "en"); } catch { /* bỏ qua */ } draw(); };
    if (shown) $$("[data-g]", root).forEach((b) => (b.onclick = () => rate(+b.dataset.g))); else { $("[data-flip]", root).onclick = flip; $(".the", root).onclick = (e) => { if (!e.target.closest("button")) flip(); }; }
    if (sound) (shown === vi ? say(w) : stop());
  };
  const flip = () => { if (!shown) { shown = true; draw(vi); $(".cham4", root).focus({ preventScroll: true }); } };
  const rate = (g) => {
    if (busy) return; busy = true; setTimeout(() => (busy = false), 180); // chặn bấm đúp chấm nhầm thẻ sau
    const w = queue.shift(); if (!got.has(w.key)) got.set(w.key, g); if (g === 0) queue.push(w); shown = false; queue.length ? draw() : finish();
  };
  const key = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (!shown && (e.key === " " || e.key === "Enter") && !e.target.closest?.("button:not([data-flip])")) { e.preventDefault(); flip(); }
    else if (shown && /^[1-4]$/.test(e.key)) { e.preventDefault(); rate(+e.key - 1); }
    else if (e.key.toLowerCase() === "r") say(queue[0]);
  };
  addEventListener("keydown", key); $("[data-exit]", root).onclick = () => { if (got.size) return finish(); end(); onExit(); };
  draw(); return end;
}
