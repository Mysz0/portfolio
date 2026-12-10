import { useRef, useCallback, useEffect, useMemo } from 'react'

/* ── Orbit parameters per character ─────────────────────
   Each character floats in a gentle Lissajous orbit.
   Pure GPU-composited transform + opacity only (no SVG
   displacement filters, no per-frame CSS blur, and no
   getBoundingClientRect reads inside rAF).               */
function buildOrbitParams(charCount) {
  return Array.from({ length: charCount }, (_, i) => {
    const isLast = i === charCount - 1
    return {
      radiusX: isLast ? 2.5 : 4 + (i * 2.1) % 5,
      radiusY: isLast ? 1.5 : 3 + (i * 1.6) % 4,
      freqX: isLast ? 0.15 : 0.2 + (i * 0.07) % 0.15,
      freqY: isLast ? 0.12 : 0.18 + (i * 0.09) % 0.12,
      phaseX: (i * 1.4) % (Math.PI * 2),
      phaseY: (i * 2.1 + 0.7) % (Math.PI * 2),
      rotRadius: isLast ? 0.3 : 0.5 + (i * 0.4) % 1.1,
      rotFreq: isLast ? 0.1 : 0.13 + (i * 0.04) % 0.08,
      rotPhase: (i * 0.9) % (Math.PI * 2),
    }
  })
}

function springStep(pos, vel, target, stiffness, damping, dt) {
  const force = (target - pos) * stiffness
  const dampForce = -vel * damping
  const newVel = vel + (force + dampForce) * dt
  const newPos = pos + newVel * dt
  return [newPos, newVel]
}

const REST = {
  x: 0, y: 0, rot: 0,
  vx: 0, vy: 0, vrot: 0,
  spreadX: 0, spreadXVel: 0,
  liftY: 0, liftYVel: 0,
  scale: 1, scaleVel: 0,
  opacity: 0.9, opacityVel: 0,
}

const SETTLE_THRESHOLD = 0.002

export default function WindText({
  children,
  as: Tag = 'h2',
  className = '',
  alive = false,
}) {
  const containerRef = useRef(null)
  const animFrameRef = useRef(null)
  const prefersReduced = useRef(false)

  const mouseLocal = useRef({ x: -9999, y: -9999, inside: false })
  const mouseVelocity = useRef(0)
  const lastMouseX = useRef(null)

  const charStates = useRef(null)
  const prevTransforms = useRef(null)
  const cachedCenters = useRef(null)
  const cachedRect = useRef(null)
  const hoverLoopRunning = useRef(false)

  const text = typeof children === 'string' ? children : ''
  const orbitParams = useMemo(() => buildOrbitParams(text.length), [text.length])
  const orbitParamsRef = useRef(orbitParams)
  orbitParamsRef.current = orbitParams

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    prefersReduced.current = mq.matches
    const handler = (e) => { prefersReduced.current = e.matches }
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  useEffect(() => {
    charStates.current = Array.from({ length: text.length }, () => ({ ...REST }))
    prevTransforms.current = new Array(text.length).fill(null)
    cachedCenters.current = null
  }, [text.length])

  // Measure character rest centers once in a single batch (zero layout thrashing in rAF)
  const measureCenters = useCallback(() => {
    const container = containerRef.current
    if (!container) return
    const rect = container.getBoundingClientRect()
    cachedRect.current = rect
    const chars = container.querySelectorAll('[data-wind]')
    const centers = new Array(chars.length)
    for (let i = 0; i < chars.length; i++) {
      const r = chars[i].getBoundingClientRect()
      centers[i] = {
        x: r.left + r.width / 2 - rect.left,
        y: r.top + r.height / 2 - rect.top,
      }
    }
    cachedCenters.current = centers
  }, [])

  useEffect(() => {
    const onResize = () => { cachedCenters.current = null; cachedRect.current = null }
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const updateCharsRef = useRef(null)
  updateCharsRef.current = function updateChars(chars, mx, my, mouseInside, hoverRadius, time, dt, useOrbits) {
    let allSettled = true
    const currentOrbitParams = orbitParamsRef.current
    const centers = cachedCenters.current

    for (let i = 0; i < chars.length; i++) {
      const state = charStates.current[i]
      const charEl = chars[i]

      let targetX = 0
      let targetY = 0
      let targetRot = 0

      if (useOrbits) {
        const orbit = currentOrbitParams[i]
        targetX = Math.sin(time * orbit.freqX + orbit.phaseX) * orbit.radiusX
        targetY = Math.cos(time * orbit.freqY + orbit.phaseY) * orbit.radiusY
        targetRot = Math.sin(time * orbit.rotFreq + orbit.rotPhase) * orbit.rotRadius
      }

      let targetSpreadX = 0
      let targetLiftY = 0
      let targetScale = 1
      let targetOpacity = 0.9

      if (mouseInside && centers && centers[i]) {
        const dx = mx - centers[i].x
        const dy = my - centers[i].y
        const distance = Math.sqrt(dx * dx + dy * dy)
        const influence = Math.max(0, 1 - distance / hoverRadius)
        const smooth = influence * influence * (3 - 2 * influence)

        if (useOrbits && smooth > 0.01) {
          targetX += dx * smooth * 1.2 / hoverRadius
          targetY += dy * smooth * 1.2 / hoverRadius
        }

        const pushDirection = dx > 0 ? -1 : 1
        targetSpreadX = pushDirection * smooth * 12
        targetLiftY = -smooth * 8

        const velocityClamped = Math.max(-8, Math.min(8, mouseVelocity.current))
        targetRot = (useOrbits ? targetRot : 0) + smooth * velocityClamped * 0.5
        targetScale = 1 + smooth * 0.04
        targetOpacity = 0.78 + smooth * 0.22
      }

      const orbStiff = useOrbits ? 12 : 6
      const orbDamp = useOrbits ? 6 : 4.5
      ;[state.x, state.vx] = springStep(state.x, state.vx, targetX, orbStiff, orbDamp, dt)
      ;[state.y, state.vy] = springStep(state.y, state.vy, targetY, orbStiff, orbDamp, dt)
      ;[state.rot, state.vrot] = springStep(state.rot, state.vrot, targetRot, orbStiff, orbDamp, dt)

      const hoverStiff = 5
      const hoverDamp = 4
      ;[state.spreadX, state.spreadXVel] = springStep(state.spreadX, state.spreadXVel, targetSpreadX, hoverStiff, hoverDamp, dt)
      ;[state.liftY, state.liftYVel] = springStep(state.liftY, state.liftYVel, targetLiftY, hoverStiff, hoverDamp, dt)
      ;[state.scale, state.scaleVel] = springStep(state.scale, state.scaleVel, targetScale, hoverStiff, hoverDamp, dt)
      ;[state.opacity, state.opacityVel] = springStep(state.opacity, state.opacityVel, targetOpacity, hoverStiff, hoverDamp, dt)

      if (!useOrbits && !mouseInside) {
        const energy =
          Math.abs(state.vx) + Math.abs(state.vy) + Math.abs(state.vrot) +
          Math.abs(state.spreadXVel) + Math.abs(state.liftYVel) +
          Math.abs(state.scaleVel) + Math.abs(state.opacityVel) +
          Math.abs(state.x) + Math.abs(state.y) + Math.abs(state.rot) +
          Math.abs(state.spreadX) + Math.abs(state.liftY) +
          Math.abs(state.scale - 1) + Math.abs(state.opacity - 0.9)
        if (energy > SETTLE_THRESHOLD) allSettled = false
      } else {
        allSettled = false
      }

      const tx = state.x + state.spreadX
      const ty = state.y + state.liftY
      const tStr = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0) rotate(${state.rot.toFixed(2)}deg) scale(${state.scale.toFixed(3)})`
      const oStr = state.opacity.toFixed(3)

      const prev = prevTransforms.current[i]
      if (prev && prev[0] === tStr && prev[1] === oStr) continue

      if (!prev || prev[0] !== tStr) charEl.style.transform = tStr
      if (!prev || prev[1] !== oStr) charEl.style.opacity = oStr
      prevTransforms.current[i] = [tStr, oStr]
    }

    return allSettled
  }

  // Alive mode: runs only while visible and tab is active
  useEffect(() => {
    if (!alive || prefersReduced.current) return

    let lastTime = performance.now()
    let smoothDt = 1 / 60
    let isVisible = true
    let cachedChars = null

    function start() {
      if (animFrameRef.current || !isVisible || document.hidden) return
      lastTime = performance.now()
      animFrameRef.current = requestAnimationFrame(tick)
    }

    function stop() {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current)
        animFrameRef.current = null
      }
    }

    function tick(now) {
      if (!isVisible || document.hidden) {
        animFrameRef.current = null
        return
      }
      animFrameRef.current = requestAnimationFrame(tick)

      const dtRaw = (now - lastTime) / 1000
      lastTime = now
      smoothDt = smoothDt * 0.9 + Math.min(dtRaw, 0.05) * 0.1

      if (!containerRef.current || !charStates.current) return
      if (!cachedChars || cachedChars.length !== charStates.current.length) {
        cachedChars = containerRef.current.querySelectorAll('[data-wind]')
      }
      if (cachedChars.length !== charStates.current.length) return

      updateCharsRef.current(
        cachedChars,
        mouseLocal.current.x,
        mouseLocal.current.y,
        mouseLocal.current.inside,
        160,
        now / 1000,
        smoothDt,
        true,
      )
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting
        if (isVisible) start()
        else stop()
      },
      { threshold: 0, rootMargin: '120px' },
    )
    if (containerRef.current) observer.observe(containerRef.current)

    const onVis = () => { if (document.hidden) stop(); else start() }
    document.addEventListener('visibilitychange', onVis)
    start()

    return () => {
      stop()
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [alive, text.length])

  const startHoverLoop = useCallback(() => {
    if (alive || hoverLoopRunning.current || prefersReduced.current) return
    hoverLoopRunning.current = true

    let lastTime = performance.now()
    const chars = containerRef.current?.querySelectorAll('[data-wind]')

    function hoverTick(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now

      if (!containerRef.current || !charStates.current || !chars || chars.length !== charStates.current.length) {
        hoverLoopRunning.current = false
        animFrameRef.current = null
        return
      }

      const settled = updateCharsRef.current(
        chars,
        mouseLocal.current.x,
        mouseLocal.current.y,
        mouseLocal.current.inside,
        160,
        0,
        dt,
        false,
      )

      if (settled) {
        hoverLoopRunning.current = false
        animFrameRef.current = null
        return
      }
      animFrameRef.current = requestAnimationFrame(hoverTick)
    }

    animFrameRef.current = requestAnimationFrame(hoverTick)
  }, [alive])

  const handleMouseEnter = useCallback(() => {
    if (prefersReduced.current) return
    measureCenters()
  }, [measureCenters])

  const handleMouseMove = useCallback((e) => {
    if (prefersReduced.current || !containerRef.current) return
    if (!cachedRect.current || !cachedCenters.current) measureCenters()
    const rect = cachedRect.current
    if (!rect) return

    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    if (lastMouseX.current !== null) {
      const raw = x - lastMouseX.current
      mouseVelocity.current += (raw - mouseVelocity.current) * 0.3
    }
    lastMouseX.current = x
    mouseLocal.current = { x, y, inside: true }

    if (!alive) startHoverLoop()
  }, [alive, startHoverLoop, measureCenters])

  const handleMouseLeave = useCallback(() => {
    lastMouseX.current = null
    mouseVelocity.current = 0
    mouseLocal.current = { x: -9999, y: -9999, inside: false }
  }, [])

  useEffect(() => {
    if (alive) return
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    }
  }, [alive])

  return (
    <Tag
      ref={containerRef}
      data-smear=""
      className={className}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ overflow: 'visible', lineHeight: 1.35 }}
    >
      {text.split('').map((char, i) => (
        <span
          key={i}
          data-wind
          style={{
            display: 'inline-block',
            willChange: alive ? 'transform' : undefined,
            verticalAlign: 'baseline',
            opacity: 0.9,
          }}
        >
          {char === ' ' ? '\u00A0' : char}
        </span>
      ))}
    </Tag>
  )
}
