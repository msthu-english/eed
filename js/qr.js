/** Tạo mã QR (byte, mức sửa lỗi M, phiên bản 1 đến 6), trả về lưới true/false. */
const V = [[16, 10, 1], [28, 16, 1], [44, 26, 1], [32, 18, 2], [43, 24, 2], [27, 16, 4]]; // [byte dữ liệu mỗi khối, byte sửa lỗi, số khối]
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = x << 1 ^ (x > 127 ? 285 : 0); }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
function ecc(data, n) {
  let g = [1]; for (let i = 0; i < n; i++) { const h = [...g, 0]; g.forEach((c, j) => (h[j + 1] ^= mul(c, EXP[i]))); g = h; }
  const r = [...data, ...Array(n).fill(0)]; for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) g.forEach((c, j) => (r[i + j] ^= mul(c, f))); } return r.slice(data.length);
}
const MASK = [(r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2, (r, c) => (r * c) % 2 + (r * c) % 3, (r, c) => ((r * c) % 2 + (r * c) % 3) % 2, (r, c) => ((r + c) % 2 + (r * c) % 3) % 2];
export function qr(text) {
  const b = [...new TextEncoder().encode(text)], v = V.findIndex(([d, , k]) => d * k >= b.length + 2); if (v < 0) throw new Error("Địa chỉ quá dài.");
  const [d, e, k] = V[v], N = 21 + v * 4, bits = []; const put = (x, n) => { while (n--) bits.push(x >> n & 1); };
  put(4, 4); put(b.length, 8); b.forEach((x) => put(x, 8)); put(0, Math.min(4, d * k * 8 - bits.length)); while (bits.length % 8) bits.push(0); for (let i = 0; bits.length < d * k * 8; i++) put(i % 2 ? 17 : 236, 8);
  const all = Array.from({ length: d * k }, (_, i) => parseInt(bits.slice(i * 8, i * 8 + 8).join(""), 2)), blocks = Array.from({ length: k }, (_, i) => all.slice(i * d, i * d + d)), codes = blocks.map((x) => ecc(x, e)), out = [];
  for (let i = 0; i < d; i++) for (const x of blocks) out.push(x[i]); for (let i = 0; i < e; i++) for (const x of codes) out.push(x[i]);
  const M = Array.from({ length: N }, () => Array(N).fill(null)), set = (r, c, x) => { if (r >= 0 && c >= 0 && r < N && c < N) M[r][c] = !!x; };
  for (const [R, C] of [[3, 3], [3, N - 4], [N - 4, 3]]) for (let r = -4; r <= 4; r++) for (let c = -4; c <= 4; c++) { const m = Math.max(Math.abs(r), Math.abs(c)); set(R + r, C + c, m !== 2 && m !== 4); }
  if (v) for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) set(N - 7 + r, N - 7 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
  for (let i = 8; i < N - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const form = (m, x) => { let f = x << 10; for (let i = 4; i >= 0; i--) if (f >> (i + 10) & 1) f ^= 1335 << i; f = (x << 10 | f) ^ 21522; for (let i = 0; i < 15; i++) { const q = f >> i & 1; m[i < 6 ? i : i < 8 ? i + 1 : N - 15 + i][8] = !!q; m[8][i < 8 ? N - 1 - i : i < 9 ? 7 : 14 - i] = !!q; } m[N - 8][8] = true; };
  form(M, 0); const free = M.map((r) => r.map((x) => x === null));
  let n = 0; for (let c = N - 1, up = true; c > 0; c -= 2, up = !up) { if (c === 6) c--; for (let i = 0; i < N; i++) { const r = up ? N - 1 - i : i; for (const q of [c, c - 1]) if (free[r][q]) { M[r][q] = !!(out[n >> 3] >> (7 - n % 8) & 1); n++; } } }
  const cost = (m) => { let s = 0; for (const g of [m, m[0].map((_, i) => m.map((r) => r[i]))]) for (const r of g) for (let i = 0, run = 0; i < N; i++) { run = i && r[i] === r[i - 1] ? run + 1 : 1; if (run === 5) s += 3; else if (run > 5) s++; } for (let r = 1; r < N; r++) for (let c = 1; c < N; c++) if (m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) s += 3; return s + Math.floor(Math.abs(m.flat().filter(Boolean).length / N / N - 0.5) * 20) * 10; };
  return MASK.map((f, i) => { const m = M.map((r, y) => r.map((x, c) => (free[y][c] ? x !== !f(y, c) : x))); form(m, i); return m; }).reduce((a, m) => { const c = cost(m); return !a || c < a.c ? { m, c } : a; }, null).m;
}
/** Đường vẽ SVG của mã, chừa lề trắng 4 ô. */
export const qrSvg = (text) => { const m = qr(text), n = m.length + 8; return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="Mã QR vào phòng"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path fill="#1b2040" d="${m.flatMap((r, y) => r.map((x, c) => (x ? `M${c + 4} ${y + 4}h1v1h-1z` : ""))).join("")}"/></svg>`; };
