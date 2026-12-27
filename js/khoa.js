// Unit miễn phí mở cho mọi người. Tài khoản tách tiến độ từng người; tài khoản xem tất cả còn giữ khóa để giải mã data.bin (mọi Unit) và giọng đọc. Mật khẩu không rời khỏi máy; máy chỉ giữ khóa suy ra từ mật khẩu.
const BASE = document.documentElement.dataset.base, K = "eed-vao", un = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))), te = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""), aes = (raw) => crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]), dec = async (raw, iv, d) => crypto.subtle.decrypt({ name: "AES-GCM", iv }, await aes(raw), d);
const enc = async (raw, iv, d) => crypto.subtle.encrypt({ name: "AES-GCM", iv }, await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]), d);
const unsealJson = async (key, iv, d) => JSON.parse(new TextDecoder().decode(await dec(un(key), un(iv), un(d))));
const idOf = async (u) => hex(await crypto.subtle.digest("SHA-256", te.encode("eed:" + u))).slice(0, 32);
async function deriveKek(id, pw) { const base = await crypto.subtle.importKey("raw", te.encode(String(pw)), "PBKDF2", false, ["deriveBits"]); return b64(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: te.encode("eed-muoi:" + id), iterations: 600000 }, base, 256)); }
const load = async (f) => { let r; try { r = await fetch(`${BASE}/${f}`, { cache: "no-cache" }); } catch { throw new Error("Không có mạng. Kiểm tra kết nối rồi thử lại."); } if (!r.ok) throw new Error("Chưa tải được dữ liệu. Hãy thử lại sau."); return r; };
let got = null; try { got = JSON.parse(localStorage.getItem(K)); } catch { /* chế độ ẩn danh */ }
const HET = "Tài khoản này đã hết hiệu lực. Hãy liên hệ người đã mời bạn.", M = "eed-moi", moi = () => { try { return JSON.parse(localStorage.getItem(M)) || {}; } catch { return {}; } };
export let who = null; let open0 = null, all = null, giong = null, free = new Set(); const kho = new Map();
export const isFull = () => !!(who?.bai && all), plain = () => (isFull() ? all : open0);
const unseal = async (raw, buf) => dec(raw, new Uint8Array(buf, 0, 12), new Uint8Array(buf, 12));
export const content = async () => {
  if (!open0) { open0 = await (await load("data.json")).text(); free = new Set(open0.match(/\b[0-9a-f]{16}\b/g)); }
  if (who?.bai && !all) { const bin = await (await load("data.bin")).arrayBuffer(), gz = await unseal(un(who.bai), bin).catch(() => { throw Object.assign(new Error(HET), { het: true }); }), d = await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream("gzip"))).json(); giong = un(d.giong); all = d.text; }
};
/** Địa chỉ tệp giọng, và nguồn phát: giọng của Unit miễn phí phát thẳng, còn lại tải về rồi giải mã. */
export const tep = (a) => `${BASE}/audio/${a}.${isFull() && !free.has(a) ? "bin" : "mp3"}`;
export async function nguon(a) {
  const u = tep(a); if (!u.endsWith(".bin")) return u; if (kho.has(a)) return kho.get(a);
  const r = await fetch(u); if (!r.ok) throw new Error("Chưa tải được giọng đọc."); const url = URL.createObjectURL(new Blob([await unseal(giong, await r.arrayBuffer())], { type: "audio/mpeg" }));
  kho.set(a, url); if (kho.size > 80) { const [k, old] = kho.entries().next().value; kho.delete(k); URL.revokeObjectURL(old); } return url;
}
/** Tài khoản do công cụ trên máy tạo nằm ở tk.json; tài khoản học thử nằm trong link mời, đã cất ở máy này. Quyền admin chỉ nhận từ tk.json. */
async function open(id, kek) {
  const a = await load("tk.json").then((r) => r.json()), m = moi()[id];
  for (const [e, may] of [...a.filter((x) => x.id === id).map((x) => [x, true]), ...(m ? [[m, false]] : [])]) {
    let p; try { p = await unsealJson(kek, e.iv, e.w); } catch { continue; /* sai mật khẩu */ }
    if (p.han && p.han < Date.now()) throw Object.assign(new Error("Tài khoản học thử đã hết hạn. Hãy liên hệ người đã mời bạn."), { het: true });
    who = { id, name: p.name, bai: p.bai, han: p.han, admin: may && !!p.admin }; all = null; return true;
  }
  return false;
}
export const can = () => !!who?.admin;
/** Đã có tài khoản nào được cấp chưa; chưa có thì trang ẩn hết phần đăng nhập. */
export const anyUser = async () => { try { return (await (await load("tk.json")).json()).length > 0; } catch { return false; } };
/** Vào lại bằng khóa đã nhớ; tài khoản bị khóa hoặc đổi mật khẩu thì phải đăng nhập lại. */
export async function resume() { if (!got) return false; if (who) return true; if (await open(got.id, got.kek)) return true; leave(); return false; }
/** Link mời: phần sau dấu # có tên đăng nhập và tài khoản đã mã hóa bằng mật khẩu. Trình duyệt không gửi phần này lên mạng. */
export async function invite({ u, name, full, han }, pw) {
  const id = await idOf(u), iv = crypto.getRandomValues(new Uint8Array(12)), d = new Uint8Array(await enc(un(await deriveKek(id, pw)), iv, te.encode(JSON.stringify({ name, ...(han && { han }), ...(full && { bai: who.bai }) }).padEnd(150))));
  return `${encodeURIComponent(u)}.${b64(new Uint8Array([...iv, ...d])).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "")}`;
}
/** Mở app bằng link mời: cất tài khoản vào máy, trả về tên đăng nhập để điền sẵn. */
export async function takeInvite() {
  const m = /^#moi=(.+)\.([\w-]{100,2000})$/.exec(location.hash); if (!m) return ""; history.replaceState(null, "", location.pathname + location.search);
  let u, raw; try { u = decodeURIComponent(m[1]).toLowerCase(); raw = un(m[2].replaceAll("-", "+").replaceAll("_", "/")); } catch { return ""; } if (!/^[a-z0-9][a-z0-9._@-]{2,39}$/.test(u)) return "";
  const id = await idOf(u); try { localStorage.setItem(M, JSON.stringify({ ...moi(), [id]: { iv: b64(raw.slice(0, 12)), w: b64(raw.slice(12)) } })); } catch { return ""; }
  if (got?.id === id && (await resume().catch(() => false))) return ""; leave(); return u;
}
addEventListener("hashchange", () => { if (location.hash.startsWith("#moi=")) location.reload(); });
export async function enter(u, pw) {
  const id = await idOf(String(u).trim().toLowerCase()), kek = await deriveKek(id, pw);
  if (!(await open(id, kek))) throw new Error("Tên đăng nhập hoặc mật khẩu không đúng."); got = { id, kek }; try { localStorage.setItem(K, JSON.stringify(got)); } catch { /* chỉ nhớ tới khi đóng trang */ }
}
export function leave() { got = null; who = null; all = null; giong = null; for (const u of kho.values()) URL.revokeObjectURL(u); kho.clear(); try { localStorage.removeItem(K); } catch { /* bỏ qua */ } }
