import { useEffect, useRef, useState } from 'react'
import { startReveal } from './intro'

/* Persimmon sheet that opens from the centre like ink soaking through
   paper. Drawn on a 2D canvas (no SVG masks or filters, which Safari
   renders unreliably): the hole is a closed curve whose radius wobbles
   with layered sine noise, and the wobble calms as it grows so the edge
   settles instead of popping. */

const MIN_HOLD = 700
const OPEN_MS = 1250
const POINTS = 96

// Slow start, long soft landing
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

// Smooth, seamless edge noise around the circle (0..2π), drifting with time
function edge(a, time) {
  return (
    Math.sin(a * 3 + time * 1.3 + 0.4) * 0.5 +
    Math.sin(a * 5 - time * 1.7 + 1.9) * 0.3 +
    Math.sin(a * 9 + time * 2.3 + 4.2) * 0.15 +
    Math.sin(a * 17 - time * 3.1 + 2.6) * 0.05
  )
}

export default function Loader() {
  const [gone, setGone] = useState(false)
  const canvasRef = useRef(null)
  const markRef = useRef(null)

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      startReveal()
      setGone(true)
      return
    }

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const color = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#E0703A'
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let w = 0
    let h = 0
    const size = () => {
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const draw = (radius, wobble, time) => {
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = color
      ctx.fillRect(0, 0, w, h)
      if (radius <= 0) return
      ctx.globalCompositeOperation = 'destination-out'
      ctx.beginPath()
      const cx = w / 2
      const cy = h / 2
      for (let i = 0; i <= POINTS; i++) {
        const a = (i / POINTS) * Math.PI * 2
        const r = radius * (1 + edge(a, time) * wobble)
        const x = cx + Math.cos(a) * r
        const y = cy + Math.sin(a) * r
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.closePath()
      ctx.fill()
    }

    size()
    draw(0, 0, 0)
    window.addEventListener('resize', size)

    document.documentElement.style.overflow = 'hidden'
    // Always open on the hero, not wherever the last visit was scrolled to
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    if (!location.hash) window.scrollTo(0, 0)

    let raf = 0
    let cancelled = false

    const loaded = Promise.all([
      document.fonts?.ready ?? Promise.resolve(),
      document.readyState === 'complete'
        ? Promise.resolve()
        : new Promise((r) => window.addEventListener('load', r, { once: true })),
      new Promise((r) => setTimeout(r, MIN_HOLD)),
    ])
    // Never hang on a slow asset
    const timeout = new Promise((r) => setTimeout(r, 3500))

    // Only start once someone can see it: a tab opened in the background
    // waits here instead of playing (or skipping) unseen
    const visible = () =>
      document.visibilityState === 'visible'
        ? Promise.resolve()
        : new Promise((r) => {
            const on = () => {
              if (document.visibilityState !== 'visible') return
              document.removeEventListener('visibilitychange', on)
              r()
            }
            document.addEventListener('visibilitychange', on)
          })

    // Two frames so the first heavy paint (WebGL compile) lands before we start
    const settle = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))

    Promise.race([loaded, timeout])
      .then(visible)
      .then(settle)
      .then(() => {
        if (cancelled) return
        startReveal()
        // Progress advances by frame, capped per step, so a hitch or a
        // tab switch slows the reveal down instead of skipping to the end
        let elapsed = 0
        let last = performance.now()
        const frame = (now) => {
          elapsed += Math.min(now - last, 1000 / 30)
          last = now
          const p = Math.min(1, elapsed / OPEN_MS)
          const e = ease(p)
          const diag = Math.hypot(w, h) * 0.5
          // Wobble is strong while the hole is small, fades as it fills the screen
          draw(e * diag * 1.3, 0.22 * (1 - p) + 0.02, elapsed / 1000)
          if (markRef.current) {
            markRef.current.style.transform = `scale(${1 + e * 0.35})`
            markRef.current.style.opacity = String(Math.max(0, 1 - p * 2.2))
          }
          if (p < 1) raf = requestAnimationFrame(frame)
          else {
            document.documentElement.style.overflow = ''
            setGone(true)
          }
        }
        raf = requestAnimationFrame(frame)
      })

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', size)
      document.documentElement.style.overflow = ''
    }
  }, [])

  if (gone) return null

  return (
    <div className="fixed inset-0 z-[100] pointer-events-none" aria-hidden="true">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
      <div className="absolute inset-0 grid place-items-center">
        <span
          ref={markRef}
          className="text-[var(--bg)] text-2xl font-semibold tracking-tight will-change-transform"
        >
          Hyruki.
        </span>
      </div>
    </div>
  )
}
