// Theme nhân vật người học tự chọn. Hình ở /brand/nv/{id}.svg (tools/nv/ve.mjs), màu ở css/theme.css
export const THEMES = [
  { id: "nhim", name: "Nhím Mứt Dâu", mood: "Ngọt ngào" }, { id: "cu", name: "Cú Nháy Mắt", mood: "Tinh nghịch" }, { id: "voi", name: "Cá Voi Mây", mood: "Mơ màng" },
  { id: "capy", name: "Capy Trà Ấm", mood: "Thư thả" }, { id: "ech", name: "Ếch Bóng Rổ", mood: "Năng động" }, { id: "long", name: "Khủng Long Rock", mood: "Nổi loạn" }, { id: "meo", name: "Mèo Bánh Cá", mood: "Vui vẻ" },
];
/** Gọi sau setDip: gắn màu và nhân vật của theme lên cả trang. */
export function wear(id) {
  const h = document.documentElement; if (!THEMES.some((t) => t.id === id)) return h.style.removeProperty("--nv");
  h.className = `th th-${id}`; h.style.setProperty("--nv", `url(/eed/brand/nv/${id}.svg)`);
}
