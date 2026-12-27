// Giãn cách ôn từ, chuỗi ngày, nhiệm vụ và huy hiệu. Máy chủ, trình duyệt và bản dùng thử dùng chung tệp này.
const DAY = 864e5;
export const GAP = [36e5, DAY, 3 * DAY, 7 * DAY, 16 * DAY, 40 * DAY];
export const GRADES = ["Quên", "Khó nhớ", "Nhớ", "Quá dễ"];
/** Mức nhớ mới và khoảng chờ sau khi tự chấm: 0 quên, 1 khó (giữ mức), 2 nhớ (lên một mức), 3 dễ (lên hai mức). */
export function grade(box, g) {
  if (g === 1) return { box, gap: box ? GAP[box] : 6 * 36e5 };
  const to = g ? Math.min(box + g - 1, 5) : 0; return { box: to, gap: GAP[to] };
}
export const wait = (ms) => (ms < DAY ? `${Math.round(ms / 36e5)} giờ` : `${Math.round(ms / DAY)} ngày`);

/** Số ngày bỏ lỡ giữa lần học cuối và hôm nay (0 là học liền nhau). */
const missed = (last, today) => (last ? Math.round((Date.parse(today) - Date.parse(last)) / DAY) - 1 : Infinity);
export const MAX_FREEZE = 2;
/** Học thêm một lần trong ngày. Lỡ ít ngày thì trừ lượt giữ chuỗi; cứ 7 ngày liền được thêm một lượt. */
export function nextStreak({ streak, last, freeze }, today) {
  if (last === today) return { streak, freeze, used: 0 };
  const m = missed(last, today), kept = streak > 0 && m <= freeze, n = kept ? streak + 1 : 1; let f = kept ? freeze - m : freeze;
  if (n % 7 === 0) f = Math.min(MAX_FREEZE, f + 1); return { streak: n, freeze: f, used: kept ? m : 0 };
}
/** Chuỗi đang hiện: còn cứu được bằng lượt giữ chuỗi thì chưa mất. */
export const liveStreak = ({ streak, last, freeze }, today) => (last && missed(last, today) <= freeze ? streak : 0);

export const BONUS = 10;
export const quests = (d) => [
  { t: "Học 1 bài", n: Math.min(d.lessons, 1), of: 1, to: "" },
  { t: "Ôn từ hoặc chơi 1 ván", n: Math.min(d.reviews + d.games, 1), of: 1, to: "/on-tap" },
  { t: "Học đủ 5 phút", n: Math.min(Math.floor(d.seconds / 60), 5), of: 5, to: "" },
];
export const allDone = (d) => quests(d).every((q) => q.n >= q.of);

const TIERS = [["fire", "Chuỗi ngày", "ngày", "best", [3, 7, 30, 100, 365]], ["check", "Bài đã học", "bài", "lessons", [1, 10, 50, 100, 300]], ["star", "Từ nhớ lâu", "từ", "known", [10, 50, 200, 500, 1000]]];
/** Mỗi loại huy hiệu: các mốc, mốc kế tiếp và phần đã đi được. */
export const badges = (s) => TIERS.map(([icon, name, unit, k, steps]) => { const n = s[k] || 0, got = steps.filter((x) => n >= x).length, next = steps[got]; return { icon, name, unit, n, steps, got, next, p: next ? Math.round((n / next) * 100) : 100 }; });
