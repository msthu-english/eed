/* Lớp học (giáo viên và học sinh) và Sổ từ. */
import { $, $$, api, html, icon, Safe, shape, spk, toast } from "./ui.js";
import { qrSvg } from "./qr.js";

const dm = (d) => d.split("-").reverse().slice(0, 2).join("/");
const ago = (day, today) => { if (!day) return "Chưa học"; const n = Math.round((Date.parse(today) - Date.parse(day)) / 864e5); return n <= 0 ? "Hôm nay" : n === 1 ? "Hôm qua" : `${n} ngày trước`; };
const late = (t, today) => t.best == null && t.due < today;
const plus = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);

/** Gửi biểu mẫu nhỏ, báo lỗi ngay bên dưới. */
const send = (form, fn) => { form.onsubmit = async (e) => { e.preventDefault(); const b = $("button", form), er = $(".err", form); b.disabled = true; er.textContent = ""; try { await fn(new FormData(form)); } catch (x) { er.textContent = x.message; } b.disabled = false; }; };

/** Danh sách bài giáo viên giao, hiện ở trang Học và trang Lớp học. */
export function taskList({ tasks, today }, pro) {
  const open = tasks.filter((t) => t.best == null), list = [...open, ...tasks.filter((t) => t.best != null).reverse()].slice(0, Math.max(open.length, 4));
  return list.length > 0 && html`<div class="tasks">${list.map((t) => html`<a href="${t.free || pro ? "/bai/" + t.lesson : "/nang-cap"}" class="${t.best != null ? "did" : ""}"><span class="k">${icon(t.best != null ? "check" : t.free || pro ? "write" : "lock")}</span><span><b>${t.unit}</b><small>${t.title} · ${t.cls}</small></span><em class="${late(t, today) ? "late" : ""}">${t.best != null ? `${t.best}%` : late(t, today) ? `Trễ hạn ${dm(t.due)}` : t.due === today ? "Hạn hôm nay" : `Hạn ${dm(t.due)}`}</em></a>`)}</div>`;
}

export async function classPage({ shell, go, user, store }) {
  const asked = (new URLSearchParams(location.search).get("ma") || store.get("lop") || "").toUpperCase(); store.set("lop", null);
  const d = await api("classes");
  shell(html`<h1>Lớp học</h1><p class="lead">Giáo viên giao bài và xem kết quả của từng bạn. Học sinh vào lớp bằng mã.</p><div class="cols">
    <section class="card"><h2>Vào lớp</h2><form id="join"><label>Mã lớp giáo viên đưa<input name="code" class="codein" maxlength="8" autocomplete="off" autocapitalize="characters" value="${asked}" required></label><p class="mut">Khi vào lớp, giáo viên thấy tên, ngày học và kết quả bài học của bạn, không thấy email.</p><p class="err" role="alert"></p><button class="btn">Vào lớp</button></form>
      ${d.joined.length > 0 && html`<ul class="plain">${d.joined.map((c) => html`<li><span><b>${c.name}</b><small>Giáo viên: ${c.teacher}</small></span><button type="button" class="btn small ghost" data-leave="${c.id}" data-name="${c.name}">Rời lớp</button></li>`)}</ul>`}</section>
    <section class="card"><h2>Lớp tôi dạy</h2>${d.own.length > 0 && html`<div class="tasks">${d.own.map((c) => html`<a href="/lop/${c.id}"><span class="k">${icon("group")}</span><span><b>${c.name}</b><small>${c.n} học sinh · mã ${c.code}</small></span>${icon("next")}</a>`)}</div>`}
      <form id="make"><label>Tạo lớp mới<input name="name" maxlength="60" placeholder="Ví dụ: Lớp 6A" required></label><p class="err" role="alert"></p><button class="btn ghost">Tạo lớp</button></form></section>
    ${d.tasks.length > 0 && html`<section class="card row2"><h2>Bài được giao</h2>${taskList(d, user.pro)}</section>`}</div>`, "wide");
  send($("#join"), async (f) => { const c = await api("classes/join", { code: f.get("code") }); toast(`Đã vào ${c.name}.`); go("/lop", true); });
  send($("#make"), async (f) => { const c = await api("classes", { name: f.get("name") }); go("/lop/" + c.id); });
  $$("[data-leave]").forEach((b) => (b.onclick = async () => { if (!confirm(`Rời ${b.dataset.name}? Giáo viên sẽ không xem được kết quả của bạn nữa.`)) return; try { await api(`classes/${b.dataset.leave}/leave`, {}); go("/lop", true); } catch (e) { toast(e.message); } }));
}

/** Tải bảng thành tệp mở được bằng Excel (UTF-16, ngăn cách bằng tab để Excel tiếng Việt chia đúng cột). Ô bắt đầu bằng = + - @ được thêm dấu ' để Excel không hiểu là công thức. */
export function csv(name, rows) {
  const cell = (v) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s) && typeof v !== "number") s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([Uint16Array.from("\ufeff" + rows.map((r) => r.map(cell).join("\t")).join("\r\n"), (c) => c.charCodeAt(0))], { type: "text/csv;charset=utf-16le" }));
  a.download = name.replace(/[\\/:*?"<>|]+/g, " ").trim() + ".csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export async function teachPage(id, { shell, go, cfg, user }) {
  const d = await api("classes/" + id), link = `${location.origin}/lop?ma=${d.code}`, again = () => teachPage(id, { shell, go, cfg, user });
  const active = d.students.filter((s) => s.last && s.last >= plus(d.today, -6)).length;
  shell(html`<p class="crumb"><a href="/lop">Lớp học</a></p><h1>${d.name}</h1>
    <section class="card invite"><div class="qrb">${new Safe(qrSvg(link))}</div><div><small>Mã lớp</small><b class="codebig">${d.code}</b><p class="mut">Học sinh quét mã QR, hoặc mở mục Lớp học rồi nhập mã. Cần có tài khoản miễn phí.</p><button type="button" class="btn small ghost" data-copy>Chép liên kết mời</button></div>
      <div class="nums"><div><b>${d.students.length}</b><span>học sinh</span></div><div><b>${active}</b><span>có học trong 7 ngày</span></div></div></section>
    <section class="card"><h2>Giao bài</h2><form id="give" class="give"><label>Khóa học<select name="course">${cfg.tracks.map((t) => html`<optgroup label="${t.name}">${t.courses.map((c) => html`<option value="${c.id}" ${c.id === (d.tasks.at(-1)?.course || user.course) ? "selected" : ""}>${c.title}</option>`)}</optgroup>`)}</select></label><label>Unit<select name="unit"></select></label><label>Bài<select name="lesson"></select></label><label>Hạn nộp<input type="date" name="due" min="${d.today}" value="${plus(d.today, 7)}" required></label><button class="btn">Giao bài</button><p class="err" role="alert"></p></form>
      ${d.tasks.length > 0 && html`<ul class="plain">${d.tasks.map((t, i) => html`<li><span><b>Bài ${i + 1}: ${t.unit}</b><small>${t.title} · hạn ${dm(t.due)}${!t.free && " · bài Pro"}</small></span><span class="did">${t.done}/${d.students.length} đã làm</span><button type="button" class="ico" data-un="${t.id}" aria-label="Gỡ bài ${i + 1}">${icon("x")}</button></li>`)}</ul>`}</section>
    <section class="card"><div class="head"><h2>Học sinh</h2>${d.students.length > 0 && html`<button type="button" class="btn small ghost" data-csv>Tải bảng điểm</button>`}</div>${d.students.length ? html`<div class="scroll"><table><tr><th>Tên</th><th>Điểm tuần</th><th>Chuỗi ngày</th><th>Bài đã học</th><th>Trung bình</th>${d.tasks.map((t, i) => html`<th title="${t.unit}: ${t.title}">Bài ${i + 1}</th>`)}<th>Học gần nhất</th><th></th></tr>${d.students.map((s) => html`<tr><td><b>${s.name}</b></td><td>${s.week}</td><td>${s.streak}</td><td>${s.lessons}</td><td>${s.avg == null ? "" : s.avg + "%"}</td>${s.marks.map((m) => html`<td class="${m == null ? "mut" : m >= 80 ? "ok" : m < 50 ? "low" : ""}">${m == null ? "Chưa" : m + "%"}</td>`)}<td>${ago(s.last, d.today)}</td><td><button type="button" class="ico" data-out="${s.id}" data-name="${s.name}" aria-label="Đưa ${s.name} ra khỏi lớp">${icon("x")}</button></td></tr>`)}</table></div>` : html`<p class="mut">Chưa có học sinh nào. Hãy đưa mã lớp cho các bạn.</p>`}</section>
    ${d.hard.length > 0 && html`<section class="card"><h2>Từ cả lớp hay sai</h2><p>${d.hard.map((w) => html`<span class="miss"><b lang="en">${w.en}</b> ${w.vi} · ${w.n} bạn</span>`)}</p></section>`}
    <p><a class="btn ghost" href="/thi-dua">Mở phòng thi đua</a> <button type="button" class="btn ghost" data-del>Xóa lớp</button></p>`, "wide");
  const f = $("#give"), el = f.elements, act = async (path, body) => { try { await api(`classes/${id}/${path}`, body); await again(); } catch (e) { toast(e.message); } };
  let units = [];
  const fillL = () => { const u = units[el.unit.selectedIndex]; el.lesson.innerHTML = html`${(u?.lessons || []).map((l) => html`<option value="${l.id}">${l.title}${!u.free && " (Pro)"}</option>`)}`; };
  const fillU = async () => { const want = el.course.value; try { const c = await api("course/" + want); if (el.course.value !== want) return; units = c.units; el.unit.innerHTML = html`${units.map((u) => html`<option>${u.section?.title === "Đề thi thử" ? "Đề thi" : `Unit ${u.no}`}: ${u.title}</option>`)}`; fillL(); } catch (e) { toast(e.message); } };
  el.course.onchange = fillU; el.unit.onchange = fillL; fillU();
  send(f, async (x) => { await api(`classes/${id}/task`, { lesson: x.get("lesson"), due: x.get("due") }); toast("Đã giao bài."); await again(); });
  $("[data-copy]").onclick = async () => { try { await navigator.clipboard.writeText(link); toast("Đã chép liên kết."); } catch { prompt("Chép liên kết này gửi cho học sinh:", link); } };
  $$("[data-un]").forEach((b) => (b.onclick = () => confirm("Gỡ bài này khỏi lớp? Kết quả học sinh đã làm vẫn được giữ.") && act("untask", { task: +b.dataset.un })));
  $$("[data-out]").forEach((b) => (b.onclick = () => confirm(`Đưa ${b.dataset.name} ra khỏi lớp?`) && act("remove", { user: +b.dataset.out })));
  $("[data-del]").onclick = async () => { if (!confirm(`Xóa ${d.name}? Danh sách lớp và bài đã giao sẽ mất. Tài khoản học sinh không bị ảnh hưởng.`)) return; try { await api(`classes/${id}/delete`, {}); toast("Đã xóa lớp."); go("/lop", true); } catch (e) { toast(e.message); } };
  const c = $("[data-csv]"); if (c) c.onclick = () => csv(`${d.name} ${d.today}`, [["Tên", "Điểm tuần", "Chuỗi ngày", "Bài đã học", "Trung bình (%)", ...d.tasks.map((t) => `${t.unit}: ${t.title}`), "Học gần nhất"], ...d.students.map((s) => [s.name, s.week, s.streak, s.lessons, s.avg, ...s.marks, s.last])]);
}

const LEVEL = ["Cần ôn", "Mới học", "Đang nhớ", "Đang nhớ", "Nhớ lâu", "Nhớ lâu"];
export async function wordBook({ shell }) {
  const { words } = await api("words");
  if (!words.length) return shell(html`<h1>Sổ từ</h1><div class="empty">${shape("card")}<h2>Sổ từ còn trống</h2><p>Học xong bài từ vựng đầu tiên, từ mới sẽ tự vào đây kèm nghĩa, phiên âm và cách đọc.</p><a class="btn" href="/hoc">Học bài mới</a></div>`);
  const groups = [["", "Tất cả", () => true], ["weak", "Cần ôn", (w) => w.box === 0], ["mid", "Đang nhớ", (w) => w.box > 0 && w.box < 4], ["long", "Nhớ lâu", (w) => w.box >= 4]];
  let now = "", q = "", max = 60;
  shell(html`<h1>Sổ từ</h1><p class="lead">${words.length} từ bạn đã gặp. Bấm loa để nghe lại.</p><div class="book"><input type="search" placeholder="Tìm từ hoặc nghĩa" aria-label="Tìm trong sổ từ"><div class="chips" role="radiogroup" aria-label="Lọc từ">${groups.map(([k, t, f]) => html`<button type="button" role="radio" data-k="${k}">${t} <small>${words.filter(f).length}</small></button>`)}</div></div><div class="wl"></div>`, "wide");
  const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
  const draw = () => {
    const f = groups.find((g) => g[0] === now)[2], k = plain(q.trim()), hit = words.filter((w) => f(w) && (!k || plain(w.en).includes(k) || plain(w.vi).includes(k)));
    $$("[data-k]").forEach((b) => b.setAttribute("aria-checked", b.dataset.k === now));
    $(".wl").innerHTML = hit.length ? html`<ul class="wlist">${hit.slice(0, max).map((w) => html`<li>${w.img ? html`<img src="/eed/img/${w.img}" alt="" loading="lazy" width="56" height="56">` : html`<i class="noimg" lang="en">${w.en[0]}</i>`}<span><b lang="en">${w.en}</b><small>${w.ipa}</small><span>${w.vi}</span></span><em class="lv${w.box}">${LEVEL[w.box]}</em>${spk(w.a, "Nghe " + w.en)}</li>`)}</ul>${hit.length > max && html`<p><button type="button" class="btn ghost" data-more>Xem thêm ${hit.length - max} từ</button></p>`}` : html`<p class="mut">Không có từ nào khớp.</p>`;
    const m = $("[data-more]"); if (m) m.onclick = () => { max += 120; draw(); };
  };
  $$("[data-k]").forEach((b) => (b.onclick = () => { now = b.dataset.k; max = 60; draw(); })); $(".book input").oninput = (e) => { q = e.target.value; max = 60; draw(); }; draw();
}
