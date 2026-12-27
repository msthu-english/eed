/** Sổ từ: từ đã gặp trong bài, từ tự thêm, nhập và xuất bộ thẻ. */
import { $, $$, api, html, icon, shape, spk, toast } from "./ui.js";
import { flip, MAX, parseDeck, toAnki, toCsv } from "./bothe.js";

const LEVEL = ["Cần ôn", "Mới học", "Đang nhớ", "Đang nhớ", "Nhớ lâu", "Nhớ lâu"];
const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
function dialog(label, body, onclose) {
  document.body.insertAdjacentHTML("beforeend", html`<dialog class="card tdlg sodlg" aria-label="${label}">${body}</dialog>`); const g = document.body.lastElementChild;
  const nav = () => g.close(); addEventListener("popstate", nav); g.onclose = () => { removeEventListener("popstate", nav); g.remove(); onclose?.(); };
  g.addEventListener("click", (e) => { if (e.target.closest("[data-x]")) g.close(); }); g.showModal(); return g;
}
const saving = async (b, err, fn) => { b.disabled = true; err.textContent = ""; try { await fn(); } catch (e) { err.textContent = e.message; } finally { b.disabled = false; } };

export async function wordBook({ shell, set }, keep = {}) {
  const { words } = await api("words"), mine = words.filter((w) => w.own), here = location.pathname, again = () => { if (location.pathname === here) wordBook({ shell, set }, view); }; // giữ bộ lọc và ô tìm đang dùng
  const view = { now: "", q: "", max: 60, ...keep };
  const tools = html`<div class="go2 trai cong"><button type="button" class="btn" data-add>Thêm từ</button><button type="button" class="btn ghost" data-in>Nhập bộ thẻ</button>${words.length > 0 && html`<button type="button" class="btn ghost" data-out>Xuất bộ thẻ</button>`}</div>`;
  const wire = () => { $("[data-add]").onclick = () => edit(null); $("[data-in]").onclick = bring; const o = $("[data-out]"); if (o) o.onclick = take; };
  const edit = (w) => {
    let dirty = false; const f = (n, t, v, more) => html`<label>${t}<input name="${n}" value="${v || ""}" maxlength="${MAX[n]}" autocomplete="off" ${more}></label>`;
    const g = dialog(w ? "Sửa từ" : "Thêm từ", html`<form><h2>${w ? "Sửa từ" : "Thêm từ của bạn"}</h2>${f("en", "Từ hoặc cụm từ tiếng Anh", w?.en, "required")}${f("vi", "Nghĩa tiếng Việt", w?.vi, "required")}<details ${w && (w.ipa || w.ex) ? "open" : ""}><summary>Phiên âm, ví dụ (không bắt buộc)</summary>${f("ipa", "Phiên âm", w?.ipa)}${f("ex", "Câu ví dụ", w?.ex)}</details><p class="ok2" role="status"></p><p class="err" role="alert"></p><div class="go2 trai"><button class="btn">${w ? "Lưu" : "Thêm"}</button><button type="button" class="btn ghost" data-x>${w ? "Đóng" : "Xong"}</button>${w && html`<button type="button" class="btn red" data-del>Xóa</button>`}</div></form>`, () => dirty && again());
    const form = $("form", g), err = $(".err", g); $("[name=en]", g).lang = "en"; $("[name=en]", g).setAttribute("autocapitalize", "none");
    form.onsubmit = (e) => { e.preventDefault(); const v = Object.fromEntries(new FormData(form)); $(".ok2", g).textContent = ""; saving($("button:not([type=button])", g), err, async () => { set((await api(w ? "words/" + w.id : "words", v, w ? "PATCH" : "POST")).user); dirty = true; if (w) return g.close(); form.reset(); $(".ok2", g).textContent = `Đã thêm “${v.en.trim()}”. Từ này đã vào mục Ôn tập.`; $("[name=en]", g).focus(); }); };
    if (w) $("[data-del]", g).onclick = (e) => { if (confirm(`Xóa “${w.en}” khỏi sổ từ và lịch ôn?`)) saving(e.target, err, async () => { set((await api("words/" + w.id, {}, "DELETE")).user); dirty = true; g.close(); }); };
  };
  const bring = () => {
    let rows = [], dirty = false; const g = dialog("Nhập bộ thẻ", html`<h2>Nhập bộ thẻ</h2><p>Chọn tệp .txt xuất từ Anki, .csv từ Excel hoặc Google Trang tính, hoặc dán danh sách vào ô dưới. Mỗi dòng một từ, cột đầu là từ, cột sau là nghĩa.</p><label class="btn ghost chon">Chọn tệp<input type="file" accept=".txt,.csv,.tsv,.apkg,.colpkg,text/plain,text/csv"></label><label class="dan">Hoặc dán vào đây<textarea rows="4" placeholder="journey; chuyến đi&#10;brave; dũng cảm" spellcheck="false"></textarea></label><div class="xemtruoc" aria-live="polite"></div><p class="err" role="alert"></p><div class="go2 trai"><button type="button" class="btn" data-go disabled>Nhập</button><button type="button" class="btn ghost" data-x>Đóng</button></div>`, () => dirty && again());
    const err = $(".err", g), go = $("[data-go]", g), ta = $("textarea", g), box = $(".xemtruoc", g);
    const show = (bad = 0) => {
      go.disabled = !rows.length; go.textContent = rows.length ? `Nhập ${rows.length} từ` : "Nhập"; if (!rows.length) return (box.innerHTML = "");
      const per = $("select", box)?.value || "15"; box.innerHTML = html`<table>${rows.slice(0, 4).map((w) => html`<tr><td lang="en"><b>${w.en}</b></td><td>${w.vi}</td></tr>`)}</table><p class="mut">${rows.length > 4 && `Và ${rows.length - 4} từ nữa. `}${bad > 0 && `Bỏ qua ${bad} dòng thiếu từ hoặc nghĩa. `}<button type="button" class="link" data-flip>Đổi hai cột</button></p><label>Mỗi ngày học thêm<select>${[10, 15, 20, 30].map((n) => html`<option value="${n}" ${String(n) === per ? "selected" : ""}>${n} từ</option>`)}</select></label>`;
      $("[data-flip]", box).onclick = () => { rows = flip(rows); show(bad); };
    };
    const read = (t) => { err.textContent = ""; const d = parseDeck(t); rows = d.words; show(d.bad); if (t.trim() && !rows.length) err.textContent = "Chưa đọc được từ nào. Mỗi dòng cần có từ và nghĩa, cách nhau bằng Tab, dấu phẩy hoặc dấu chấm phẩy."; };
    ta.oninput = () => read(ta.value);
    $("input[type=file]", g).onchange = async (e) => {
      const f = e.target.files[0]; e.target.value = ""; if (!f) return; ta.value = ""; rows = []; show(); err.textContent = "";
      if (/\.(apkg|colpkg)$/i.test(f.name)) return (err.textContent = "Tệp .apkg chưa đọc được. Trong Anki trên máy tính, chọn File, Export, đổi định dạng thành “Notes in Plain Text (.txt)” rồi nhập tệp .txt đó.");
      if (f.size > 5e6) return (err.textContent = "Tệp lớn quá 5 MB. Hãy chia thành nhiều tệp nhỏ.");
      const b = new Uint8Array(await f.arrayBuffer()), t = new TextDecoder(b[0] === 0xff && b[1] === 0xfe ? "utf-16le" : b[0] === 0xfe && b[1] === 0xff ? "utf-16be" : "utf-8").decode(b);
      if (/\uFFFD|\u0000/.test(t)) return (err.textContent = "Tệp bị lỗi chữ. Trong Excel, hãy lưu dạng “CSV UTF-8” rồi thử lại."); read(t);
    };
    go.onclick = () => saving(go, err, async () => {
      const per = +$("select", box).value, all = rows; let n = 0, sent = 0, full = false; ta.disabled = true;
      try { while (sent < all.length && !full) { const r = await api("words/import", { words: all.slice(sent, sent + 100), from: n, per }); set(r.user); n += r.n; full = r.full; sent += 100; dirty = true; go.textContent = `Đang nhập ${Math.min(sent, all.length)}/${all.length}`; } }
      catch (e) { rows = all.slice(sent); show(); throw new Error(`Đã nhập ${n} từ rồi dừng lại: ${e.message}`); } finally { ta.disabled = false; }
      const miss = all.length - n; g.close(); toast(n ? `Đã nhập ${n} từ.${miss ? (full ? ` Sổ đã đầy nên bỏ lại ${miss} từ.` : ` Bỏ qua ${miss} từ trùng.`) : ""}` : full ? "Sổ từ đã đầy, chưa nhập được từ nào." : "Các từ này đã có sẵn trong sổ.");
    });
  };
  const take = () => {
    const g = dialog("Xuất bộ thẻ", html`<h2>Xuất bộ thẻ</h2><label>Xuất từ nào<select data-w>${mine.length > 0 && html`<option value="own">Từ của tôi (${mine.length})</option>`}<option value="all">Cả sổ từ (${words.length})</option></select></label><p class="mut">Tệp có từ, nghĩa, phiên âm và ví dụ; không kèm giọng đọc và tiến độ ôn.</p><div class="go2 trai"><button type="button" class="btn" data-f="txt">Tệp cho Anki (.txt)</button><button type="button" class="btn ghost" data-f="csv">Tệp cho Excel (.csv)</button><button type="button" class="btn ghost" data-x>Đóng</button></div>`);
    $$("[data-f]", g).forEach((b) => (b.onclick = () => { const list = $("[data-w]", g).value === "own" ? mine : words, txt = b.dataset.f === "txt", a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([(txt ? toAnki : toCsv)(list)], { type: txt ? "text/plain;charset=utf-8" : "text/csv;charset=utf-8" })); a.download = `english-every-day-${new Date().toLocaleDateString("sv")}.${b.dataset.f}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2e4); g.close(); toast(`Đã xuất ${list.length} từ.`); }));
  };
  if (!words.length) { shell(html`<h1>Sổ từ</h1><div class="empty">${shape("card")}<h2>Sổ từ còn trống</h2><p>Học xong bài từ vựng đầu tiên, từ mới sẽ tự vào đây kèm nghĩa, phiên âm và cách đọc. Bạn cũng có thể tự thêm từ của mình.</p>${tools}<p><a href="/hoc">Học bài mới</a></p></div>`); return wire(); }
  const groups = [["", "Tất cả", () => true], ["own", "Từ của tôi", (w) => w.own], ["weak", "Cần ôn", (w) => !w.off && w.box === 0], ["mid", "Đang nhớ", (w) => !w.off && w.box > 0 && w.box < 4], ["long", "Nhớ lâu", (w) => !w.off && w.box >= 4], ["off", "Đang ẩn", (w) => w.off]].filter((g) => (g[0] !== "own" || mine.length) && (g[0] !== "off" || view.now === "off" || words.some((w) => w.off)));
  if (!groups.some((g) => g[0] === view.now)) view.now = "";
  shell(html`<h1>Sổ từ</h1><p class="lead">${words.length} từ bạn đã gặp hoặc tự thêm. Bấm loa để nghe lại.</p>${tools}<div class="book"><input type="search" placeholder="Tìm từ hoặc nghĩa" aria-label="Tìm trong sổ từ"><div class="chips" role="radiogroup" aria-label="Lọc từ">${groups.map(([k, t, f]) => html`<button type="button" role="radio" data-k="${k}">${t} <small>${words.filter(f).length}</small></button>`)}</div></div><div class="wl"></div>`, "wide"); wire();
  const draw = () => {
    const f = groups.find((g) => g[0] === view.now)[2], k = plain(view.q.trim()), hit = words.filter((w) => f(w) && (!k || plain(w.en).includes(k) || plain(w.vi).includes(k)));
    $$("[data-k]").forEach((b) => b.setAttribute("aria-checked", b.dataset.k === view.now));
    $(".wl").innerHTML = hit.length ? html`<ul class="wlist">${hit.slice(0, view.max).map((w) => html`<li class="${w.off ? "an" : ""}">${w.img ? html`<img src="/eed/img/${w.img}" alt="" loading="lazy" width="56" height="56">` : html`<i class="noimg" lang="en">${w.en[0]}</i>`}<span><b lang="en">${w.en}</b><small>${w.ipa}</small><span>${w.vi}</span></span><em class="${w.off ? "" : "lv" + w.box}">${w.off ? "Đang ẩn" : LEVEL[w.box]}</em>${spk(w.a, "Nghe " + w.en)}${w.own && html`<button type="button" class="spk sua" data-edit="${w.id}" aria-label="Sửa ${w.en}">${icon("write")}</button>`}<button type="button" class="spk sua" data-off="${w.key}" aria-label="${w.off ? "Hỏi lại" : "Tạm ẩn"} ${w.en}" title="${w.off ? "Hỏi lại từ này" : "Tạm ẩn, không hỏi nữa"}">${icon(w.off ? "eyeoff" : "eye")}</button></li>`)}</ul>${hit.length > view.max && html`<p><button type="button" class="btn ghost" data-more>Xem thêm ${hit.length - view.max} từ</button></p>`}` : html`<p class="mut">Không có từ nào khớp.</p>`;
    $$("[data-off]").forEach((b) => (b.onclick = async () => { const w = words.find((x) => x.key === b.dataset.off); b.disabled = true; try { set((await api("cards", { key: w.key, off: !w.off })).user); w.off = !w.off; toast(w.off ? `Đã ẩn “${w.en}”, app sẽ không hỏi từ này nữa.` : `“${w.en}” đã vào lại lịch ôn.`); const y = scrollY; if (location.pathname === here) { await wordBook({ shell, set }, view); scrollTo(0, y); } } catch (e) { toast(e.message); b.disabled = false; } }));
    const m = $("[data-more]"); if (m) m.onclick = () => { view.max += 120; draw(); }; $$("[data-edit]").forEach((b) => (b.onclick = () => edit(mine.find((w) => String(w.id) === b.dataset.edit))));
  };
  $$("[data-k]").forEach((b) => (b.onclick = () => { view.now = b.dataset.k; view.max = 60; draw(); })); $(".book input").value = view.q; $(".book input").oninput = (e) => { view.q = e.target.value; view.max = 60; draw(); }; draw();
}
