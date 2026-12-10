// Efek kecil: confetti, getar, dan deteksi "kurangi gerakan".
export const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

export function haptic(ms = 12) {
  try { navigator.vibrate?.(ms) } catch {}
}

const COLORS = ['#7c5cff', '#19d3a2', '#ffd166', '#ff5c7a', '#4cc9f0', '#f72585']

// Ledakan confetti dari titik (x, y) dalam piksel layar; default dari tengah bawah.
export function confetti({ x, y, count = 90, power = 1 } = {}) {
  if (typeof document === 'undefined' || reducedMotion()) return
  const c = document.createElement('canvas')
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const W = innerWidth, H = innerHeight
  c.width = W * dpr; c.height = H * dpr
  c.className = 'confetti'
  document.body.appendChild(c)
  const g = c.getContext('2d')
  if (!g) { c.remove(); return }
  g.scale(dpr, dpr)
  const ox = x ?? W / 2, oy = y ?? H * 0.75
  const parts = Array.from({ length: count }, () => {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.9
    const v = (7 + Math.random() * 9) * power
    return {
      x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      w: 5 + Math.random() * 6, h: 8 + Math.random() * 8,
      r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
      color: COLORS[(Math.random() * COLORS.length) | 0]
    }
  })
  const start = performance.now()
  const tick = (t) => {
    const life = (t - start) / 1800
    g.clearRect(0, 0, W, H)
    for (const p of parts) {
      p.vy += 0.32; p.vx *= 0.99; p.vy *= 0.99
      p.x += p.vx; p.y += p.vy; p.r += p.vr
      g.save(); g.globalAlpha = Math.max(0, 1 - life)
      g.translate(p.x, p.y); g.rotate(p.r)
      g.fillStyle = p.color; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)))
      g.restore()
    }
    if (life < 1) requestAnimationFrame(tick); else c.remove()
  }
  requestAnimationFrame(tick)
}
