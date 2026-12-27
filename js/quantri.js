// Quản lý học viên trên bản web tĩnh. Tài khoản được mã hóa ngay trên máy admin rồi ghi vào tk-web.json của kho GitHub.
// Quyền thật nằm ở mã truy cập GitHub: không có mã thì không ghi được, dù mở được trang này.
import { $, $$, html, icon, toast } from "./ui.js"; import { can, deriveKek, idOf, sealJson, unsealJson, who } from "./khoa.js";
const API = "https://api.github.com/repos/msthu-english/eed/contents/tk-web.json", NHANH = "gh-pages", K = "eed-gh", SITE = location.origin + document.documentElement.dataset.base + "/";
const okUser = (u) => /^[a-z0-9][a-z0-9._@-]{2,59}$/.test(u), weak = (u, pw) => pw.length < 12 || !/[a-z]/i.test(pw) || !/\d/.test(pw) || new Set(pw).size < 7 || pw.toLowerCase().includes(u.split("@")[0]);
const newPass = (n) => { let s = ""; while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n))) if (b < 248 && s.length < n) s += "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]; return s; };
const token = () => { try { return localStorage.getItem(K) || ""; } catch { return ""; } };
const WHY = { 401: "Mã GitHub sai hoặc đã hết hạn. Hãy tạo mã mới.", 403: "Mã GitHub chưa có quyền ghi. Cần quyền Contents: Read and write cho kho eed.", 404: "Mã GitHub không thấy kho eed. Khi tạo mã, hãy chọn đúng kho msthu-english/eed." };
async function gh(key, init) {
  let r; try { r = await fetch(API + (init ? "" : `?ref=${NHANH}`), { cache: "no-store", ...init, headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + key } }); } catch { throw new Error("Không nối được GitHub. Kiểm tra mạng rồi thử lại."); }
  if (!r.ok) throw Object.assign(new Error(WHY[r.status] || `GitHub báo lỗi ${r.status}. Hãy thử lại sau.`), { status: r.status }); return r.json();
}
const read = async (key = token()) => { const d = await gh(key); return { sha: d.sha, list: JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(d.content.replace(/\s/g, "")), (c) => c.charCodeAt(0)))) }; };
/** Đọc bản mới nhất, sửa rồi ghi; có người vừa ghi trước thì đọc lại và làm lại. */
async function change(fn) {
  for (let n = 0; ; n++) {
    const { sha, list } = await read(), next = await fn(list);
    try { await gh(token(), { method: "PUT", body: JSON.stringify({ message: "Cập nhật tài khoản", branch: NHANH, sha, content: btoa(JSON.stringify(next)) }) }); return next; } catch (e) { if (![409, 422].includes(e.status) || n > 2) throw e; }
  }
}
const entry = async (x) => { const a = await sealJson(x.kek, { name: x.name, ...(x.full && { bai: who.bai }) }, 260), q = await sealJson(who.quan, x, 420); return { id: await idOf(x.u), iv: a.iv, w: a.d, qiv: q.iv, q: q.d }; };
const info = async (list) => (await Promise.all(list.map((e) => unsealJson(who.quan, e.qiv, e.q).catch(() => null)))).filter(Boolean).sort((a, b) => (a.tao < b.tao ? 1 : -1));
/** Chờ trang web phát hành xong rồi báo cho admin biết tài khoản dùng được. */
async function wait(list, out) {
  const want = JSON.stringify(list), t0 = Date.now(); out.textContent = "Đang phát hành, thường mất 1 đến 2 phút. Chưa xong thì học viên chưa vào được.";
  while (out.isConnected && Date.now() - t0 < 3e5) { await new Promise((r) => setTimeout(r, 6000)); try { if ((await (await fetch(`${SITE}tk-web.json?${Date.now()}`, { cache: "no-store" })).text()).trim() === want) { out.textContent = "Đã có hiệu lực trên web."; out.classList.add("ok"); return; } } catch { /* thử lại */ } }
  if (out.isConnected) out.textContent = "Trang web cập nhật chậm hơn thường lệ. Hãy thử đăng nhập lại sau vài phút.";
}
export async function studentPage({ shell, onForm }) {
  if (!can()) return shell(html`<h1>Quản lý học viên</h1><p>Chỉ tài khoản admin mở được trang này.</p>`);
  const again = () => studentPage({ shell, onForm }), head = html`<h1>Quản lý học viên</h1>`;
  const link = (why = "") => {
    shell(html`${head}<section class="card"><h2>Kết nối GitHub</h2><p>Làm một lần trên máy này. Danh sách học viên nằm trong kho GitHub của bạn nên app cần một mã để ghi vào đó.</p>
      <ol class="buoc"><li>Mở <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">trang tạo mã của GitHub</a>, đăng nhập tài khoản <b>msthu-english</b>.</li><li>Đặt tên mã và chọn ngày hết hạn.</li><li>Mục <b>Repository access</b>: chọn <b>Only select repositories</b>, rồi chọn kho <b>eed</b>.</li><li>Mục <b>Permissions</b>: thêm <b>Contents</b>, để <b>Read and write</b>.</li><li>Bấm <b>Generate token</b>, chép mã rồi dán vào đây.</li></ol>
      <form><label>Mã GitHub<input name="key" type="password" autocomplete="off" spellcheck="false" required></label><p class="mut">Mã chỉ lưu trong trình duyệt này. Đừng gửi mã cho ai, đừng làm bước này trên máy dùng chung.</p><p class="err" role="alert">${why}</p><button class="btn">Kết nối</button></form></section>`);
    onForm($("form"), async (f) => { const key = f.key.trim(); await read(key); try { localStorage.setItem(K, key); } catch { throw new Error("Trình duyệt không cho lưu. Hãy tắt chế độ ẩn danh."); } await again(); });
  };
  if (!token()) return link();
  let list; try { list = (await read()).list; } catch (e) { if (WHY[e.status]) return link(e.message); throw e; }
  const users = await info(list);
  const draw = (rows, box) => {
    shell(html`${head}${box}<section class="card"><h2>Tạo tài khoản học viên</h2><form class="tao"><label>Tên học viên<input name="name" maxlength="40" autocomplete="off" required></label><label>Tên đăng nhập<input name="u" maxlength="60" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Ví dụ: an.lop6" required></label>
      <label>Mật khẩu<input name="pw" type="text" maxlength="100" autocomplete="off" placeholder="Bỏ trống để máy tự tạo"></label><label class="tick"><input type="checkbox" name="full"><span>Mở tất cả Unit (học viên Pro). Không chọn thì chỉ học Unit miễn phí.</span></label><p class="err" role="alert"></p><button class="btn">Tạo tài khoản</button></form></section>
      <section class="card"><h2>Học viên (${rows.length})</h2>${rows.length ? html`<div class="hvs">${rows.map((x) => html`<div class="hv"><div><b>${x.name}</b><small>${x.u} · tạo ${x.tao.slice(0, 10).split("-").reverse().join("/")}</small></div><span class="nhan ${x.full ? "du" : ""}">${x.full ? "Tất cả Unit" : "Unit miễn phí"}</span><div class="nut"><button type="button" class="btn small ghost" data-do="quyen" data-u="${x.u}">${x.full ? "Chỉ Unit miễn phí" : "Mở tất cả Unit"}</button><button type="button" class="btn small ghost" data-do="mk" data-u="${x.u}">Đổi mật khẩu</button><button type="button" class="btn small ghost xoa" data-do="khoa" data-u="${x.u}">Xóa</button></div></div>`)}</div>` : html`<p class="mut">Chưa có học viên nào.</p>`}<p class="mut">Tài khoản tạo bằng công cụ trên máy tính không hiện ở đây. Điểm và tiến độ của học viên nằm trên máy của từng bạn nên không xem được tại đây.</p></section>
      <p><button type="button" class="link" data-off>Ngắt kết nối GitHub trên máy này</button></p>`, "wide");
    const done = async (next, card = "") => { draw(await info(next), html`<section class="card moitao" role="status">${card}<p class="cho"></p></section>`); scrollTo(0, 0); $("[data-chep]")?.addEventListener("click", async (e) => { try { await navigator.clipboard.writeText(e.currentTarget.dataset.chep); toast("Đã chép."); } catch { toast("Không chép được, hãy bôi đen rồi chép tay."); } }); wait(next, $(".cho")); };
    const gui = (x, pw) => html`<h2>${icon("check")} Gửi cho ${x.name}</h2><p class="tt3">Trang: <b>${SITE}dang-nhap</b><br>Tên đăng nhập: <b>${x.u}</b><br>Mật khẩu: <b>${pw}</b></p><button type="button" class="btn" data-chep="${`Trang học: ${SITE}dang-nhap\nTên đăng nhập: ${x.u}\nMật khẩu: ${pw}`}">Chép để gửi</button><p class="mut">Mật khẩu không xem lại được. Quên thì bấm Đổi mật khẩu.</p>`;
    const check = (u, pw, full) => { if (pw && (full ? weak(u, pw) : pw.length < 8)) throw new Error(full ? "Mật khẩu này dễ đoán. Tài khoản mở tất cả Unit cần từ 12 ký tự, có chữ và số, không chứa tên đăng nhập." : "Mật khẩu cần từ 8 ký tự."); return pw || newPass(full ? 14 : 10); };
    const swapOne = (u, make) => change(async (l) => { const id = await idOf(u), i = l.findIndex((e) => e.id === id); if (i < 0) throw new Error("Tài khoản này không còn trong danh sách."); const x = await make(await unsealJson(who.quan, l[i].qiv, l[i].q)); return x ? l.with(i, await entry(x)) : l.toSpliced(i, 1); });
    onForm($(".tao"), async (f) => {
      const u = f.u.trim().toLowerCase(), name = f.name.trim(), full = !!f.full; if (!name) throw new Error("Hãy nhập tên học viên."); if (!okUser(u)) throw new Error("Tên đăng nhập gồm chữ không dấu, số, dấu chấm hoặc gạch, từ 3 ký tự.");
      const pw = check(u, f.pw.trim(), full), id = await idOf(u), x = { u, name, full, kek: await deriveKek(id, pw), tao: new Date().toISOString() }, e = await entry(x);
      if ((await (await fetch(`${SITE}tk.json?${Date.now()}`)).json()).some((y) => y.id === id)) throw new Error("Tên đăng nhập này đã có.");
      await done(await change((l) => { if (l.some((y) => y.id === id)) throw new Error("Tên đăng nhập này đã có."); return [...l, e]; }), gui(x, pw));
    });
    $$("[data-do]").forEach((b) => (b.onclick = async () => {
      const x = rows.find((y) => y.u === b.dataset.u), all = $$("[data-do]"); let next, card = ""; all.forEach((y) => (y.disabled = true));
      try {
        if (b.dataset.do === "khoa") { if (!confirm(`Xóa tài khoản ${x.u} (${x.name})? Bạn này sẽ không đăng nhập được nữa.`)) return; next = await swapOne(x.u, () => null); card = html`<h2>Đã xóa ${x.name}</h2>`; }
        else if (b.dataset.do === "mk") { const v = prompt(`Mật khẩu mới cho ${x.name}. Bỏ trống để máy tự tạo.`, ""); if (v === null) return; const pw = check(x.u, v.trim(), x.full), kek = await deriveKek(await idOf(x.u), pw); next = await swapOne(x.u, (o) => ({ ...o, kek })); card = gui(x, pw); }
        else if (x.full) { if (!confirm(`${x.name} sẽ chỉ còn học được Unit miễn phí. Đồng ý?`)) return; next = await swapOne(x.u, (o) => ({ ...o, full: false })); card = html`<h2>${x.name}: chỉ Unit miễn phí</h2>`; }
        else { if (!confirm(`Mở tất cả Unit cho ${x.name}? Máy sẽ tạo mật khẩu mới mạnh hơn, bạn cần gửi lại cho học viên.`)) return; const pw = newPass(14), kek = await deriveKek(await idOf(x.u), pw); next = await swapOne(x.u, (o) => ({ ...o, full: true, kek })); card = gui(x, pw); }
        await done(next, card);
      } catch (e) { toast(e.message); } finally { all.forEach((y) => (y.disabled = false)); }
    }));
    $("[data-off]").onclick = () => { localStorage.removeItem(K); again(); };
  };
  draw(users, "");
}
