// Kiểm tra đầu vào, nhắc học, báo cáo cho phụ huynh, quên mật khẩu
import { $, $$, api, html, icon, mark, toast } from "./ui.js";
import { start } from "./player.js";
const q = () => new URLSearchParams(location.search);
const logo = (to) => html`<a class="logo" href="${to}"><img src="/eed/brand/logo-ngang.svg" alt="English Every Day" width="135" height="44"></a>`;
const again = async (b, fn) => { b.disabled = true; try { await fn(); } catch (e) { toast(e.message); } b.disabled = false; };

// ---------- Kiểm tra đầu vào
/** Câu lấy từ chính các Unit, dễ trước khó sau; sai 2 câu trong một chặng thì dừng ở chặng đó. */
export async function placePage({ app, shell, go, cfg, user, move }) {
  const p = await api("placement/" + user.course); let off;
  shell(html`<h1>Kiểm tra đầu vào</h1><section class="card intro"><h2>${p.title}</h2><p>Nhiều nhất ${p.steps.length} câu, khoảng 5 phút. ${user.track === "work" ? "Câu khó dần qua 4 level. Gặp phần bạn chưa vững, bài sẽ dừng và chỉ ra level nên học." : "Câu lấy từ chính các Unit của khóa, càng về sau càng xa. Gặp phần bạn chưa vững, bài sẽ dừng và chỉ ra Unit nên bắt đầu."}</p><p class="mut">Câu nào chưa biết thì bấm “Chưa biết”, đừng đoán. Bài này không tính điểm học.</p><div class="go2"><button type="button" class="btn big" data-go>Bắt đầu</button><a class="btn big ghost" href="/hoc">Để sau</a></div></section>`);
  const done = async (r) => {
    const right = p.bands.map((_, i) => r.log.filter((x) => x.s.band === i && x.ok).length);
    const save = async () => {
      try {
        const d = await api("placement/" + user.course, { right }), m = /^(kids|school)-(\d+)(.*)$/.exec(user.course), n = m && +m[2] - 1;
        const prev = d.low && n && cfg.tracks.filter((t) => user.tracks.includes(t.id)).flatMap((t) => t.courses.map((c) => ({ ...c, track: t.id }))).find((c) => c.id === `kids-${n}${m[3]}` || c.id === `school-${n}` || c.id === `kids-${n}`), lock = !d.free && !user.pro;
        app.innerHTML = html`<div class="result place" data-track="${user.track}">${mark(d.no)}<h1>${d.level && !d.all ? `Bạn hợp với ${d.level.replace(" · ", ": ")}` : d.all ? (d.level ? "Bạn đã vững cả 4 level" : "Bạn đã vững khóa này") : d.first ? "Bắt đầu từ Unit 1 là hợp nhất" : `Bắt đầu từ Unit ${d.no}`}</h1><p>${d.level && !d.all ? (d.no > 1 ? `Bạn đã khá vững nửa đầu level này. Bắt đầu từ Unit ${d.no}: ${d.title}.` : `Bắt đầu từ Unit 1: ${d.title}.`) : d.all ? `Bạn làm tốt mọi chặng. Hãy lướt nhanh từ Unit ${d.no}, rồi làm bài ôn thi.` : d.first ? "Những Unit đầu có phần bạn chưa chắc, học từ đầu sẽ đỡ hổng." : `Bạn đã khá vững Unit 1 đến ${d.no - 1}. Unit ${d.no}: ${d.title}.`}</p>${prev && html`<p class="mut">Nếu thấy khó, bạn có thể học ${prev.title} trước.</p>`}${lock && html`<p class="mut">Unit ${d.no} thuộc gói Pro. Bạn vẫn học được các Unit miễn phí.</p>`}
          <div class="acts"><button type="button" class="btn big" data-in>Vào học</button>${lock && html`<a class="btn ghost" href="/nang-cap">Xem gói Pro</a>`}${prev && html`<button type="button" class="btn ghost" data-prev>Chuyển sang ${prev.title}</button>`}${!d.first && d.no > 1 && html`<button type="button" class="btn ghost" data-one>Tôi muốn học từ Unit 1</button>`}</div></div>`;
        const enter = async () => { if (d.course !== user.course) await move(user.track, d.course); go("/hoc"); }; $("[data-in]").onclick = (e) => again(e.currentTarget, enter);
        const one = $("[data-one]"), pv = $("[data-prev]"); if (one) one.onclick = () => again(one, async () => { await api(`placement/${d.course}/clear`, {}); await enter(); }); if (pv) pv.onclick = () => again(pv, async () => { await move(prev.track, prev.id); go("/hoc"); });
      } catch (e) { app.innerHTML = html`<div class="result"><h1>Chưa lưu được kết quả</h1><p class="err">${e.message}</p><button type="button" class="btn big">Lưu lại</button></div>`; $("button", app).onclick = save; }
    }; await save();
  };
  $("[data-go]").onclick = () => { off = start(app, { title: "Kiểm tra đầu vào", steps: p.steps, quick: user.track === "kids", exam: true, onExit: () => go("/hoc"), onDone: done, halt: (log) => { const b = log.at(-1)?.s.band; return log.filter((x) => x.s.band === b && !x.ok).length >= 2; } }); };
  return () => off?.();
}

// ---------- Nhắc học
const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const reg = async () => ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window ? navigator.serviceWorker.getRegistration() : null);
/** Gỡ nhắc học khỏi máy này khi đăng xuất, để người dùng sau không nhận nhầm. */
export async function dropDevice() { try { const s = await (await reg())?.pushManager.getSubscription(); if (s) { await api("push/off", { endpoint: s.endpoint, device: true }); await s.unsubscribe(); } } catch { /* đăng xuất vẫn tiếp tục */ } }
export async function remindPage({ shell, user, set }) {
  const r = await reg(), ios = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), home = matchMedia("(display-mode:standalone)").matches;
  const sub = await r?.pushManager.getSubscription(), on = user.remind && sub, times = Array.from({ length: 34 }, (_, i) => `${String(6 + (i >> 1)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
  const why = !r && (ios && !home ? html`<p>Trên iPhone và iPad, hãy đưa app ra màn hình chính trước: bấm nút Chia sẻ, chọn “Thêm vào MH chính”, mở app từ biểu tượng vừa tạo rồi quay lại trang này.</p>` : html`<p>${/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "Nhắc học chỉ bật được khi app đã lên mạng và chạy https." : "Trình duyệt này chưa hỗ trợ nhắc học. Hãy thử Chrome, Edge hoặc Safari bản mới."}</p>`);
  shell(html`<h1>Nhắc học mỗi ngày</h1><section class="card intro">${why || html`<p>Đến giờ bạn chọn, điện thoại hoặc máy tính sẽ báo một lần. Hôm nào học rồi thì không nhắc nữa.</p><form><label>Giờ nhắc<select name="time">${times.map((t) => html`<option ${t === (user.remind || "20:00") ? "selected" : ""}>${t}</option>`)}</select></label><p class="err" role="alert"></p><div class="go2"><button class="btn big">${on ? "Lưu giờ nhắc" : "Bật nhắc học"}</button>${on && html`<button type="button" class="btn big ghost" data-test>Gửi thử</button><button type="button" class="btn big ghost" data-off>Tắt nhắc học</button>`}</div></form>${user.remind && !sub && html`<p class="mut">Bạn đang bật nhắc lúc ${user.remind} trên thiết bị khác. Bật thêm ở đây thì cả hai cùng nhắc.</p>`}`}</section><p><a href="/hoc">Về trang học</a></p>`);
  if (why) return; const f = $("form.find,form"), err = $(".err", f), redo = () => remindPage({ shell, user, set });
  f.onsubmit = async (e) => {
    e.preventDefault(); const b = $("button", f); b.disabled = true; err.textContent = "";
    try {
      if ((await Notification.requestPermission()) !== "granted") throw new Error("Bạn chưa cho phép thông báo. Hãy bật thông báo cho trang này trong cài đặt trình duyệt.");
      const { key } = await api("push"); let s = await r.pushManager.getSubscription(); if (!s) try { s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) }); } catch { throw new Error("Thiết bị này chưa bật được thông báo. Hãy thử lại sau."); }
      const time = f.time.value; await api("push", { time, endpoint: s.endpoint }); user.remind = time; set(time); toast(`Sẽ nhắc bạn lúc ${time} mỗi ngày.`); redo();
    } catch (x) { err.textContent = x.message; b.disabled = false; }
  };
  const t = $("[data-test]"), o = $("[data-off]");
  if (t) t.onclick = () => again(t, async () => toast((await api("push/test", {})).sent ? "Đã gửi. Thông báo sẽ hiện sau vài giây." : "Chưa gửi được. Hãy tắt rồi bật lại nhắc học."));
  if (o) o.onclick = () => again(o, async () => { await api("push/off", {}); await sub.unsubscribe(); user.remind = ""; set(""); toast("Đã tắt nhắc học."); redo(); });
}

// ---------- Báo cáo tuần
const D = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"], dm = (d) => d.split("-").reverse().slice(0, 2).join("/");
const sheet = (r) => { const max = Math.max(10, ...r.days.map((d) => d.min)); return html`<p class="mut">${r.course} · ${dm(r.from)} đến ${dm(r.to)}</p>
  <div class="nums"><div><b>${r.active}/7</b><span>ngày có học</span></div><div><b>${r.minutes}</b><span>phút học, tuần trước ${r.before.minutes}</span></div><div><b>${r.lessons}</b><span>${r.score === null ? "bài đã học" : `bài, trung bình ${r.score}%`}</span></div><div><b>${r.known}</b><span>từ nhớ lâu trên ${r.met} từ đã gặp</span></div></div>
  <section class="card"><h2>Phút học mỗi ngày</h2><div class="week plain">${r.days.map((d) => html`<div class="${d.min ? "hit" : ""}"><span>${d.min || ""}</span><i style="height:${(d.min / max) * 100}%"></i><small>${D[new Date(d.day + "T00:00Z").getUTCDay()]}</small></div>`)}</div></section>
  ${r.recent.length > 0 && html`<section class="card"><h2>Bài vừa học</h2><ul class="did7">${r.recent.map((x) => html`<li><span>${x.title}<small>${x.unit}</small></span><b>${x.best}%</b></li>`)}</ul></section>`}
  ${r.weak.length > 0 && html`<section class="card"><h2>Từ cần ôn lại</h2><ul class="weak">${r.weak.map((w) => html`<li>${w}</li>`)}</ul><p class="mut">Có thể hỏi miệng vài từ này trong bữa cơm.</p></section>`}
  ${!r.active && html`<p>Tuần này chưa có buổi học nào. Mỗi ngày một bài khoảng 5 phút là đủ để bắt nhịp lại.</p>`}`; };
/** Trang phụ huynh mở từ liên kết, không cần tài khoản. */
export async function parentPage(app) {
  const k = q().get("k"), xn = q().get("xn"), r = await api("report/" + encodeURIComponent(k)), ask = xn ? ["Bạn muốn nhận báo cáo này qua email mỗi sáng thứ Hai?", "Đồng ý nhận", "confirm", "Đã bật. Báo cáo đầu tiên sẽ đến vào thứ Hai tới."] : q().get("ngung") ? ["Ngừng nhận báo cáo qua email?", "Ngừng nhận", "stop", "Đã ngừng gửi email."] : null;
  app.innerHTML = html`<div class="legal report">${logo("/")}<h1>Kết quả học của ${r.name}</h1>${ask && html`<section class="card row ask"><p>${ask[0]}</p><button type="button" class="btn">${ask[1]}</button></section>`}${sheet(r)}</div>`;
  const b = $(".ask button"); if (b) b.onclick = () => again(b, async () => { await api(`report/${encodeURIComponent(k)}/${ask[2]}`, { code: xn || "" }); $(".ask").innerHTML = html`<p>${ask[3]}</p>`; });
}
export async function reportPage({ shell }) {
  const s = await api("report"), r = await api("report/" + s.key), url = `${location.origin}/bao-cao?k=${s.key}`;
  shell(html`<h1>Báo cáo tuần</h1><div class="report"><section class="card"><h2>Gửi cho phụ huynh</h2><p>Ai có liên kết này đều xem được kết quả 7 ngày gần nhất, không cần tài khoản. Trang chỉ có tên và kết quả học, không có email.</p><p class="code url">${url}</p><div class="go2"><button type="button" class="btn" data-share>${navigator.share ? "Gửi qua Zalo, tin nhắn" : "Chép liên kết"}</button><button type="button" class="btn ghost" data-new>Đổi liên kết</button></div>
    ${s.mail && html`<form><label>Gửi email mỗi sáng thứ Hai cho phụ huynh<input name="email" type="email" value="${s.email}" placeholder="Email của phụ huynh"></label><p class="mut">${s.email ? (s.ok ? "Đang gửi mỗi tuần." : "Chờ phụ huynh bấm đồng ý trong thư xác nhận.") : "Phụ huynh sẽ nhận một thư hỏi có đồng ý không."}</p><p class="err" role="alert"></p><button class="btn ghost">${s.email ? "Lưu" : "Gửi thư xác nhận"}</button></form>`}</section>${sheet(r)}</div>`, "wide");
  const redo = () => reportPage({ shell }), sh = $("[data-share]"), nw = $("[data-new]"), f = $(".report form");
  sh.onclick = async () => { try { if (navigator.share) await navigator.share({ title: `Kết quả học tiếng Anh của ${r.name}`, url }); else { await navigator.clipboard.writeText(url); toast("Đã chép liên kết."); } } catch (e) { if (e.name !== "AbortError") toast("Chưa chép được. Hãy giữ vào liên kết để chép."); } };
  nw.onclick = () => { if (confirm("Đổi xong, liên kết cũ và email đang nhận báo cáo sẽ ngừng hoạt động. Tiếp tục?")) again(nw, async () => { await api("report/renew", {}); toast("Đã đổi liên kết."); await redo(); }); };
  if (f) f.onsubmit = async (e) => { e.preventDefault(); const b = $("button", f); b.disabled = true; try { await api("report/email", { email: f.email.value }); toast(f.email.value ? "Đã lưu. Hãy nhờ phụ huynh mở thư." : "Đã ngừng gửi email."); await redo(); } catch (x) { $(".err", f).textContent = x.message; b.disabled = false; } };
}

// ---------- Quên mật khẩu
export function forgotPage({ authPage, onForm }) {
  authPage(html`<form class="card"><h1>Quên mật khẩu</h1><p>Nhập email đã đăng ký, chúng tôi sẽ gửi liên kết đặt mật khẩu mới.</p><label>Email<input name="email" type="email" autocomplete="email" required></label><p class="err" role="alert"></p><button class="btn big">Gửi liên kết</button><p><a href="/dang-nhap">Về trang đăng nhập</a></p></form>`);
  onForm($("form"), async (f) => { await api("forgot", f); $("form").outerHTML = html`<div class="card"><h1>Hãy xem email</h1><p>Nếu ${f.email} đã có tài khoản, bạn sẽ nhận được liên kết trong vài phút. Liên kết dùng một lần trong 1 giờ.</p><p class="mut">Không thấy thư? Hãy xem mục Thư rác.</p><p><a href="/dang-nhap">Về trang đăng nhập</a></p></div>`; });
}
