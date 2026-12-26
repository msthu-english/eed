import { $, $$, api, confetti, html, icon, Safe, shape, toast, unlock } from "./ui.js";
import { GAMES, playGame } from "./games.js";
import { qrSvg } from "./qr.js";
import { avatar, randomAvatar, randomName } from "./avatar.js";
import { csv } from "./classes.js";

const TIMES = [[60, "1 phút"], [120, "2 phút"], [180, "3 phút"], [300, "5 phút"]];
const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
/** Huy chương vàng, bạc, đồng cho hạng 1 đến 3. */
const medal = (n) => html`<span class="medal m${n}" role="img" aria-label="Hạng ${n}">${n}</span>`;
const podium3 = (list) => html`<div class="podium">${[2, 1, 3].map((n) => { const p = list[n - 1]; return p && p.score > 0 && html`<div class="p${n}">${n === 1 && new Safe('<svg class="crown" viewBox="0 0 60 36" aria-hidden="true"><path d="M6 32 3 9l14 10L30 3l13 16L57 9l-3 23z" fill="#ffcf4a" stroke="#eeb021" stroke-width="2.500" stroke-linejoin="round"/><circle cx="30" cy="23" r="3.500" fill="#ff7f98"/></svg>')}${avatar(p.av)}<b>${p.name}</b><span>${p.score} điểm</span><i>${medal(n)}</i></div>`; })}</div>`;
const line = (p, me) => html`<li class="${me ? "me" : ""}">${p.rank <= 3 && p.score > 0 ? medal(p.rank) : html`<em>${p.rank}</em>`}${avatar(p.av)}<span>${p.name}</span><b>${p.score}</b></li>`;
const gameName = (g) => GAMES[g].name;
/** Đếm ngược phủ màn hình trước mỗi ván; trả về hàm hủy. */
function countdown(ms, done) {
  const el = document.createElement("div"), end = performance.now() + ms; el.className = "count3"; document.body.append(el); let last;
  const step = () => { const left = end - performance.now(); if (left <= 0) { clearInterval(t); el.remove(); return done(); } const n = Math.min(3, Math.ceil(left / 1000)); if (n !== last) { last = n; el.innerHTML = html`<b>${n}</b>`; } }, t = setInterval(step, 60); step();
  return () => { clearInterval(t); el.remove(); };
}
function listen(code, token, on) { const es = new EventSource(`/api/live/${code}/events${token ? "?t=" + token : ""}`); es.onmessage = (e) => on(JSON.parse(e.data)); return es; }

/** Giáo viên chọn Unit, trò chơi và thời gian. */
export async function setupPage({ shell, go, user }) {
  const c = await api("course/" + user.course), can = (u) => u.free || user.pro, want = new URLSearchParams(location.search).get("u"), now = c.units.find((u) => u.id === want && can(u)) || c.units.find(can);
  shell(html`<h1>Thi đua cả lớp</h1><p class="lead">Mở phòng trên màn hình lớn, học sinh quét mã QR bằng điện thoại là vào chơi. Không cần tài khoản.</p>
    <form class="card make"><label>Từ và câu của<select name="unit">${c.units.map((u) => html`<option value="${u.id}" ${u === now ? "selected" : ""} ${can(u) ? "" : "disabled"}>${u.section?.title === "Đề thi thử" ? "Ôn thi" : `Unit ${u.no}`}: ${u.title}${can(u) ? "" : " (Pro)"}</option>`)}</select></label>
      <fieldset><legend>Trò chơi</legend><div class="pickgame">${Object.keys(GAMES).map((g, i) => html`<label class="g-${g}"><input type="radio" name="game" value="${g}" ${i === 2 ? "checked" : ""}><span>${shape(GAMES[g].obj)}<b>${gameName(g)}</b></span></label>`)}</div></fieldset>
      <fieldset><legend>Thời gian mỗi ván</legend><div class="pills">${TIMES.map(([v, t]) => html`<label><input type="radio" name="secs" value="${v}" ${v === 120 ? "checked" : ""}><span>${t}</span></label>`)}</div></fieldset>
      <p class="err" role="alert"></p><button class="btn big">Tạo phòng</button></form>`, "wide");
  const f = $(".make"); f.onsubmit = async (e) => { e.preventDefault(); const d = new FormData(f), b = $("button", f); b.disabled = true; try { go("/phong/" + (await api("live", { unit: d.get("unit"), game: d.get("game"), secs: +d.get("secs") })).code); } catch (x) { $(".err", f).textContent = x.message; b.disabled = false; } };
}

/** Màn hình lớn của giáo viên: mã QR, bảng điểm trực tiếp, bục vinh danh. Trả về hàm dọn. */
export async function hostPage(app, code, { go }) {
  const info = await api("live/" + code); if (!info.host) { go("/thi/" + code, true); return () => {}; }
  const link = `${info.url}/thi/${code}`, ctl = (d) => api(`live/${code}/control`, d).catch((e) => toast(e.message)); let view = "", stopCount, tick, party, endsAt = 0;
  app.innerHTML = html`<div class="room"><header><button type="button" class="ico" data-x aria-label="Đóng phòng">${icon("x")}</button><div><b data-game></b><span class="mut" data-title></span></div><span class="tag">Mã phòng <b>${code}</b></span></header><main></main></div>`;
  const main = $("main", app), box = $(".room", app);
  $("[data-x]", app).onclick = async () => { if (confirm("Đóng phòng thi? Học sinh sẽ thoát ra hết.")) { await ctl({ do: "close" }); go("/choi"); } };
  const lobby = () => {
    main.className = "lobby"; main.innerHTML = html`<section class="scan"><div class="qrbox">${new Safe(qrSvg(link))}</div><p>Quét mã bằng camera điện thoại</p><p class="mut">hoặc mở <b>${link.replace(/^https?:\/\//, "").replace(/\/\d+$/, "")}</b> rồi nhập mã</p><strong class="bigcode">${code.slice(0, 3)} ${code.slice(3)}</strong>${info.alone ? html`<p class="err">Máy này chưa vào mạng nên điện thoại chưa mở được.</p>` : info.lan && html`<p class="mut">Điện thoại cần dùng chung Wi-Fi với máy này.</p>`}</section>
      <section class="who"><h1><span data-n>0</span> bạn đã vào</h1><div class="names"></div><p class="mut" data-tip>Bấm vào tên để mời ra khỏi phòng.</p><button type="button" class="btn big" data-start disabled>Bắt đầu</button></section>`;
    $("[data-start]").onclick = (e) => { e.target.disabled = true; ctl({ do: "start" }); };
    $(".names").onclick = (e) => { const b = e.target.closest("button"); if (b && confirm(`Mời ${b.textContent} ra khỏi phòng?`)) ctl({ do: "kick", id: +b.dataset.id }); };
  };
  const names = (d) => { $("[data-n]").textContent = d.n; $("[data-tip]").hidden = !d.n; $("[data-start]").disabled = !d.n; const w = $(".names"), ids = new Set(d.players.map((p) => p.id)); $$("button", w).forEach((b) => ids.has(+b.dataset.id) || b.remove()); for (const p of [...d.players].sort((a, b) => a.id - b.id)) { let b = $(`[data-id="${p.id}"]`, w); if (!b) { w.insertAdjacentHTML("beforeend", html`<button type="button" data-id="${p.id}">${avatar(p.av)}${p.name}</button>`); b = w.lastChild; } b.classList.toggle("off", !p.on); } };
  const board = () => { main.className = "board"; main.innerHTML = html`<div class="time"><b data-clock></b><button type="button" class="btn ghost" data-end>Kết thúc sớm</button></div><ol class="rows"></ol><p class="mut" data-more></p>`; $("[data-end]").onclick = () => confirm("Kết thúc ván này ngay?") && ctl({ do: "end" }); };
  const rows = (d) => {
    const ol = $(".rows"), H = 58, fit = Math.max(5, Math.floor((innerHeight - ol.getBoundingClientRect().top - 50) / H)), show = d.players.slice(0, fit), top = Math.max(1, d.players[0]?.score || 0), ids = new Set(show.map((p) => p.id)); ol.style.height = show.length * H + "px";
    $$("li", ol).forEach((l) => ids.has(+l.dataset.id) || l.remove());
    show.forEach((p, i) => { let l = $(`[data-id="${p.id}"]`, ol); if (!l) { ol.insertAdjacentHTML("beforeend", html`<li data-id="${p.id}"><i></i><em></em>${avatar(p.av)}<span>${p.name}</span><b></b></li>`); l = ol.lastChild; } l.style.transform = `translateY(${i * H}px)`; l.classList.toggle("first", !i && p.score > 0); l.classList.toggle("off", !p.on); $("i", l).style.width = (p.score / top) * 100 + "%"; const e = $("em", l); e.textContent = i + 1; e.className = i < 3 && p.score > 0 ? `medal m${i + 1}` : ""; $("b", l).textContent = p.score; });
    $("[data-more]").textContent = d.n > show.length ? `và ${d.n - show.length} bạn khác` : "";
  };
  const podium = (d) => {
    const a = d.players[0], rest = d.players.filter((p) => p.rank > 3 || !p.score); main.className = "final";
    main.innerHTML = html`<h1>${a?.score ? `${a.name} về nhất` : "Hết giờ"}</h1>${podium3(d.players)}${rest.length > 0 && html`<ol class="rest">${rest.map((p) => line(p))}</ol>`}
      ${d.miss.length > 0 && html`<div class="wrongs"><h2>Từ cả lớp hay sai</h2><p>${d.miss.map(([w, n]) => html`<span class="miss"><b lang="en">${w}</b> ${n} bạn</span>`)}</p></div>`}
      <div class="next3"><button type="button" class="btn big" data-again>Chơi ván nữa</button><button type="button" class="btn ghost" data-csv>Tải kết quả</button><label>Đổi trò <select>${Object.keys(GAMES).map((g) => html`<option value="${g}" ${g === d.game ? "selected" : ""}>${gameName(g)}</option>`)}</select></label></div>`;
    if (a?.score) { clearTimeout(party); party = setTimeout(() => main.className === "final" && confetti(60, 50, 30), 2100); } $("[data-csv]").onclick = () => csv(`Kết quả thi đua ${d.title} ${new Date().toLocaleDateString("vi-VN").replaceAll("/", "-")}`, [["Hạng", "Tên", "Điểm"], ...d.players.map((p) => [p.rank, p.name, p.score])]); $("[data-again]").onclick = () => ctl({ do: "again", game: $(".next3 select").value });
  };
  const es = listen(code, "", (d) => {
    if (d.state === "gone") { es.close(); toast("Phòng đã đóng."); return go("/choi"); }
    box.dataset.track = d.track; $("[data-game]").textContent = gameName(d.game); $("[data-title]").textContent = d.title;
    const v = d.state + d.round, fresh = v !== view; view = v; if (d.state === "run") endsAt = performance.now() + d.left;
    if (d.state === "wait") { if (fresh) lobby(); names(d); }
    if (d.state === "run") { if (fresh) { board(); if (d.ready > 0) stopCount = countdown(d.ready, () => {}); } rows(d); }
    if (d.state === "end" && fresh) { stopCount?.(); podium(d); }
  });
  tick = setInterval(() => { const c = $("[data-clock]"); if (c) { const l = Math.min(endsAt - performance.now(), info.secs * 1000); c.textContent = clock(l); c.classList.toggle("hot", l < 10500); } }, 200);
  return () => { es.close(); clearInterval(tick); clearTimeout(party); stopCount?.(); };
}

/** Điện thoại của học sinh: nhập mã, nhập tên, chờ, chơi, xem hạng. Trả về hàm dọn. */
export async function joinPage(app, code, { go, store, user }) {
  const page = (body, track) => { app.innerHTML = html`<div class="join" ${track && html`data-track="${track}"`}><img class="lg" src="/eed/brand/logo-ngang.svg" alt="English Every Day" width="123" height="40">${body}</div>`; };
  const askCode = (msg = "") => {
    page(html`<form class="card"><h1>Vào phòng thi</h1><label>Mã phòng trên màn hình<input name="code" inputmode="numeric" pattern="[0-9 ]*" maxlength="7" autocomplete="off" class="codein" required></label><p class="err" role="alert">${msg}</p><button class="btn big">Tiếp tục</button></form><p><a href="/">Về trang chính</a></p>`);
    $("form").onsubmit = (e) => { e.preventDefault(); const c = $("[name=code]").value.replace(/\D/g, ""); c.length === 6 ? go("/thi/" + c) : ($(".err").textContent = "Mã phòng có 6 chữ số."); };
  };
  if (!code) { askCode(); return () => {}; }
  let info; try { info = await api("live/" + code); } catch (e) { askCode(e.message); return () => {}; }
  const KEY = "thi-" + code; let me, es, stopGame, stopCount, view = "", sent = 0, now = { score: 0, wrong: [] }, round = 0, timer, last = "", dead = false;
  const clean = () => { dead = true; es?.close(); stopGame?.(); stopCount?.(); clearInterval(timer); };
  const post = async () => { const k = round + ":" + now.score + ":" + now.wrong.length; if (k === last || !me) return; last = k; try { await api(`live/${code}/score`, { t: me.t, round, score: now.score, wrong: now.wrong }); } catch { last = ""; } };
  const out = (msg) => { clean(); store.set(KEY, null); askCode(msg); };
  function on(d) {
    if (d.state === "gone") return out("Phòng đã đóng."); if (d.state === "kick") return out("Bạn đã được mời ra khỏi phòng.");
    const v = d.state + d.round, fresh = v !== view; view = v; round = d.round;
    if (d.state === "wait" && fresh) { stopGame?.(); stopGame = null; now = { score: 0, wrong: [] }; page(html`<div class="card hold">${avatar(d.me.av, "lg1")}<h1>${d.me.name}</h1><p>Bạn đã vào phòng. Nhìn lên màn hình lớn và chờ bắt đầu nhé.</p><p class="how"><b>${gameName(d.game)}:</b> ${d.game === "race" ? "Ghép các từ thành câu đúng, càng nhanh càng nhiều điểm." : d.game === "pop" ? "Bấm đúng quả bóng trước khi nó bay mất." : d.game === "fast" ? "Từ và nghĩa có khớp không? Trả lời thật nhanh." : d.game === "spell" ? "Bấm từng chữ theo thứ tự để ghép thành từ." : GAMES[d.game].how}</p><p class="mut" data-n></p></div>`, d.track); }
    if (d.state === "wait") $("[data-n]").textContent = `Đang có ${d.n} bạn trong phòng`;
    if (d.state === "run") {
      if (fresh) { const end = performance.now() + d.left, begin = () => { if (dead || view !== v) return; now = { score: d.me.score, wrong: [] }; app.dataset.track = d.track; stopGame = playGame(app, d.game, { ...me.pool, kid: d.track === "kids" }, { live: { end, total: d.secs * 1000, score: d.me.score, on: (score, wrong) => (now = { score, wrong }) }, onExit: () => confirm("Thoát khỏi phòng thi?") && (clean(), go(user ? "/hoc" : "/")), onDone: async (r) => { stopGame = null; now = { score: r.score, wrong: r.wrong }; page(html`<div class="card hold">${avatar(d.me.av, "lg1")}<h1>Hết giờ</h1><p class="big">${r.score}<small> điểm</small></p><p>Đang chờ kết quả cả lớp…</p></div>`, d.track); await post(); } }); }; d.ready > 0 ? (stopCount = countdown(d.ready, begin)) : begin(); }
      const k = $("[data-rank]"); if (k) k.textContent = `Hạng ${d.me.rank}/${d.n}`;
    }
    if (d.state === "end" && fresh) { stopCount?.(); stopGame?.(); stopGame = null; const { me: m } = d; page(html`<div class="card hold"><div class="mine">${avatar(m.av, "lg1")}${m.rank <= 3 && m.score > 0 && medal(m.rank)}</div><h1>${m.score ? ["", "Bạn về nhất!", "Bạn về nhì!", "Bạn về thứ ba!"][m.rank] || `Hạng ${m.rank}/${d.n}` : "Cố lên ở ván sau nhé"}</h1><p class="big">${m.score}<small> điểm</small></p><ol class="rest">${(m.rank > 5 ? [...d.top, m] : d.top).map((p) => line(p, p.id === m.id))}</ol>${m.wrong.length > 0 && html`<div class="wrongs"><h2>Từ cần nhớ lại</h2><p lang="en">${m.wrong.join(", ")}</p></div>`}<p class="mut">Chờ ván sau, hoặc <a href="${user ? "/hoc" : "/dang-ky"}">${user ? "về trang học" : "tạo tài khoản để tự học tiếp"}</a>.</p></div>`, d.track); if (m.rank <= 3 && m.score) confetti(36, 50, 30); }
  }
  const enter = (d) => { me = d; store.set(KEY, d.t); es = listen(code, d.t, on); es.onerror = () => { if (es.readyState === 2 && !dead) setTimeout(async () => { if (dead) return; try { await api(`live/${code}/join`, { t: me.t }); es = listen(code, me.t, on); } catch (e) { out(e.message); } }, 1500); }; timer = setInterval(post, 600); };
  const saved = store.get(KEY); if (saved) { try { const d = await api(`live/${code}/join`, { t: saved }); page(html`<form class="card hold">${avatar(d.av, "lg1")}<h1>Chào ${d.name}</h1><p>Bạn đang ở trong phòng này.</p><button class="btn big">Vào lại phòng</button></form>`, info.track); $("form").onsubmit = (e) => { e.preventDefault(); unlock(); enter(d); }; return clean; } catch { store.set(KEY, null); } }
  let av = randomAvatar(), auto = randomName(av);
  page(html`<form class="card hold"><h1>Vào phòng thi</h1><p>${gameName(info.game)} · ${info.title}</p><button type="button" class="face3" data-roll aria-label="Đổi avatar và tên khác"><span>${avatar(av, "lg1")}</span><small>${icon("review")} Đổi bạn khác</small></button><label>Tên của bạn<input name="name" maxlength="24" autocomplete="off" value="${user?.name || auto}" required></label><p class="mut">Giữ biệt danh này hoặc gõ tên thật của bạn.</p><p class="err" role="alert"></p><button class="btn big">Vào phòng</button></form>`, info.track);
  $("[data-roll]").onclick = (e) => { const f = $("[name=name]"), keep = f.value.trim() && f.value !== auto; av = randomAvatar(); auto = randomName(av); $("span", e.currentTarget).innerHTML = avatar(av, "lg1"); if (!keep) f.value = auto; }; $("[name=name]").onfocus = (e) => e.target.select();
  $("form").onsubmit = async (e) => { e.preventDefault(); unlock(); const b = $(".btn", e.target); b.disabled = true; try { enter(await api(`live/${code}/join`, { name: $("[name=name]").value, av })); } catch (x) { $(".err").textContent = x.message; b.disabled = false; } };
  return clean;
}
