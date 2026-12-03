import { useRef, useEffect } from 'react'
import { wind } from './wind'

/* ── RainCanvas ─────────────────────────────────────────────
   Faint background drizzle between the shader and content.
   Batched into 4 alpha buckets (4 stroke calls/frame instead
   of ~150), cached scroll height (zero layout reads in rAF),
   dpr=1, and pauses when the tab is hidden.                  */

const DROPS_PER_MPX = 60
const SLANT = 0.18
const GUST_SLANT = 2.4
const GUST_RISE = 120
const GUST_FALL = 900
const GUST_DECAY = 350
const GLINT_RADIUS = 240

const BUCKET_STYLES = [
  'rgba(237, 232, 223, 0.055)',
  'rgba(237, 232, 223, 0.10)',
  'rgba(237, 232, 223, 0.22)',
  'rgba(237, 232, 223, 0.42)',
]

export default function RainCanvas() {
  const canvasRef = useRef(null)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let drops = []
    let w = 0
    let h = 0
    let maxScroll = 1
    let scrollProgress = 0
    let rafId = null
    let last = performance.now()
    let slant = SLANT

    const buckets = [[], [], [], []]

    function makeDrop(fromTop) {
      const depth = Math.random()
      return {
        x: Math.random() * (w + h * slant) - h * slant,
        y: fromTop ? -Math.random() * h * 0.3 : Math.random() * h,
        len: 10 + depth * 22,
        speed: 0.45 + depth * 0.6,
        alpha: 0.035 + depth * 0.075,
        drag: 0.7 + depth * 0.5 + Math.random() * 0.2,
      }
    }

    function updateScrollMax() {
      maxScroll = Math.max(1, document.documentElement.scrollHeight - h)
      scrollProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll))
    }

    function onScroll() {
      scrollProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll))
    }

    function resize() {
      w = window.innerWidth
      h = window.innerHeight
      // Faint 0.8px streaks look identical at dpr=1 and cut pixel fill by 2-4x
      canvas.width = w
      canvas.height = h
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      const count = Math.round((w * h) / 1e6 * DROPS_PER_MPX)
      drops = Array.from({ length: count }, () => makeDrop(false))
      updateScrollMax()
    }

    resize()
    const ro = new ResizeObserver(updateScrollMax)
    ro.observe(document.documentElement)
    window.addEventListener('resize', resize, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })

    function start() {
      if (rafId || document.hidden) return
      last = performance.now()
      rafId = requestAnimationFrame(draw)
    }

    function stop() {
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = null
      }
    }

    const onVis = () => { if (document.hidden) stop(); else start() }
    document.addEventListener('visibilitychange', onVis)

    const inv2r2 = 1 / (2 * GLINT_RADIUS * GLINT_RADIUS)

    function draw(now) {
      if (document.hidden) {
        rafId = null
        return
      }
      const dt = Math.min(now - last, 50)
      last = now

      wind.target *= Math.pow(0.5, dt / GUST_DECAY)
      const rate = wind.target > wind.current ? GUST_RISE : GUST_FALL
      wind.current += (wind.target - wind.current) * (1 - Math.exp(-dt / rate))
      const g = wind.current
      slant = SLANT + g * GUST_SLANT

      ctx.clearRect(0, 0, w, h)
      ctx.lineCap = 'round'
      ctx.lineWidth = 0.85

      const moonX = w * 0.8
      const moonY = h * (1 - (0.78 - scrollProgress * 0.16))

      buckets[0].length = 0
      buckets[1].length = 0
      buckets[2].length = 0
      buckets[3].length = 0

      for (let i = 0; i < drops.length; i++) {
        const d = drops[i]
        const s = SLANT + g * GUST_SLANT * d.drag
        const v = d.speed * (1 + g * 0.6)
        d.y += v * dt
        d.x += v * dt * s
        if (d.y - d.len > h || d.x - d.len > w) {
          drops[i] = makeDrop(true)
          continue
        }
        const dx = d.x - moonX
        const dy = d.y - moonY
        const dist2 = dx * dx + dy * dy
        const glint = dist2 < GLINT_RADIUS * GLINT_RADIUS * 6
          ? 1 + 4 * Math.exp(-dist2 * inv2r2)
          : 1
        const a = d.alpha * glint
        const bIdx = a > 0.28 ? 3 : a > 0.14 ? 2 : a > 0.075 ? 1 : 0
        const len = d.len * (1 + g * 0.8)
        const n = 1 / Math.sqrt(1 + s * s)
        buckets[bIdx].push(d.x - len * s * n, d.y - len * n, d.x, d.y)
      }

      for (let b = 0; b < 4; b++) {
        const segs = buckets[b]
        if (segs.length === 0) continue
        ctx.strokeStyle = BUCKET_STYLES[b]
        ctx.beginPath()
        for (let i = 0; i < segs.length; i += 4) {
          ctx.moveTo(segs[i], segs[i + 1])
          ctx.lineTo(segs[i + 2], segs[i + 3])
        }
        ctx.stroke()
      }

      rafId = requestAnimationFrame(draw)
    }

    start()

    return () => {
      stop()
      ro.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1,
        pointerEvents: 'none',
      }}
      aria-hidden="true"
    />
  )
}
