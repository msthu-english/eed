// Bài học mở cho mọi người; tài khoản chỉ để tách tiến độ từng người trên cùng máy. Mật khẩu không rời khỏi máy; máy chỉ giữ khóa suy ra từ mật khẩu.
const BASE = document.documentElement.dataset.base, K = "eed-vao", un = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))), te = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""), aes = (raw) => crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]), dec = async (raw, iv, d) => crypto.subtle.decrypt({ name: "AES-GCM", iv }, await aes(raw), d);
const load = async (f) => { let r; try { r = await fetch(`${BASE}/${f}`, { cache: "no-cache" }); } catch { throw new Error("Không có mạng. Kiểm tra kết nối rồi thử lại."); } if (!r.ok) throw new Error("Chưa tải được dữ liệu. Hãy thử lại sau."); return r; };
let got = null; try { got = JSON.parse(localStorage.getItem(K)); } catch { /* chế độ ẩn danh */ }
export let who = null; let text = null; export const plain = () => text; export const content = async () => { text ||= await (await load("data.json")).text(); };
async function open(id, kek) {
  const e = (await (await load("tk.json")).json()).find((x) => x.id === id); if (!e) return false;
  let p; try { p = JSON.parse(new TextDecoder().decode(await dec(un(kek), un(e.iv), un(e.w)))); } catch { return false; }
  who = { id, name: p.name }; return true;
}
/** Đã có tài khoản nào được cấp chưa; chưa có thì trang ẩn hết phần đăng nhập. */
export const anyUser = async () => { try { return (await (await load("tk.json")).json()).length > 0; } catch { return false; } };
/** Vào lại bằng khóa đã nhớ; tài khoản bị khóa hoặc đổi mật khẩu thì phải đăng nhập lại. */
export async function resume() { if (!got) return false; if (who) return true; if (await open(got.id, got.kek)) return true; leave(); return false; }
export async function enter(u, pw) {
  const id = hex(await crypto.subtle.digest("SHA-256", te.encode("eed:" + String(u).trim().toLowerCase()))).slice(0, 32), base = await crypto.subtle.importKey("raw", te.encode(String(pw)), "PBKDF2", false, ["deriveBits"]);
  const kek = b64(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: te.encode("eed-muoi:" + id), iterations: 600000 }, base, 256));
  if (!(await open(id, kek))) throw new Error("Tên đăng nhập hoặc mật khẩu không đúng."); got = { id, kek }; try { localStorage.setItem(K, JSON.stringify(got)); } catch { /* chỉ nhớ tới khi đóng trang */ }
}
export function leave() { got = null; who = null; try { localStorage.removeItem(K); } catch { /* bỏ qua */ } }
