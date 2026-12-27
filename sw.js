// Giao diện: dùng bộ tệp đã lưu cho nhanh; có bản mới thì tải trọn bộ mới rồi thay một lần. Giọng và tranh: đã tải thì dùng lại.
const APP = "thu-ae754f38-my5k5d7j", MEDIA = "media-v1", LESSON = "lesson-v1";
self.addEventListener("install", (e) => e.waitUntil(caches.open(APP).then((c) => c.addAll(["/eed/", "/eed/data.json", "/eed/tk.json", "/eed/tk-web.json", "/eed/js/quantri.js", "/eed/js/khoa.js", "/eed/js/tinh.js", "/eed/js/noidung.js", "/eed/js/noidung.js?tat-ca", "/eed/css/app.css", "/eed/css/dip.css", "/eed/js/dip.js", "/eed/css/ngay.css", "/eed/js/ngay.js", "/eed/js/app.js", "/eed/css/cham.css", "/eed/js/cham.js", "/eed/js/the.js", "/eed/js/sotu.js", "/eed/js/bothe.js", "/eed/js/thoiquen.js", "/eed/css/theme.css", "/eed/js/theme.js", "/eed/js/ui.js", "/eed/js/player.js", "/eed/js/noi.js", "/eed/js/games.js", "/eed/js/live.js", "/eed/js/classes.js", "/eed/js/qr.js", "/eed/js/avatar.js", "/eed/brand/logo-ngang.svg", "/eed/brand/logo-bieu-tuong.svg"].map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => ![APP, MEDIA, LESSON].includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("message", (e) => { if (e.data === "logout") e.waitUntil(caches.delete(LESSON)); });
async function trim(name, max) { const c = await caches.open(name), ks = await c.keys(); for (const k of ks.slice(0, Math.max(0, ks.length - max))) await c.delete(k); }
async function partial(req, res) {
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get("range") || ""); if (!m) return res;
  const buf = await res.arrayBuffer(), a = +m[1], b = m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(a, b + 1), { status: 206, headers: { "Content-Type": res.headers.get("Content-Type"), "Content-Range": `bytes ${a}-${b}/${buf.byteLength}`, "Content-Length": b - a + 1 } });
}
async function media(req) {
  const c = await caches.open(MEDIA), hit = await c.match(req.url); if (hit) return partial(req, hit);
  const res = await fetch(req.url); if (res.status === 200) { await c.put(req.url, res.clone()); trim(MEDIA, 1500); }
  return partial(req, res);
}
async function fresh(req, name, key = req) {
  const c = await caches.open(name);
  try { const res = await fetch(req, { cache: "no-cache" }); if (res.status === 200) c.put(key, res.clone()); else if (name === LESSON) c.delete(key); return res; }
  catch (e) { const hit = await c.match(key); if (hit) return hit; throw e; }
}
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (/^\/eed\/(audio|img|fonts)\//.test(u.pathname)) e.respondWith(media(e.request));
  else if (/^\/api\/(config|course\/|lesson\/)/.test(u.pathname)) e.respondWith(fresh(e.request, LESSON));
  else if (u.pathname.startsWith("/api/")) return;
  else if (e.request.mode === "navigate") e.respondWith(fresh(e.request, APP, "/eed/"));
  else if (/\/(tk\.json|tk-web\.json|data\.bin)$/.test(u.pathname)) e.respondWith(fresh(e.request, APP));
  else e.respondWith(caches.open(APP).then((c) => c.match(e.request)).then((hit) => hit || fresh(e.request, APP)));
});
