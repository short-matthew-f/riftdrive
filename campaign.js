export const clamp = (x, min, max) => Math.max(min, Math.min(max, x))
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export const pad = (n) => String(n).padStart(2, '0')
