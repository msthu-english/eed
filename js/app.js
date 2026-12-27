import { $, $$, BASE, api, bare, confetti, date, html, icon, mark, money, shape, shuffle, spk, stop, toast, unlock } from "./ui.js";
import { reviewSteps, start } from "./player.js";
import { GAMES, playGame } from "./games.js";
import { hostPage, joinPage, setupPage } from "./live.js";
import { dip, DIPS, dipOn, setDip } from "./dip.js";
import { dayStage, driveDay, nowScene } from "./ngay.js";
import { classPage, taskList, teachPage } from "./classes.js";
import { wordBook } from "./sotu.js";
import { dropDevice, forgotPage, parentPage, placePage, remindPage, reportPage } from "./cham.js";
import { THEMES, wear } from "./theme.js";
import { playCards } from "./the.js";
import { badges, BONUS, MAX_FREEZE } from "./thoiquen.js";

const app = $("#app"); let cfg, user, endLesson, stale = false, seen = "";
const go = (p, replace) => { history[replace ? "replaceState" : "pushState"](null, "", BASE + p); if (stale) return location.reload(); for (const a of $$(".shell nav a")) bare(a.getAttribute("href")) === p ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); route(); };
/** Nhận kết quả vừa lưu: cập nhật người dùng, báo thưởng nhiệm vụ và lượt giữ chuỗi. */
function gain(d, msg) {
  user = d.user; if (d.bonus) confetti(36, 50, 30);
  const s = [msg, d.bonus && `Xong nhiệm vụ hôm nay, +${d.bonus} điểm.`, d.saved && `Đã dùng ${d.saved} lượt giữ chuỗi, chuỗi còn nguyên ${user.streak} ngày.`].filter(Boolean).join(" "); if (s) toast(s);
}
const trackOf = (id) => cfg.tracks.find((t) => t.id === id);
const courseTitle = (id) => cfg.tracks.flatMap((t) => t.courses).find((c) => c.id === id)?.title;
const store = { get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* chế độ ẩn danh */ } } };

document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href^='/']"); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || a.target) return;
  e.preventDefault(); go(bare(a.getAttribute("href")));
});
addEventListener("popstate", route);
/** Gắn gửi biểu mẫu: khóa nút khi đang gửi, báo lỗi ngay dưới biểu mẫu. */
function onForm(form, fn) {
  form.onsubmit = async (e) => {
    e.preventDefault(); const b = $("button:not([type=button])", form), err = $(".err", form); b.disabled = true; err.textContent = "";
    try { await fn(Object.fromEntries(new FormData(form))); } catch (x) { err.textContent = x.message; } finally { b.disabled = false; }
  };
}

const NAV = [["/hoc", "home", "Học"], ["/choi", "game", "Trò chơi"], ["/on-tap", "review", "Ôn tập"], ["/so-tu", "book", "Sổ từ", "more"], ["/tien-do", "chart", "Tiến độ"], ["/lop", "group", "Lớp học", "more"], ["/theme", "palette", "Đổi theme", "more"], ["/tai-khoan", "gear", "Tài khoản"]];
function shell(body, cls = "") {
  const here = bare(location.pathname), items = user.role === "admin" ? [...NAV, ["/quan-tri", "shield", "Quản trị"]] : cfg.trial ? [...NAV.filter((x) => x[0] !== "/lop"), ...(cfg.admin ? [["/quan-tri", "shield", "Học viên", "more"]] : [])] : NAV;
  if (seen !== here) cls += " moi"; seen = here;
  app.innerHTML = html`<div class="shell" data-track="${user.track}"><nav aria-label="Menu chính"><a class="logo" href="/hoc"><img src="/eed/brand/logo-ngang.svg" alt="English Every Day" width="123" height="40"></a>
    ${items.map(([p, i, t, c]) => html`<a href="${p}" class="${c || ""}" ${here === p || (p === "/lop" && here.startsWith("/lop/")) ? 'aria-current=page' : ""}>${icon(i)}<span>${t}</span>${p === "/on-tap" && user.due > 0 && html`<em>${user.due > 99 ? "99+" : user.due}</em>`}</a>`)}
    ${!user.pro && html`<a class="up" href="/nang-cap">${icon("star")}<span>Mở Pro</span></a>`}</nav><main class="page ${cls}">${body}</main></div>`;
}
const foot = () => html`<footer class="site"><p>${cfg.business || "English Every Day"}${cfg.support && html` · Hỗ trợ: ${cfg.support}`}</p><p>${!cfg.trial && html`<a href="/dieu-khoan">Điều khoản</a> · `}<a href="/rieng-tu">Quyền riêng tư</a></p><p class="mut">TOEIC là nhãn hiệu của ETS. Ứng dụng này không do ETS thực hiện hay xác nhận.</p></footer>`;

// ---------- Trang giới thiệu
const DEMO = {
  work: { t: "Bạn gọi món ở nhà hàng. Câu nào lịch sự nhất?", o: ["I'd like a coffee, please.", "I want coffee now.", "Give me coffee."], e: "“I'd like… please” là mẫu gọi món chuẩn, dùng được ở mọi nơi." },
  toeic: { t: "The team worked ___ to finish the project on time.", o: ["efficiently", "efficient", "efficiency"], e: "Sau động từ “worked” cần trạng từ, nên chọn đuôi -ly." },
  kids: { t: "Đây là gì?", img: true, o: ["teddy bear", "truck", "kite"], e: "teddy bear = gấu bông" },
  school: { t: "Minh ___ late for school. He gets up very early.", o: ["is never", "never is", "does never"], e: "Trạng từ tần suất đứng sau động từ to be." },
};
let demo = "work";
const FIRST = { work: "w-greet-1", toeic: "t-office-words-1", kids: "k3-1-1", school: "s6-1-1" };
/** Bản học thử chưa cấp tài khoản nào thì không nhắc tới đăng nhập. */
const noLogin = () => cfg.trial && !cfg.accounts;
const landHead = () => html`<header><a class="logo" href="/"><img src="/eed/brand/logo-ngang.svg" alt="English Every Day" width="135" height="44"></a>${!noLogin() && html`<a class="btn ghost" href="/dang-nhap">Đăng nhập</a>`}</header>`;
function landing() {
  app.innerHTML = html`<div class="land" data-track="work">${landHead()}
    ${dayStage(html`${dip && html`<p class="wish">${icon("star")}<span>${dip.en} · ${dip.vi}</span></p>`}<h1>Học tiếng Anh đúng thứ bạn cần dùng</h1><p class="lead">Đi làm, thi TOEIC hay theo chương trình ở trường, mỗi người một lộ trình riêng.</p>
      <div class="go2"><a class="btn big" href="/hoc-thu">Học thử ngay</a><a class="btn big ghost" href="/dang-ky">${cfg.trial ? "Chọn lộ trình" : "Tạo tài khoản"}</a></div><p class="mut">Học thử không cần tài khoản</p>`, dip)}
    ${!cfg.trial && html`<section class="price"><h2>Học thử thoải mái, thích thì mở Pro</h2><div class="plans"><div class="plan"><h3>Miễn phí</h3><p class="amt">0đ</p><ul><li>Các Unit đầu của mọi lộ trình</li><li>Ôn từ vựng mỗi ngày</li><li>Sổ từ và chuỗi ngày học</li><li>Lớp học: giáo viên giao bài, xem kết quả</li></ul><a class="btn ghost" href="/dang-ky">Tạo tài khoản</a></div>
      <div class="plan main"><h3>Pro</h3><p class="amt">${money(cfg.plans.month.amount)}<small>/tháng</small></p><p>hoặc ${money(cfg.plans.year.amount)}/năm</p><ul><li>Mở toàn bộ Unit của cả 4 lộ trình</li><li>Đề thi thử có tính giờ</li><li>Không tự động gia hạn</li></ul><a class="btn" href="/dang-ky">Bắt đầu miễn phí</a></div></div></section>`}${foot()}</div>`;
  driveDay(app);
}
/** Học thử: chọn lộ trình trước, rồi mới hiện một câu thử của lộ trình đó. */
function tryPage() {
  const page = (body, track) => { app.innerHTML = html`<div class="land" data-track="${track}">${landHead()}<section class="hero trial">${body}</section></div>`; scrollTo(0, 0); };
  const pick = () => {
    page(html`<h1>Bạn học để làm gì?</h1><p class="lead">Chọn một lộ trình để thử.</p><div class="bento">${cfg.tracks.map((t) => html`<button type="button" class="path" data-t="${t.id}" data-track="${t.id}"><span><b>${t.name}</b><small>${t.desc}</small></span>${icon("next")}</button>`)}</div>`, "work");
    $$("[data-t]").forEach((b) => (b.onclick = () => { demo = b.dataset.t; ask(); }));
  };
  const ask = () => {
    const d = DEMO[demo], order = [...d.o.keys()].sort((a, b) => ((a + demo.length) % 3) - ((b + demo.length) % 3));
    page(html`<h1>Thử một câu</h1><div class="try"><div class="ask"><small>${trackOf(demo).name}</small>${d.img && html`<img src="/eed/img/teddy_bear.webp" alt="">`}<p>${d.t}</p></div><div class="ans"><div class="opts">${order.map((i) => html`<button type="button" class="opt" data-i="${i}">${d.o[i]}</button>`)}</div><p class="why" aria-live="polite">Chọn một đáp án.</p></div></div>
      <div class="go2"><a class="btn big" href="/bai/${FIRST[demo]}">Học thử bài đầu tiên</a><a class="btn big ghost" href="/choi/pop/${FIRST[demo].replace(/-1$/, "")}">Chơi thử trò chơi</a></div><p><button type="button" class="link" data-back>Chọn lộ trình khác</button></p>`, demo);
    $$(".opt").forEach((b) => (b.onclick = () => { $$(".opt").forEach((x) => { x.disabled = true; if (x.dataset.i === "0") x.classList.add("good"); }); if (b.dataset.i !== "0") b.classList.add("bad"); $(".why").textContent = d.e; }));
    $("[data-back]").onclick = pick;
  };
  pick();
}

// ---------- Tài khoản
const mine = () => (user ? cfg.tracks.filter((t) => user.tracks.includes(t.id)) : cfg.tracks);
const picker = (track, crs) => html`<fieldset class="tracks"><legend>Bạn học để làm gì?</legend>${mine().map((t) => html`<label><input type="radio" name="track" value="${t.id}" ${t.id === track ? "checked" : ""} required><span><b>${t.name}</b><small>${t.desc}</small></span></label>`)}</fieldset><label class="crs">Lớp hoặc khóa học<select name="course" data-now="${crs || ""}"></select></label>`;
function bindPicker(root) {
  const sel = $("[name=course]", root), fill = () => { const t = trackOf($("[name=track]:checked", root)?.value); sel.innerHTML = html`${(t?.courses || []).map((c) => html`<option value="${c.id}" ${c.id === sel.dataset.now ? "selected" : ""}>${c.title}</option>`)}`; $(".crs", root).hidden = !t || t.courses.length < 2; };
  $$("[name=track]", root).forEach((r) => (r.onchange = fill)); fill();
}
const authPage = (body) => { const n = nowScene(); app.innerHTML = html`${!dip && html`<div class="troi" aria-hidden="true"><i class="${n.k}"></i></div>`}<div class="auth ${dip ? "" : n.k}"><a class="logo" href="/"><img src="/eed/brand/logo-ngang.svg" alt="English Every Day" width="153" height="50"></a><p class="hi"><b lang="en">${dip ? dip.en + "!" : n.en}</b><span>${dip ? dip.vi : n.vi}</span></p>${body}</div>`; };
async function entered(u) {
  user = u; cfg.user = u; const p = store.get("pending"); store.set("pending", null);
  if (p) try { user = (await api(`lesson/${p.id}/complete`, p.r)).user; toast("Đã lưu bài bạn vừa học thử."); } catch { /* bài thử không lưu được thì học lại */ }
  go(store.get("lop") ? "/lop" : "/hoc", true);
}
function register() {
  const p = store.get("pending"), track = p?.track || demo;
  if (cfg.trial) { authPage(html`<form class="card"><h1>Chọn lộ trình</h1>${picker(track, p?.course)}<label>Tên của bạn (không bắt buộc)<input name="name" value="${cfg.name}" autocomplete="given-name" maxlength="60"></label><p class="mut">Tiến độ chỉ lưu trên máy này.</p><p class="err" role="alert"></p><button class="btn big">Bắt đầu học</button>${!cfg.ready && !noLogin() && html`<p>Đã có tài khoản? <a href="/dang-nhap">Đăng nhập</a></p>`}</form>`); bindPicker(app); return onForm($("form"), async (f) => entered((await api("register", f)).user)); }
  authPage(html`<form class="card"><h1>Tạo tài khoản</h1>${picker(track, p?.course)}<label>Tên của bạn<input name="name" autocomplete="name" maxlength="60" required></label><p class="mut kidnote">Người học dưới 16 tuổi: phụ huynh đăng ký bằng email của mình.</p><label>Email<input name="email" type="email" autocomplete="email" required></label><label>Mật khẩu (ít nhất 8 ký tự)<input name="password" type="password" autocomplete="new-password" minlength="8" required></label>
    <label class="tick"><input type="checkbox" name="agree" required><span>Tôi đồng ý với <a href="/dieu-khoan" target="_blank">điều khoản</a> và <a href="/rieng-tu" target="_blank">cách xử lý dữ liệu</a>.</span></label><p class="err" role="alert"></p><button class="btn big">Tạo tài khoản</button><p>Đã có tài khoản? <a href="/dang-nhap">Đăng nhập</a></p></form>`);
  bindPicker(app); onForm($("form"), async (f) => entered((await api("register", { ...f, agree: !!f.agree })).user));
}
function login() {
  if (cfg.trial) { authPage(html`<form class="card"><h1>${cfg.moi ? "Chào bạn đến học thử" : "Đăng nhập"}</h1>${cfg.moi && html`<p>Nhập mật khẩu trong lời mời để bắt đầu.</p>`}<label>Tên đăng nhập<input name="user" value="${cfg.moi || ""}" autocomplete="username" autocapitalize="none" spellcheck="false" required></label><label>Mật khẩu<input name="password" type="password" autocomplete="current-password" required></label><p class="err" role="alert"></p><button class="btn big">Đăng nhập</button><p class="mut">Quên mật khẩu? Hãy liên hệ người quản lý.</p><p>Chưa có tài khoản? <a href="/hoc-thu">Học thử ngay</a></p></form>`); return onForm($("form"), async (f) => { await api("login", f); cfg = await api("config"); user = cfg.user; go(user ? "/hoc" : "/dang-ky", true); }); }
  authPage(html`<form class="card"><h1>Đăng nhập</h1><label>Email<input name="email" type="email" autocomplete="email" required></label><label>Mật khẩu<input name="password" type="password" autocomplete="current-password" required></label><p class="err" role="alert"></p><button class="btn big">Đăng nhập</button><p>Chưa có tài khoản? <a href="/dang-ky">Tạo tài khoản</a></p>${cfg.mail ? html`<p><a href="/quen-mat-khau">Quên mật khẩu?</a></p>` : html`<p class="mut">Quên mật khẩu? ${cfg.support ? `Nhắn ${cfg.support} từ email đã đăng ký` : "Liên hệ người quản lý"} để nhận liên kết đặt lại.</p>`}</form>`);
  onForm($("form"), async (f) => entered((await api("login", f)).user));
}
function reset() {
  const token = new URLSearchParams(location.search).get("t");
  authPage(html`<form class="card"><h1>Đặt mật khẩu mới</h1><label>Mật khẩu mới (ít nhất 8 ký tự)<input name="password" type="password" autocomplete="new-password" minlength="8" required></label><p class="err" role="alert"></p><button class="btn big">Lưu mật khẩu</button></form>`);
  onForm($("form"), async (f) => entered((await api("reset", { ...f, token })).user));
}

// ---------- Trang học
async function home() {
  const [c, k] = await Promise.all([api("course/" + user.course), api("classes").catch(() => ({ tasks: [] }))]), T = trackOf(user.track), todo = { ...k, tasks: k.tasks.filter((t) => t.best == null) };
  const flat = c.units.flatMap((u) => u.lessons.map((l) => ({ ...l, u }))), open = (l) => l.u.free || user.pro;
  const from = Math.max(0, flat.findIndex((l) => l.u.id === c.start)), left = [...flat.slice(from), ...flat.slice(0, from)].filter((l) => !(l.id in c.done)), next = left.find(open) || left[0]; // đã kiểm tra đầu vào thì học từ Unit được gợi ý
  const at = from > 0 && flat[from].u, hint = cfg.trial ? html`<p class="mut trialnote">${cfg.full ? "Bạn đang mở đủ mọi Unit." : "Bản này có các Unit đầu của mỗi lộ trình."} Tiến độ chỉ lưu trên máy này.</p>` : at && !open(flat[from]) ? html`<section class="card hint"><p>Theo bài kiểm tra đầu vào, bạn hợp với <b>Unit ${at.no}: ${at.title}</b>. Unit này thuộc gói Pro.</p><a class="btn ghost" href="/nang-cap">Xem gói Pro</a></section>` : !c.start && !flat.some((l) => l.id in c.done) ? html`<section class="card hint"><p><b>Đã biết một ít tiếng Anh?</b> Kiểm tra khoảng 5 phút để biết nên học ${T.courses[0].cefr ? "level nào" : "từ Unit nào"}.</p><a class="btn ghost" href="/dau-vao">Kiểm tra đầu vào</a></section>` : "";
  const pc = Math.min(100, Math.round((user.today / user.goal) * 100)), learned = flat.filter((l) => l.id in c.done).length; let sec;
  shell(html`<div class="home"><header class="top">${dip && html`<p class="wish">${icon("star")}<span>${dip.en}!</span></p>`}<h1>Chào ${user.name}</h1>${cfg.trial && cfg.accounts && (cfg.ready ? html`<p class="vao">${icon("check")}<span>Đã đăng nhập: <b>${cfg.name}</b>${cfg.full ? ", mở đủ mọi Unit" : ""}${cfg.han > 0 && `, dùng đến ${date(cfg.han)}`}</span></p>` : html`<p class="vao"><span>Bạn đang học thử, chưa đăng nhập.</span><a class="btn" href="/dang-nhap">Đăng nhập</a></p>`)}<p class="mut swap">${mine().length > 1 ? html`<select class="grade" data-track-pick aria-label="Đổi lộ trình">${mine().map((t) => html`<option value="${t.id}" ${t.id === T.id ? "selected" : ""}>${t.name}</option>`)}</select>` : T.name}${T.courses.length > 1 && !T.courses[0].cefr && html`<select class="grade" data-course-pick aria-label="Đổi lớp">${T.courses.map((x) => html`<option value="${x.id}" ${x.id === c.id ? "selected" : ""}>${x.title}</option>`)}</select>`}</p>${T.courses[0].cefr && T.courses.length > 1 && html`<div class="levels" role="group" aria-label="Chọn level">${T.courses.map((x) => { const [a, b] = x.title.split(" · "); return html`<button type="button" data-lv="${x.id}" aria-pressed="${x.id === c.id ? "true" : "false"}"><small>${a} · ${x.cefr}</small><b>${b}</b></button>`; })}</div><p class="mut lvd">${T.courses.find((x) => x.id === c.id).desc}</p>`}${todo.tasks.length > 0 && html`<h2>Bài được giao</h2>${taskList({ ...todo, tasks: todo.tasks.slice(0, 3) }, user.pro)}${todo.tasks.length > 3 && html`<p><a href="/lop">Xem cả ${todo.tasks.length} bài</a></p>`}`}</header>
    <aside class="rail"><div class="goal"><span class="ring" style="--p:${pc}" role="img" aria-label="Hôm nay ${user.today} trên ${user.goal} điểm"><b>${user.today}</b></span><p><b>Mục tiêu hôm nay</b><small>${user.today >= user.goal ? "Đã đạt" : `Còn ${user.goal - user.today} điểm`}</small></p></div>
      <div class="nv"><p><b>Nhiệm vụ hôm nay</b><small>${user.bonus ? `Đã nhận +${BONUS}` : `+${BONUS} điểm`}</small></p><ul>${user.quests.map((q) => html`<li class="${q.n >= q.of ? "xong" : ""}"><i>${q.n >= q.of && icon("check")}</i><span>${q.t}</span>${q.of > 1 && html`<small>${q.n}/${q.of}</small>`}</li>`)}</ul></div>
      <p class="line"><span>${icon("fire")} Chuỗi ngày học</span><b>${user.streak}</b></p><p class="line" title="Lỡ một ngày thì tự dùng một lượt để giữ chuỗi. Cứ 7 ngày liền được thêm một lượt, tối đa ${MAX_FREEZE}."><span>${icon("shield")} Lượt giữ chuỗi</span><b>${user.freeze}/${MAX_FREEZE}</b></p><p class="line"><span>${icon("check")} Bài đã học</span><b>${learned}/${flat.length}</b></p>${!cfg.trial && html`<p class="line"><span>${icon("bell")} Nhắc học</span><a href="/nhac-hoc">${user.remind || "Đặt giờ"}</a></p>`}${user.due > 0 && html`<a class="btn ghost" href="/on-tap">Ôn ${user.due} từ đến hạn</a>`}</aside>
    ${next ? html`<a class="next" href="${open(next) ? "/bai/" + next.id : "/nang-cap"}"><div><small>${!learned ? "Bắt đầu với" : "Học tiếp"}</small><h2>${next.title}</h2><p>${next.u.title}</p><span class="btn white">${open(next) ? "Vào học" : "Mở Pro để học tiếp"}</span></div>${mark(next.u.no)}</a>` : html`<div class="next done"><div><h2>Bạn đã học hết ${c.title}</h2><p>Hãy ôn tập hoặc chọn lớp tiếp theo.</p></div>${mark("100%")}</div>`}${hint}
    ${next && open(next) && html`<section class="play"><h2>Chơi với Unit ${next.u.no}</h2><div class="tiles5">${Object.keys(GAMES).map((g) => tile(g, next.u.id, c.games[next.u.id]?.[g]))}</div></section>`}
    <div class="units">${c.units.map((u) => { const n = u.lessons.filter((l) => l.id in c.done).length, all = n === u.lessons.length, lock = !u.free && !user.pro, head = u.section && u.section.title !== sec && (sec = u.section.title) ? html`<div class="sec"><h2>${u.section.title}</h2><p class="mut">${u.section.desc}</p></div>` : "";
      return html`${head}<details class="unit ${all ? "all" : ""} ${lock ? "lock" : ""}" ${next?.u === u ? "open" : ""}><summary><span class="no">${all ? icon("check") : u.no}</span><span class="tt"><b>${u.title}</b>${!u.section && html`<small>${u.sub}</small>`}</span><span class="cnt">${lock ? icon("lock") : html`<i class="mini"><i style="width:${(n / u.lessons.length) * 100}%"></i></i>${n}/${u.lessons.length}`}</span>${icon("down")}</summary>
        <div class="lessons">${u.lessons.map((l) => html`<a href="${lock ? "/nang-cap" : "/bai/" + l.id}" class="${l.id in c.done ? "did" : ""} ${l.id === next?.id ? "now" : ""}"><span class="k t-${l.kind}">${icon(l.kind)}</span><span>${l.title}</span><small>${lock ? icon("lock") : l.id in c.done ? `${c.done[l.id]}%` : ""}</small></a>`)}${!lock && html`<a class="playit" href="/tong-hop?u=${u.id}"><span class="k">${icon("book")}</span><span>Tổng hợp Unit này</span></a><a class="playit" href="/choi?u=${u.id}"><span class="k">${icon("game")}</span><span>Chơi với Unit này</span></a>`}</div></details>`; })}</div></div>`);
  const KEY = "lop:" + user.id, last = { ...store.get(KEY), [T.id]: c.id }; store.set(KEY, last); // nhớ lớp đang học của từng lộ trình
  const move = async (track, course) => { try { user = (await api("me", { track, course }, "PATCH")).user; } catch (e) { toast(e.message); } route(); };
  const g = $("[data-course-pick]"), tp = $("[data-track-pick]"); if (g) g.onchange = () => move(T.id, g.value);
  $$("[data-lv]").forEach((b) => (b.onclick = () => b.dataset.lv !== c.id && move(T.id, b.dataset.lv)));
  if (tp) tp.onchange = () => { const cs = trackOf(tp.value).courses; move(tp.value, (cs.find((x) => x.id === last[tp.value]) || cs[0]).id); };
}
async function lessonPage(id) {
  let l; try { l = await api("lesson/" + id); } catch (e) { if (e.code === "pro") return go(user ? "/nang-cap" : "/dang-ky", true); throw e; }
  document.title = `${l.title} · English Every Day`; app.dataset.track = l.track;
  const KEY = `do:${user?.id || 0}`, sig = `${l.steps.length}:${JSON.stringify(l.steps).length}`, box = store.get(KEY) || {}, had = !l.minutes && box[id]?.sig === sig ? box[id] : null;
  const onSave = (s) => { const b = store.get(KEY) || {}; delete b[id]; if (s) b[id] = { ...s, sig }; store.set(KEY, Object.fromEntries(Object.entries(b).slice(-8))); };
  const run = (resume) => { endLesson = start(app, { resume, onSave, title: l.title, steps: l.steps, letters: l.letters, minutes: l.minutes, quick: l.track === "kids", onExit: () => go(user ? "/hoc" : "/hoc-thu"), onDone: async (r) => {
    endLesson = null; const body = { right: r.right, total: r.total, seconds: r.seconds, wrong: r.wrong };
    if (!user) store.set("pending", { id, track: l.track, course: l.course, r: body });
    const score = r.total ? Math.round((r.right / r.total) * 100) : 100, mood = score >= 90 ? "Rất tốt" : score >= 60 ? "Khá ổn" : "Cần ôn thêm"; if (score >= 90) confetti(50, 50, 30);
    const view = (extra, cta) => { app.innerHTML = html`<div class="result" data-track="${l.track}"><div class="score" style="--p:${score}"><b>${r.total ? score + "%" : "Xong"}</b></div><h1>${r.total ? mood : "Bạn đã học xong"}</h1><p>${l.unit}: ${l.title}${r.total > 0 && ` · đúng ${r.right}/${r.total}`}</p>${extra}${r.wrong.length > 0 && html`<div class="wrongs"><h2>Từ cần ôn lại</h2><p lang="en">${r.wrong.join(", ")}</p></div>`}<div class="acts">${cta}</div></div>`; };
    if (!user) return view(html`<p>${cfg.trial ? "Chọn lộ trình để lưu bài này và học tiếp." : "Tạo tài khoản để lưu bài này và học tiếp."}</p>`, html`<a class="btn big" href="/dang-ky">Lưu và học tiếp</a><a class="btn ghost" href="/">Để sau</a>`);
    const save = async () => {
      try {
        const [d, c] = await Promise.all([api(`lesson/${id}/complete`, body), api("course/" + l.course)]); gain(d);
        const f = c.units.flatMap((u) => u.lessons.map((x) => ({ ...x, free: u.free }))), n = f[f.findIndex((x) => x.id === id) + 1];
        view(html`<p class="gain">+${d.xp} điểm · chuỗi ${user.streak} ngày</p>`, html`${n && html`<a class="btn big" href="${n.free || user.pro ? "/bai/" + n.id : "/nang-cap"}">${n.free || user.pro ? `Bài tiếp: ${n.title}` : "Mở Pro để học tiếp"}</a>`}<a class="btn ghost" href="/hoc">Về trang học</a>`);
      } catch (e) { view(html`<p class="err">Chưa lưu được kết quả. ${e.message}</p>`, html`<button type="button" class="btn big" data-again>Lưu lại</button><a class="btn ghost" href="/hoc">Về trang học</a>`); $("[data-again]").onclick = save; }
    };
    view(html`<p class="mut">Đang lưu…</p>`, ""); await save();
  } }); };
  if (!had) return run();
  app.innerHTML = html`<div class="result" data-track="${l.track}"><h1>${l.title}</h1><p>${l.unit}. Lần trước bạn dừng ở câu ${had.at + 1}/${had.q.length}.</p><div class="acts"><button type="button" class="btn big" data-r>Học tiếp từ câu ${had.at + 1}</button><button type="button" class="btn ghost" data-n>Làm lại từ đầu</button><a class="btn ghost" href="/hoc">Về trang học</a></div></div>`;
  $("[data-r]").onclick = () => run(had); $("[data-n]").onclick = () => { onSave(null); run(); };
}
// ---------- Trò chơi
const tile = (g, unit, best, how) => html`<a class="gtile g-${g}" href="/choi/${g}/${unit}"><b>${GAMES[g].name}</b><small>${best ? `Kỷ lục ${best}` : "Chưa chơi"}</small>${how && html`<p>${GAMES[g].how}</p>`}${shape(GAMES[g].obj)}</a>`;
async function arcade() {
  const c = await api("course/" + user.course), can = (u) => u.free || user.pro, want = new URLSearchParams(location.search).get("u");
  const now = c.units.find((u) => u.id === want && can(u)) || c.units.find((u) => can(u) && u.lessons.some((l) => !(l.id in c.done))) || c.units[0];
  const draw = (u) => { $(".tiles5").innerHTML = html`${Object.keys(GAMES).map((g) => tile(g, u.id, c.games[u.id]?.[g], true))}`; };
  shell(html`<h1>Trò chơi</h1><p class="lead">Chơi bằng chính từ và câu trong bài. Từ nào sai sẽ quay lại phần Ôn tập.</p><label class="pickunit">Chơi với <select>${c.units.map((u) => html`<option value="${u.id}" ${u === now ? "selected" : ""} ${can(u) ? "" : "disabled"}>${u.section?.title === "Đề thi thử" ? "Ôn thi" : `Unit ${u.no}`}: ${u.title}${can(u) ? "" : " (Pro)"}</option>`)}</select></label><div class="tiles5 big"></div>${!cfg.trial && html`<section class="class"><div><h2>Thi đua cả lớp</h2><p>Mở phòng trên màn hình lớn, học sinh quét mã QR bằng điện thoại rồi cùng chơi. Bảng xếp hạng chạy trực tiếp.</p></div><div class="acts2"><a class="btn big" href="/thi-dua?u=${now.id}" data-make>Tạo phòng</a><a class="btn big ghost" href="/thi">Nhập mã phòng</a></div></section>`}`, "wide");
  draw(now); $(".pickunit select").onchange = (e) => { history.replaceState(null, "", BASE + "/choi?u=" + e.target.value); const mk = $("[data-make]"); if (mk) mk.href = "/thi-dua?u=" + e.target.value; draw(c.units.find((u) => u.id === e.target.value)); };
}
async function gamePage(g, unit) {
  let p; try { p = await api("game/" + unit); } catch (e) { if (e.code === "pro") return go(user ? "/nang-cap" : "/dang-ky", true); throw e; }
  document.title = `${GAMES[g].name} · English Every Day`; app.dataset.track = p.track; const back = () => go(user ? "/choi?u=" + unit : "/");
  const open = () => { endLesson = playGame(app, g, { ...p, kid: p.track === "kids" }, { onExit: back, onDone: async (r) => {
    endLesson = null; if (r.win) confetti(36, 50, 30); const others = shuffle(Object.keys(GAMES).filter((x) => x !== g)).slice(0, 2);
    const view = (extra, cta = "") => { app.innerHTML = html`<div class="result gres" data-track="${p.track}">${shape(r.win ? "star" : GAMES[g].obj, "top")}<h1>${r.text || (r.win ? "Hoàn thành" : "Hết lượt rồi")}</h1><p class="big">${r.score}<small> điểm</small></p>${extra}${r.wrong.length > 0 && html`<div class="wrongs"><h2>Từ cần nhớ lại</h2><p lang="en">${r.wrong.join(", ")}</p></div>`}<div class="acts">${cta}<button type="button" class="btn big" data-again>Chơi lại</button>${others.map((x) => html`<a class="btn ghost" href="/choi/${x}/${unit}">Chơi ${GAMES[x].name}</a>`)}<a class="btn ghost" href="${user ? "/choi?u=" + unit : "/"}">${user ? "Chọn trò khác" : "Về trang đầu"}</a></div></div>`; $("[data-again]").onclick = open; };
    if (!user) return view(html`<p>${cfg.trial ? "Chọn lộ trình để lưu kỷ lục." : "Tạo tài khoản để lưu kỷ lục và chơi với mọi Unit."}</p>`, html`<a class="btn big" href="/dang-ky">${cfg.trial ? "Vào học" : "Tạo tài khoản"}</a>`);
    try { const d = await api("game/" + unit, { game: g, score: r.score, right: r.right, seconds: r.seconds, wrong: r.wrong }); gain(d); view(html`<p class="gain">${d.record && r.score > 0 ? "Kỷ lục mới" : `Kỷ lục ${d.best}`} · ${d.xp ? `+${d.xp} điểm học` : !r.right ? "chưa có điểm học" : "đã đủ điểm học từ trò chơi hôm nay"}</p>`); }
    catch (e) { view(html`<p class="err">Chưa lưu được kỷ lục. ${e.message}</p>`); }
  } }); }; open();
}
/** Biểu đồ số từ đến hạn trong 7 ngày tới (cột đầu là hôm nay, gồm cả từ quá hạn). */
const WD = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
function ahead(next, today) {
  const wd = new Date(today + "T00:00Z").getUTCDay(), name = (i) => (i ? (i === 1 ? "ngày mai" : ["Chủ nhật", "thứ Hai", "thứ Ba", "thứ Tư", "thứ Năm", "thứ Sáu", "thứ Bảy"][(wd + i) % 7]) : "hôm nay"), sum = next.reduce((a, b) => a + b, 0), top = next.indexOf(Math.max(...next));
  return html`<section class="card"><h2>Lịch ôn 7 ngày tới</h2><p class="mut">${sum ? `Tổng cộng ${sum} từ. Nhiều nhất là ${name(top)}, ${next[top]} từ, khoảng ${Math.max(1, Math.round(next[top] / 5))} phút.` : "Chưa có từ nào cần ôn trong 7 ngày tới."}</p>${sum > 0 && html`<div class="week plain sap">${next.map((n, i) => html`<div class="${n ? "hit" : ""}"><span>${n || ""}</span><i style="height:${(n / next[top]) * 100}%"></i><small>${i ? WD[(wd + i) % 7] : "Nay"}</small></div>`)}</div>`}</section>`;
}
async function review() {
  const mine = turn, s = user.xp || user.due || user.weak ? await api("me/stats").catch(() => null) : null; if (mine !== turn) return;
  const due = user.due > 0, weak = user.weak > 0, links = html`<p class="xem"><a href="/tong-hop">Tổng hợp theo Unit</a><a href="/so-tu">Mở sổ từ</a></p>`;
  const ways = (k) => html`<div class="go2 trai"><button type="button" class="btn big" data-run="${k}" data-kind="cards">Lật thẻ</button><button type="button" class="btn big ghost" data-run="${k}" data-kind="quiz">Làm bài tập</button></div>`, n = Math.min(user.due, 15);
  shell(html`<h1>Ôn tập</h1>${due ? html`<div class="empty">${shape("check")}<h2>${user.due} từ đến hạn</h2><p>Lượt này ôn ${n} từ, khoảng ${Math.max(1, Math.round(n / 5))} phút. Lật thẻ thì tự nhớ rồi tự chấm, làm bài tập thì chọn đáp án.</p>${ways("due")}</div>` : html`<div class="empty">${shape("check")}<h2>Hôm nay không có từ nào đến hạn</h2><p>Mỗi từ bạn học sẽ quay lại đây sau 1, 3, 7, 16 rồi 40 ngày, đúng lúc bạn sắp quên.</p><a class="btn" href="/hoc">Học bài mới</a></div>`}
    ${weak && html`<div class="empty"><h2>Từ hay sai (${user.weak})</h2><p>Luyện lại ngay, không cần chờ đến hạn. Nhớ được thì từ đó trở về lịch ôn bình thường.</p>${ways("weak")}</div>`}${s && ahead(s.next, s.week[6].day)}${links}`);
  const run = async (what, kind) => {
    const { items } = await api(what === "weak" ? "review/weak" : "review"); if (!items.length) return route();
    const back = () => go("/on-tap", true), save = async (results, seconds, good, total) => { endLesson = null; try { const d = await api("review", { results, seconds }); gain(d, `Đã ôn ${total} từ, nhớ ${good}.`); back(); } catch (e) { app.innerHTML = html`<div class="result"><h1>Chưa lưu được kết quả</h1><p class="err">${e.message}</p><button type="button" class="btn big">Lưu lại</button></div>`; $("button", app).onclick = () => save(results, seconds, good, total); } };
    endLesson = kind === "cards" ? playCards(app, { items, onExit: back, onHide: async (w, off) => { user = (await api("cards", { key: w.key, off })).user; }, onDone: (r) => save(r.results, r.seconds, r.good, r.results.length) })
      : start(app, { title: "Ôn tập", steps: reviewSteps(items), quick: user.track === "kids", onExit: back, onDone: (r) => save(r.log.map((x) => ({ key: x.s.key, ok: x.ok })), r.seconds, r.right, r.total) });
  };
  $$("[data-run]").forEach((b) => (b.onclick = async () => { unlock(); b.disabled = true; try { await run(b.dataset.run, b.dataset.kind); } catch (e) { toast(e.message); b.disabled = false; } }));
}
function themePage() {
  shell(html`<h1>Chọn theme</h1><p class="lead">Chọn bạn đồng hành bạn thích, cả app đổi màu theo.</p><div class="skins" role="radiogroup" aria-label="Theme">${[{ id: "", name: "Mặc định", mood: "Đổi theo dịp lễ" }, ...THEMES].map((t) => html`<button type="button" class="skin ${t.id && "th-" + t.id}" role="radio" aria-checked="${t.id === user.theme}" data-id="${t.id}">${t.id ? html`<img src="/eed/brand/nv/${t.id}.svg" alt="">` : html`<span class="none">${icon("star")}</span>`}<b>${t.name}</b><small>${t.mood}</small></button>`)}</div><p><a href="/hoc">Về trang học</a></p>`, "wide");
  $$(".skin").forEach((b) => (b.onclick = async () => { b.disabled = true; try { user = (await api("me", { theme: b.dataset.id }, "PATCH")).user; dress(); themePage(); $(`.skin[data-id="${user.theme}"]`).focus(); } catch (e) { toast(e.message); b.disabled = false; } }));
}
/** Tổng hợp từ vựng, mẫu câu, ngữ pháp của một Unit để xem lại nhanh. */
async function sumPage() {
  const c = await api("course/" + user.course), can = (u) => u.free || user.pro, want = new URLSearchParams(location.search).get("u"), mine = turn;
  const list = c.units.filter((u) => u.lessons.some((l) => l.kind !== "test")), now = list.find((u) => u.id === want && can(u)) || list.findLast((u) => can(u) && u.lessons.some((l) => l.id in c.done)) || list[0], s = await api("summary/" + now.id); if (mine !== turn) return;
  const weak = s.words.filter((w) => w.box === 0), gram = s.points.filter((p) => p.kind === "grammar"), pat = s.points.filter((p) => p.kind !== "grammar");
  const points = (t, ps) => ps.length > 0 && html`<section><h2>${t}</h2>${ps.map((p) => html`<div class="card point"><h3>${p.title}</h3><div class="pre">${p.body}</div>${p.ex.map(([en, vi, a]) => html`<div class="ex">${a && spk(a)}<div><p lang="en"><b>${en}</b></p>${vi && html`<p class="mut"><span class="hid">${vi}</span></p>`}</div></div>`)}</div>`)}</section>`;
  shell(html`<div class="sum"><h1>Tổng hợp kiến thức</h1><p class="lead">Xem lại từ vựng, mẫu câu và ngữ pháp của cả Unit trên một trang.</p><div class="bar2"><label>Unit<select data-u>${list.map((u) => html`<option value="${u.id}" ${u === now ? "selected" : ""} ${can(u) ? "" : "disabled"}>Unit ${u.no}: ${u.title}${can(u) ? "" : " (Pro)"}</option>`)}</select></label><button type="button" class="btn ghost" data-hide aria-pressed="false">Che nghĩa</button>${weak.length > 0 && html`<button type="button" class="btn ghost" data-weak aria-pressed="false">Chỉ từ hay sai (${weak.length})</button>`}<button type="button" class="btn ghost" data-print>In ra giấy</button></div>
    ${s.words.length > 0 && html`<section><h2>Từ vựng (${s.words.length})</h2><ul class="vocab">${s.words.map((w) => html`<li class="${w.box === 0 ? "weak" : ""}">${spk(w.a, "Nghe " + w.en)}${w.img && html`<img src="/eed/img/${w.img}" alt="" loading="lazy">`}<div><b lang="en">${w.en}</b> ${w.box === 0 && html`<em>Cần ôn</em>`}<small>${w.ipa}</small><span class="hid">${w.vi}</span></div></li>`)}</ul></section>`}${points("Mẫu câu và mẹo", pat)}${points("Ngữ pháp", gram)}
    <div class="go2"><a class="btn big" href="/choi?u=${s.id}">Chơi với Unit này</a><a class="btn big ghost" href="/on-tap">Ôn từ đến hạn</a></div></div>`, "wide");
  const r = $(".sum"), tog = (b, fn) => { if (b) b.onclick = () => { const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", on); fn(on, b); }; };
  $("[data-u]").onchange = (e) => go("/tong-hop?u=" + e.target.value, true); $("[data-print]").onclick = () => print();
  tog($("[data-hide]"), (on, b) => { r.classList.toggle("hide", on); b.textContent = on ? "Hiện nghĩa" : "Che nghĩa"; $$(".hid", r).forEach((x) => x.classList.remove("see")); });
  tog($("[data-weak]"), (on, b) => { $$(".vocab li:not(.weak)", r).forEach((x) => (x.hidden = on)); b.textContent = on ? "Hiện tất cả từ" : `Chỉ từ hay sai (${weak.length})`; });
  r.addEventListener("click", (e) => { if (r.classList.contains("hide")) e.target.closest(".hid")?.classList.toggle("see"); });
}
async function stats() {
  const s = await api("me/stats"), max = Math.max(user.goal, ...s.week.map((d) => d.xp)), D = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  shell(html`<h1>Tiến độ</h1><div class="nums"><div><b>${user.streak}</b><span>ngày liên tiếp</span></div><div><b>${s.lessons}</b><span>bài đã học</span></div><div><b>${s.words.n}</b><span>từ đã gặp, ${s.words.known} từ nhớ lâu</span></div><div><b>${s.minutes}</b><span>phút học</span></div></div>
    <section class="card"><h2>Điểm 7 ngày qua</h2><div class="week" style="--g:${user.goal / max}">${s.week.map((d, i) => html`<div class="${d.xp >= user.goal ? "hit" : ""}"><span>${d.xp || ""}</span><i style="height:${(d.xp / max) * 100}%"></i><small>${i === 6 ? "Nay" : D[new Date(d.day + "T00:00Z").getUTCDay()]}</small></div>`)}</div><p class="mut">Đường kẻ là mục tiêu ${user.goal} điểm mỗi ngày.</p></section>
    ${ahead(s.next, s.week[6].day)}
    <section class="card huy"><h2>Huy hiệu</h2>${badges({ best: s.best, lessons: s.lessons, known: s.words.known }).map((b) => html`<div class="hh"><div class="ten"><b>${b.name}</b><small>${b.next ? `${b.n}/${b.next} ${b.unit}` : `${b.n} ${b.unit}, đã đủ mốc`}</small></div><ol>${b.steps.map((x, i) => html`<li class="${i < b.got ? "co" : ""}" aria-label="${x} ${b.unit}${i < b.got ? ", đã đạt" : ""}">${icon(b.icon)}<span>${x}</span></li>`)}</ol><i class="mini"><i style="width:${b.p}%"></i></i></div>`)}<p class="mut">Lỡ một ngày, app tự dùng một lượt giữ chuỗi (bạn đang có ${user.freeze}). Cứ 7 ngày liền được thêm một lượt, tối đa ${MAX_FREEZE}.</p></section>${!cfg.trial && html`<section class="card hint"><p><b>Báo cáo tuần</b><br>Xem ngày học, bài đã học, từ cần ôn, và gửi cho phụ huynh.</p><a class="btn ghost" href="/bao-cao">Mở báo cáo</a></section>`}`, "wide");
}
/** Bản dùng thử: không có tài khoản nên chỉ có lộ trình, theme và xóa dữ liệu trên máy. */
function trialAccount() {
  shell(html`<h1>Cài đặt</h1><div class="cols"><section class="card row"><div><h2>${cfg.name || user.name}</h2><p>${cfg.full && "Tài khoản xem được tất cả Unit. "}Tiến độ chỉ lưu trong trình duyệt của máy này, không gửi đi đâu.</p></div>${cfg.ready ? html`<button type="button" class="btn ghost" data-out>Đăng xuất</button>` : !noLogin() && html`<a class="btn ghost" href="/dang-nhap">Đăng nhập</a>`}</section>${cfg.admin && html`<section class="card row"><div><h2>Học viên</h2><p>Tạo tài khoản học thử và gửi link mời.</p></div><a class="btn" href="/quan-tri">Mở</a></section>`}<form class="card tall" id="f1"><h2>Lộ trình học</h2>${picker(user.track, user.course)}<label>Tên<input name="name" value="${user.name}" maxlength="60" required></label><label>Mục tiêu mỗi ngày<select name="goal">${[[15, "Nhẹ nhàng, 1 bài"], [30, "Đều đặn, 2 bài"], [50, "Nghiêm túc, 3 bài"], [100, "Tăng tốc, 5 bài trở lên"]].map(([v, t]) => html`<option value="${v}" ${v === user.goal ? "selected" : ""}>${t}</option>`)}</select></label><p class="err" role="alert"></p><button class="btn">Lưu thay đổi</button></form>
    <section class="card row"><div><h2>Theme</h2><p>${THEMES.find((t) => t.id === user.theme)?.name || "Mặc định, đổi theo dịp lễ"}.</p></div><a class="btn ghost" href="/theme">Đổi theme</a></section><section class="card row"><div><h2>Xóa dữ liệu</h2><p>Xóa toàn bộ tiến độ trên máy này.</p></div><button type="button" class="btn red" data-wipe>Xóa</button></section></div>${foot()}`, "wide");
  bindPicker($("#f1")); onForm($("#f1"), async (f) => { user = (await api("me", { ...f, goal: +f.goal }, "PATCH")).user; toast("Đã lưu thay đổi."); trialAccount(); });
  if (cfg.ready) $("[data-out]").onclick = async () => { await api("logout", {}); cfg = await api("config"); user = cfg.user; go("/", true); };
  $("[data-wipe]").onclick = async () => { if (!confirm("Xóa toàn bộ tiến độ trên máy này? Không khôi phục được.")) return; await api("me/delete", {}); for (const k of ["do:" + user.id, "lop:" + user.id, "pending"]) store.set(k, null); user = null; cfg.user = null; go("/dang-ky", true); };
}
function account() {
  if (cfg.trial) return trialAccount();
  shell(html`<h1>Tài khoản</h1><div class="cols"><section class="card row"><div><h2>${user.pro ? "Gói Pro" : "Gói miễn phí"}</h2><p>${user.role === "admin" ? "Tài khoản quản trị, mở toàn bộ bài học." : user.pro ? `Dùng đến hết ngày ${date(user.proUntil)}.` : "Bạn đang học được các Unit đầu của mỗi lộ trình."}</p></div>${user.role !== "admin" && html`<a class="btn" href="/nang-cap">${user.pro ? "Gia hạn" : "Mở Pro"}</a>`}</section>
    <form class="card tall" id="f1"><h2>Lộ trình học</h2>${picker(user.track, user.course)}<label>Tên<input name="name" value="${user.name}" maxlength="60" required></label><label>Mục tiêu mỗi ngày<select name="goal">${[[15, "Nhẹ nhàng, 1 bài"], [30, "Đều đặn, 2 bài"], [50, "Nghiêm túc, 3 bài"], [100, "Tăng tốc, 5 bài trở lên"]].map(([v, t]) => html`<option value="${v}" ${v === user.goal ? "selected" : ""}>${t}</option>`)}</select></label><p class="err" role="alert"></p><button class="btn">Lưu thay đổi</button></form>
    <form class="card" id="f2"><h2>Đổi mật khẩu</h2><label>Mật khẩu hiện tại<input name="old" type="password" autocomplete="current-password" required></label><label>Mật khẩu mới (ít nhất 8 ký tự)<input name="password" type="password" autocomplete="new-password" minlength="8" required></label><p class="err" role="alert"></p><button class="btn ghost">Đổi mật khẩu</button></form>
    <section class="card row"><div><h2>Theme</h2><p>${THEMES.find((t) => t.id === user.theme)?.name || "Mặc định, đổi theo dịp lễ"}.</p></div><a class="btn ghost" href="/theme">Đổi theme</a></section>
    <section class="card row"><div><h2>Kiểm tra đầu vào</h2><p>Tìm Unit nên bắt đầu trong ${courseTitle(user.course)}.</p></div><a class="btn ghost" href="/dau-vao">Làm bài</a></section>
    <section class="card row"><div><h2>Nhắc học</h2><p>${user.remind ? `Đang nhắc lúc ${user.remind} mỗi ngày.` : "Báo một lần mỗi ngày vào giờ bạn chọn."}</p></div><a class="btn ghost" href="/nhac-hoc">${user.remind ? "Đổi giờ" : "Đặt giờ"}</a></section>
    <section class="card row"><div><h2>Báo cáo tuần</h2><p>Gửi kết quả học cho phụ huynh xem.</p></div><a class="btn ghost" href="/bao-cao">Mở báo cáo</a></section>
    <section class="card row"><div><h2>Lớp học</h2><p>Vào lớp bằng mã, hoặc tạo lớp để giao bài cho học sinh.</p></div><a class="btn ghost" href="/lop">Mở lớp học</a></section>
    <section class="card"><p class="mut">${user.email}</p><button type="button" class="btn ghost" data-out>Đăng xuất</button></section>
    <details class="card"><summary>Xóa tài khoản</summary><form id="f3"><p>Toàn bộ tiến độ và thời hạn Pro còn lại sẽ mất, không khôi phục được.</p><label>Nhập mật khẩu để xác nhận<input name="password" type="password" autocomplete="current-password" required></label><p class="err" role="alert"></p><button class="btn red">Xóa tài khoản</button></form></details></div>${foot()}`, "wide");
  bindPicker($("#f1"));
  onForm($("#f1"), async (f) => { user = (await api("me", { ...f, goal: +f.goal }, "PATCH")).user; toast("Đã lưu thay đổi."); account(); });
  onForm($("#f2"), async (f) => { await api("me/password", f); toast("Đã đổi mật khẩu. Các thiết bị khác đã bị đăng xuất."); account(); });
  const bye = () => { user = null; cfg.user = null; navigator.serviceWorker?.controller?.postMessage("logout"); go("/", true); };
  onForm($("#f3"), async (f) => { await api("me/delete", f); toast("Đã xóa tài khoản."); bye(); });
  $("[data-out]").onclick = async () => { try { await dropDevice(); await api("logout", {}); bye(); } catch (e) { toast(e.message); } };
}
async function upgrade() {
  const y = cfg.plans.year, m = cfg.plans.month;
  shell(html`<h1>Mở Pro</h1><p class="lead">Học toàn bộ Unit của cả 4 lộ trình: người đi làm, TOEIC, lớp 1 đến lớp 12.</p><div class="plans"><div class="plan main"><h3>${y.name}</h3><p class="amt">${money(y.amount)}</p><p>Khoảng ${money(Math.round(y.amount / 12000) * 1000)}/tháng</p><button type="button" class="btn" data-p="year">Chọn gói năm</button></div><div class="plan"><h3>${m.name}</h3><p class="amt">${money(m.amount)}</p><p>Hợp để học thử hoặc ôn gấp</p><button type="button" class="btn ghost" data-p="month">Chọn gói tháng</button></div></div><p class="mut">Trả một lần, không tự động gia hạn. Mua thêm khi còn hạn thì được cộng dồn.</p><div id="pay"></div>`);
  $$("[data-p]").forEach((b) => (b.onclick = async () => {
    b.disabled = true;
    try {
      const o = await api("orders", { plan: b.dataset.p }), box = $("#pay");
      box.innerHTML = html`<section class="card pay"><h2>Chuyển khoản ${money(o.amount)}</h2>${o.bank ? html`<div class="row top">${o.qr && html`<img class="qr" src="${o.qr}" alt="Mã QR chuyển khoản" width="220" height="220">`}<dl><dt>Ngân hàng</dt><dd>${o.bank.id}</dd><dt>Số tài khoản</dt><dd>${o.bank.account}</dd><dt>Chủ tài khoản</dt><dd>${o.bank.name}</dd><dt>Số tiền</dt><dd>${money(o.amount)}</dd><dt>Nội dung</dt><dd class="code">${o.code}</dd></dl></div><p>Ghi đúng nội dung <b>${o.code}</b>. Trang này tự cập nhật khi nhận được tiền.</p><p class="mut wait">Đang chờ thanh toán…</p>` : html`<p>Cổng nhận tiền chưa mở. ${cfg.support ? html`Nhắn <b>${cfg.support}</b> kèm mã đơn <b class="code">${o.code}</b> để được hướng dẫn.` : html`Mã đơn của bạn là <b class="code">${o.code}</b>.`}</p>`}</section>`;
      box.scrollIntoView({ behavior: "smooth", block: "nearest" });
      clearInterval(upgrade.t); upgrade.t = setInterval(async () => { if (!box.isConnected) return clearInterval(upgrade.t); try { const s = await api("orders/" + o.id); if (s.status === "paid") { clearInterval(upgrade.t); user = s.user; toast("Đã nhận tiền. Pro đã mở."); go("/hoc"); } } catch { /* thử lại ở nhịp sau */ } }, 5000);
    } catch (e) { toast(e.message); } finally { b.disabled = false; }
  }));
}
async function adminPage(q = "") {
  const d = await api("admin?q=" + encodeURIComponent(q)), s = d.stats, s2 = d.care;
  shell(html`<h1>Quản trị</h1><div class="nums"><div><b>${s.users}</b><span>tài khoản, ${s.new7} mới trong 7 ngày</span></div><div><b>${s.active}</b><span>người học hôm nay</span></div><div><b>${s.pro}</b><span>đang dùng Pro</span></div><div><b>${money(s.revenue)}</b><span>doanh thu 30 ngày</span></div></div>
    <p class="mut">${d.tracks.map((t) => `${trackOf(t.track)?.name}: ${t.n}`).join(" · ")}</p>
    <section class="card"><h2>Đơn hàng</h2>${d.orders.length ? html`<div class="scroll"><table><tr><th>Mã</th><th>Khách</th><th>Gói</th><th>Số tiền</th><th>Ngày tạo</th><th></th></tr>${d.orders.map((o) => html`<tr><td class="code">${o.code}</td><td>${o.email || "Đã xóa"}</td><td>${cfg.plans[o.plan]?.name}</td><td>${money(o.amount)}</td><td>${date(o.created)}</td><td>${o.status === "paid" ? "Đã trả" : html`<button type="button" class="btn small" data-ok="${o.id}" data-c="${o.code}">Duyệt</button>`}</td></tr>`)}</table></div>` : html`<p class="mut">Chưa có đơn nào.</p>`}</section>
    <section class="card"><h2>Vận hành</h2><ul class="ops"><li>Sao lưu: ${s2.backup.last ? `bản mới nhất ${date(s2.backup.last)}, đang giữ ${s2.backup.n} bản` : "chưa có bản nào"}</li><li>Gửi email: ${s2.mail ? (s2.sent ? (s2.sent.ok ? "lần gần nhất gửi được" : `lần gần nhất lỗi (${s2.sent.msg})`) : "đã cài, chưa gửi lần nào") : "chưa cài, khách chưa tự lấy lại mật khẩu được"}</li><li>${s2.push} người bật nhắc học, ${s2.reports} phụ huynh nhận báo cáo qua email</li></ul></section>
    <section class="card"><h2>Giao diện theo dịp</h2><p class="mut">Chọn để xem thử ngay trên máy bạn, bấm Lưu thì mọi người mới thấy. Hôm nay: ${dipOn(new Date())?.name || "không có dịp nào"}.</p><form class="dipf"><label>Giao diện<select name="dip"><option value="auto">Tự đổi theo ngày</option><option value="off">Tắt, luôn dùng giao diện thường</option>${DIPS.map((x) => html`<option value="${x.id}">${x.name} (${x.when})</option>`)}</select></label><button class="btn">Lưu</button><p class="err"></p></form></section>
    <section class="card"><div class="row"><h2>Người dùng</h2><button type="button" class="btn" data-new>Tạo khách hàng</button></div><form class="find"><input name="q" type="search" value="${q}" placeholder="Tìm theo tên hoặc email" aria-label="Tìm người dùng"><button class="btn small">Tìm</button><p class="err"></p></form><div class="scroll"><table><tr><th>Người dùng</th><th>Lộ trình</th><th>Điểm</th><th>Học gần nhất</th><th>Pro đến</th><th></th></tr>${d.users.map((u) => html`<tr><td>${u.name}<br><small>${u.email}</small></td><td>${trackOf(u.track)?.name}<br><small>${courseTitle(u.course)}${u.role !== "admin" && ` · mở ${u.tracks.length}/${cfg.tracks.length} lộ trình`}</small></td><td>${u.xp}</td><td>${u.lastDay || "Chưa học"}</td><td>${u.role === "admin" ? "Quản trị" : u.proUntil > Date.now() ? date(u.proUntil) : "Miễn phí"}</td><td>${u.role !== "admin" && html`<button type="button" class="btn small ghost" data-l="${u.id}">Lộ trình</button> <button type="button" class="btn small ghost" data-g="${u.id}">Tặng Pro</button> <button type="button" class="btn small ghost" data-r="${u.id}">Đặt lại mật khẩu</button>`}</td></tr>`)}</table></div><p class="link-out"></p></section>`, "wide");
  onForm($(".find"), (f) => adminPage(f.q));
  const ds = $("[name=dip]"); ds.value = cfg.dip; ds.onchange = () => { worn = null; setDip(ds.value); wear(""); };
  onForm($(".dipf"), async (f) => { await api("admin/dip", { dip: f.dip }); cfg.dip = f.dip; worn = null; dress(); toast("Đã lưu giao diện."); });
  const act = (sel, fn) => $$(sel).forEach((b) => (b.onclick = async () => { b.disabled = true; try { await fn(b.dataset); } catch (e) { toast(e.message); } b.disabled = false; }));
  act("[data-ok]", async (x) => { if (confirm(`Đã nhận đủ tiền cho đơn ${x.c}? Duyệt xong sẽ mở Pro cho khách.`)) { await api(`admin/orders/${x.ok}/approve`, {}); toast("Đã duyệt đơn."); await adminPage(q); } });
  $("[data-new]").onclick = () => newUser(() => adminPage(q));
  $$("[data-l]").forEach((b) => (b.onclick = () => trackDialog(d.users.find((u) => u.id === +b.dataset.l), () => adminPage(q))));
  act("[data-g]", async (x) => { const n = prompt("Tặng bao nhiêu ngày Pro? Nhập 0 để gỡ Pro.", "30"); if (n !== null && /^\d+$/.test(n)) { await api(`admin/users/${x.g}/grant`, { days: +n }); toast("Đã cập nhật."); await adminPage(q); } });
  act("[data-r]", async (x) => { const { url } = await api(`admin/users/${x.r}/reset`, {}); $(".link-out").innerHTML = html`Gửi liên kết này cho khách, dùng một lần trong 24 giờ:<br><span class="code">${url.startsWith("/") ? location.origin + url : url}</span>`; $(".link-out").scrollIntoView({ block: "nearest" }); });
}
/** Quản trị tạo tài khoản cho khách, xong thì hiện thông tin để gửi. */
function newUser(done) {
  document.body.insertAdjacentHTML("beforeend", html`<dialog class="card tdlg newu" aria-label="Tạo khách hàng"><form><h2>Tạo khách hàng</h2><label>Tên khách<input name="name" maxlength="60" autocomplete="off" required></label><label>Email đăng nhập<input name="email" type="email" autocomplete="off" required></label>${picker("work")}
    <label class="tick"><input type="checkbox" name="only"><span>Chỉ mở lộ trình đã chọn</span></label><label>Gói<select name="days"><option value="0">Miễn phí</option><option value="31">Pro 1 tháng</option><option value="366">Pro 1 năm</option></select></label>
    <label>Mật khẩu (không bắt buộc)<input name="password" type="text" autocomplete="off" minlength="8" maxlength="200" placeholder="Bỏ trống để khách tự đặt"></label><p class="err" role="alert"></p><div class="go2"><button class="btn">Tạo tài khoản</button><button type="button" class="btn ghost" data-x>Đóng</button></div></form></dialog>`);
  const g = document.body.lastElementChild; $("legend", g).textContent = "Khách học để làm gì?"; bindPicker(g); g.onclose = () => g.remove(); $("[data-x]", g).onclick = () => g.close();
  onForm($("form", g), async (f) => {
    const { url } = await api("admin/users", { ...f, days: +f.days, only: !!f.only }), full = url && (url.startsWith("/") ? location.origin + url : url), site = new URL(full || location.href).origin, first = site.includes("localhost");
    const msg = full ? `Chào ${f.name}, tài khoản English Every Day của bạn đã sẵn sàng.\nEmail: ${f.email}\nMở liên kết này để đặt mật khẩu (dùng một lần trong 7 ngày): ${full}` : `Chào ${f.name}, tài khoản English Every Day của bạn đã sẵn sàng.\nĐăng nhập tại: ${site}/dang-nhap\nEmail: ${f.email}\nMật khẩu: người quản lý sẽ báo riêng cho bạn.`;
    await done(); $("form", g).outerHTML = html`<div><h2>Đã tạo tài khoản</h2><p>Gửi nội dung này cho khách:</p><p class="code pre sendit">${msg}</p>${first && html`<p class="mut">App chưa lên mạng nên khách ở máy khác chưa mở được liên kết này.</p>`}<div class="go2"><button type="button" class="btn" data-c>Chép nội dung</button><button type="button" class="btn ghost" data-x>Đóng</button></div></div>`;
    $("[data-x]", g).onclick = () => g.close(); $("[data-c]", g).onclick = async (e) => { try { await navigator.clipboard.writeText(msg); e.target.textContent = "Đã chép"; } catch { toast("Chưa chép được. Hãy bôi đen để chép."); } };
  });
  g.showModal();
}
/** Quản trị chọn lộ trình một người được dùng và lớp đang học. */
function trackDialog(u, done) {
  document.body.insertAdjacentHTML("beforeend", html`<dialog class="card tdlg" aria-label="Lộ trình của ${u.name}"><form><h2>Lộ trình của ${u.name}</h2><fieldset><legend>Được dùng</legend>${cfg.tracks.map((t) => html`<label class="tick"><input type="checkbox" name="tracks" value="${t.id}" ${u.tracks.includes(t.id) ? "checked" : ""}><span>${t.name}</span></label>`)}</fieldset><label>Đang học<select name="course"></select></label><p class="mut">Người này chỉ thấy và đổi được giữa các lộ trình đã chọn. Tiến độ cũ vẫn được giữ.</p><p class="err" role="alert"></p><div class="go2"><button class="btn">Lưu</button><button type="button" class="btn ghost" data-x>Đóng</button></div></form></dialog>`);
  const g = document.body.lastElementChild, sel = $("select", g), picked = () => $$("[name=tracks]:checked", g).map((x) => x.value);
  const fill = () => { const now = sel.value || u.course, on = picked(); sel.innerHTML = html`${cfg.tracks.filter((t) => on.includes(t.id)).map((t) => html`<optgroup label="${t.name}">${t.courses.map((c) => html`<option value="${c.id}" ${c.id === now ? "selected" : ""}>${c.title}</option>`)}</optgroup>`)}`; };
  $$("[name=tracks]", g).forEach((x) => (x.onchange = fill)); fill(); g.onclose = () => g.remove(); $("[data-x]", g).onclick = () => g.close();
  onForm($("form", g), async (f) => { const on = picked(); if (!on.length) throw new Error("Hãy chọn ít nhất một lộ trình."); await api(`admin/users/${u.id}/track`, { tracks: on, track: cfg.tracks.find((t) => t.courses.some((c) => c.id === f.course)).id, course: f.course }); g.close(); toast("Đã lưu lộ trình."); await done(); });
  g.showModal();
}
const who = () => cfg.business || "English Every Day";
const legal = (title, items) => { app.innerHTML = html`<div class="legal"><a class="logo" href="${user ? "/hoc" : "/"}"><img src="/eed/brand/logo-ngang.svg" alt="English Every Day" width="135" height="44"></a><h1>${title}</h1>${items.map(([h, p]) => html`<h2>${h}</h2><p>${p}</p>`)}${foot()}</div>`; };
const terms = () => legal("Điều khoản sử dụng", [
  ["Dịch vụ", `${who()} cung cấp bài tự học tiếng Anh trực tuyến. Nội dung giúp luyện tập, không cam kết điểm thi hay chứng chỉ.`],
  ["Tài khoản", "Mỗi tài khoản dành cho một người học. Bạn giữ kín mật khẩu của mình. Người dưới 16 tuổi cần cha mẹ hoặc người giám hộ đăng ký và đồng ý."],
  ["Gói Pro", "Trả một lần cho thời hạn đã chọn, không tự động gia hạn. Pro mở sau khi chúng tôi nhận được tiền."],
  ["Hoàn tiền", `Nếu đã trả tiền mà Pro không mở hoặc không dùng được do lỗi của chúng tôi, hãy liên hệ ${cfg.support || "bộ phận hỗ trợ"} để được xử lý hoặc hoàn tiền.`],
  ["Bản quyền", "Bài học, giọng đọc và tranh chỉ dùng cho việc học cá nhân. Không sao chép để bán hoặc đăng lại."],
]);
const privacy = () => legal("Quyền riêng tư", cfg.trial ? [["Dữ liệu trên máy bạn", `${cfg.accounts ? "Nếu bạn đăng nhập, mật khẩu được kiểm tra ngay trên máy bạn, không gửi đi đâu. " : ""}Tên, tiến độ học và theme chỉ lưu trong trình duyệt. Chúng tôi không nhận được dữ liệu đó. Muốn xóa, vào mục Tài khoản rồi bấm Xóa.`], ["Nơi đặt trang", "Trang đặt trên GitHub Pages. Như mọi trang web, GitHub có thể ghi lại địa chỉ mạng của người truy cập."], ["Micro và giọng đọc", "Khi bạn bấm nút nói, trình duyệt (ví dụ Chrome) chuyển giọng nói thành chữ bằng dịch vụ của hãng làm trình duyệt. Chúng tôi không nhận bản ghi âm. Từ bạn tự thêm có thể được trình duyệt đọc bằng giọng của hãng đó."]] : [
  ["Dữ liệu chúng tôi lưu", "Tên, email, mật khẩu (đã mã hóa một chiều), lộ trình học, kết quả bài học và đơn mua Pro. Nếu bạn bật nhắc học, chúng tôi lưu giờ nhắc và địa chỉ nhận thông báo của thiết bị. Nếu bạn nhập email phụ huynh, chúng tôi lưu email đó. Chúng tôi không lưu số thẻ hay tài khoản ngân hàng của bạn."],
  ["Mục đích", "Chỉ để đăng nhập, lưu tiến độ, nhắc ôn từ và mở gói Pro. Chúng tôi không bán dữ liệu và không chạy quảng cáo theo dõi."],
  ["Lớp học", "Khi bạn tự nhập mã để vào lớp, giáo viên của lớp thấy tên, ngày học gần nhất, điểm, kết quả bài học và những từ cả lớp hay sai. Giáo viên không thấy email. Rời lớp lúc nào cũng được, sau đó giáo viên không xem được nữa."],
  ["Báo cáo cho phụ huynh", "Ai có liên kết báo cáo đều xem được tên và kết quả học 7 ngày gần nhất. Bạn đổi liên kết lúc nào cũng được, liên kết cũ sẽ ngừng. Email báo cáo chỉ gửi khi người nhận đã bấm đồng ý, và thư nào cũng có liên kết để ngừng."],
  ["Nhắc học", "Thông báo đi qua dịch vụ của hãng làm trình duyệt (Google, Apple, Mozilla, Microsoft). Chúng tôi chỉ gửi tín hiệu đến giờ, không kèm tên hay kết quả học."],
  ["Micro và giọng đọc", "Khi bạn bấm nút nói, trình duyệt (ví dụ Chrome) chuyển giọng nói thành chữ bằng dịch vụ của hãng làm trình duyệt. Máy chủ của chúng tôi không nhận và không lưu bản ghi âm. Từ bạn tự thêm có thể được trình duyệt đọc bằng giọng của hãng đó."],
  ["Mã QR thanh toán", "Ảnh mã QR được tạo bởi dịch vụ VietQR từ số tiền và mã đơn, không kèm tên hay email của bạn."],
  ["Quyền của bạn", `Bạn xem, sửa thông tin và xóa tài khoản trong mục Tài khoản. Xóa là xóa hẳn tiến độ học; đơn đã thanh toán được giữ lại không kèm danh tính để làm sổ sách.${cfg.support ? ` Cần giúp, hãy liên hệ ${cfg.support}.` : ""}`],
]);

const PAGES = { "/": ["", landing], "/hoc-thu": ["Học thử", tryPage], "/dang-ky": ["Tạo tài khoản", register], "/dang-nhap": ["Đăng nhập", login], "/quen-mat-khau": ["Quên mật khẩu", () => (cfg.mail ? forgotPage({ authPage, onForm }) : go("/dang-nhap", true))], "/dat-lai-mat-khau": ["Đặt mật khẩu mới", reset], "/dieu-khoan": ["Điều khoản", terms], "/rieng-tu": ["Quyền riêng tư", privacy] };
const MINE = { "/hoc": ["Học", home], "/choi": ["Trò chơi", arcade], "/thi-dua": ["Thi đua cả lớp", () => setupPage({ shell, go, user })], "/on-tap": ["Ôn tập", review], "/theme": ["Chọn theme", themePage], "/tong-hop": ["Tổng hợp kiến thức", sumPage], "/so-tu": ["Sổ từ", () => wordBook({ shell, set: (u) => (user = u) })], "/lop": ["Lớp học", () => classPage({ shell, go, user, store })], "/tien-do": ["Tiến độ", stats], "/dau-vao": ["Kiểm tra đầu vào", async () => { const mineTurn = turn, off = await placePage({ app, shell, go, cfg, user, move: async (track, course) => { user = (await api("me", { track, course }, "PATCH")).user; } }); if (mineTurn === turn) endLesson = off; }], "/nhac-hoc": ["Nhắc học", () => remindPage({ shell, user, set: (t) => (user.remind = t) })], "/bao-cao": ["Báo cáo tuần", () => reportPage({ shell })], "/tai-khoan": ["Tài khoản", account], "/nang-cap": ["Mở Pro", upgrade], "/quan-tri": ["Quản trị", () => (user.role === "admin" ? adminPage() : go("/hoc", true))] };
let turn = 0, worn;
/** Đã đăng nhập và chọn theme thì dùng theme đó, còn lại theo dịp. */
function dress() { const now = user?.theme || "dip:" + cfg.dip; if (now === worn) return; worn = now; setDip(user?.theme ? "off" : cfg.dip); wear(user?.theme); }
async function route() {
  endLesson?.(); endLesson = null; stop(); const mine = ++turn, p = bare(location.pathname).replace(/(.)\/$/, "$1");
  try {
    if (!cfg) { cfg = await api("config"); user = cfg.user; if (cfg.note) toast(cfg.note); if (cfg.moi && p !== "/dang-nhap") return go("/dang-nhap", true); }
    dress();
    if (noLogin() && p === "/dang-nhap") return go(user ? "/hoc" : "/hoc-thu", true);
    if (cfg.trial && !user && cfg.ready && p === "/dang-nhap") return go("/dang-ky", true);
    if (cfg.admin && user && p === "/quan-tri") { document.title = "Học viên · English Every Day"; (await import("./quantri.js")).studentPage({ shell, onForm }); if (mine === turn) scrollTo(0, 0); return; }
    if (cfg.trial && /^\/(thi|phong|thi-dua|lop|nang-cap|quan-tri|nhac-hoc|bao-cao|dau-vao|dieu-khoan|quen-mat-khau|dat-lai-mat-khau)(\/|$)/.test(p)) return go(user ? "/hoc" : "/", true);
    const les = /^\/bai\/([\w-]+)$/.exec(p); delete app.dataset.track; if (les) { scrollTo(0, 0); return await lessonPage(les[1]); }
    const lv = /^\/(thi|phong)(?:\/(\d{6}))?$/.exec(p);
    if (lv && (lv[1] === "thi" || lv[2])) { if (lv[1] === "phong" && !user) return go("/dang-nhap", true); document.title = "Thi đua · English Every Day"; scrollTo(0, 0); const off = await (lv[1] === "thi" ? joinPage : hostPage)(app, lv[2], { go, store, user }); if (mine === turn) endLesson = off; else if (off) off(); return; }
    const gm = /^\/choi\/(\w+)\/([\w-]+)$/.exec(p); if (gm && Object.hasOwn(GAMES, gm[1])) { scrollTo(0, 0); return await gamePage(gm[1], gm[2]); }
    if (user && ["/", "/hoc-thu", "/dang-ky", "/dang-nhap"].includes(p) && !(cfg.trial && !cfg.ready && p === "/dang-nhap")) return go("/hoc", true);
    if (!user && p === "/lop") { const ma = new URLSearchParams(location.search).get("ma"); if (ma) store.set("lop", ma.slice(0, 10)); }
    const tc = /^\/lop\/(\d+)$/.exec(p); if (tc) { if (!user) return go("/dang-nhap", true); document.title = "Lớp học · English Every Day"; await teachPage(tc[1], { shell, go, cfg, user }); if (mine === turn) scrollTo(0, 0); return; }
    if (p === "/bao-cao" && new URLSearchParams(location.search).get("k")) { document.title = "Kết quả học · English Every Day"; await parentPage(app); if (mine === turn) scrollTo(0, 0); return; }
    if (!user && MINE[p]) return go(cfg.trial ? "/dang-ky" : "/dang-nhap", true);
    const page = MINE[p] || PAGES[p]; if (!page) return go(user ? "/hoc" : "/", true);
    document.title = page[0] ? `${page[0]} · English Every Day` : "English Every Day: tự học tiếng Anh theo mục tiêu";
    await page[1](); if (mine === turn) scrollTo(0, 0);
  } catch (e) {
    if (mine !== turn) return;
    if (e.code === "auth") { user = null; return go("/dang-nhap", true); }
    app.innerHTML = html`<div class="result"><h1>Chưa mở được trang</h1><p class="err">${e.message}</p><button type="button" class="btn big">Thử lại</button></div>`; $("button", app).onclick = route;
  }
}
route();
if ("serviceWorker" in navigator && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) {
  // Có bản mới: vừa mở app thì tải lại luôn, đang học thì đợi lần chuyển trang kế tiếp
  let had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener("controllerchange", () => { if (!had) return (had = true); stale = true; if (performance.now() < 15e3 && !$(".player,.game,.room,dialog[open],form")) location.reload(); });
  navigator.serviceWorker.register(BASE + "/sw.js").catch(() => {});
}
