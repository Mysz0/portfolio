import { useRef, useState, useEffect, useCallback } from 'react'

/* ── ProjectDeck ────────────────────────────────────────────
   Clean, frameless-edge floating covers driven by a calm,
   critically-damped spring engine. No fake bezels, no hanging
   rods, no muddy floor glows, and no nervous cursor jiggle.

   Drag, flick, trackpad sideways-scroll, or click any flanking
   cover. Pauses rAF automatically when offscreen or hidden.  */

function springStep(x, v, target, stiffness, damping, dt) {
  const a = (target - x) * stiffness - v * damping
  const nv = v + a * dt
  return [x + nv * dt, nv]
}

/* ── Clean project covers with calm, restrained micro-life ── */

function CoverPeek({ active, pressed, eyeRef }) {
  const [blink, setBlink] = useState(false)

  useEffect(() => {
    if (!active) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let timer
    let unblink
    const loop = () => {
      timer = setTimeout(() => {
        setBlink(true)
        unblink = setTimeout(() => setBlink(false), 125)
        loop()
      }, 2800 + Math.random() * 3000)
    }
    loop()
    return () => {
      clearTimeout(timer)
      clearTimeout(unblink)
    }
  }, [active])

  const eyeScaleY = pressed ? 0.35 : blink ? 0.14 : 1

  return (
    <div className="w-full h-full bg-[#0e0f11] flex items-center justify-center relative select-none">
      <div
        className="w-[74%] h-[74%] rounded-[24%] flex items-center justify-center"
        style={{
          background: 'radial-gradient(circle at 50% 35%, #16181e, #0a0b0d 82%)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06), 0 12px 24px rgba(0,0,0,0.6)',
        }}
      >
        <div
          className="w-[56%] h-[34%] rounded-full bg-[#191c22] flex items-center justify-center"
          style={{
            boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.07), 0 4px 12px rgba(0,0,0,0.55)',
          }}
        >
          <div ref={eyeRef} className="flex items-center gap-[10px] sm:gap-[12px]" style={{ willChange: 'transform' }}>
            {[0, 1].map((idx) => (
              <span
                key={idx}
                className="block w-[16px] sm:w-[19px] h-[11px] sm:h-[13px] rounded-full bg-[#EDE8DF]"
                style={{
                  transform: `scaleY(${eyeScaleY})`,
                  transition: 'transform 130ms cubic-bezier(0.23, 1, 0.32, 1)',
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function CoverDeveloperCore({ active, hovered, pressed }) {
  const [slashDown, setSlashDown] = useState(false)

  useEffect(() => {
    if (!active) return
    const onKeyDown = (e) => { if (e.key === '/') setSlashDown(true) }
    const onKeyUp = (e) => { if (e.key === '/') setSlashDown(false) }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [active])

  const tools = [
    'palette', 'password', 'qr code', 'colour',
    'json', 'diff', 'markdown', 'units',
    'lorem', 'timer', 'stack',
  ]
  const depressed = pressed || slashDown

  return (
    <div className="w-full h-full bg-[#050505] p-[8%] flex flex-col justify-between select-none text-left">
      <div>
        <div className="font-mono font-bold text-[19px] sm:text-[22px] leading-none text-white tracking-tight">
          hyruki tools
        </div>
        <div className="font-mono text-[6px] sm:text-[6.8px] text-[#848484] mt-1 whitespace-nowrap">
          browser utilities. no data leaves your device.
        </div>
      </div>

      <div className="flex flex-col items-center my-auto">
        <div
          className="w-[62px] h-[62px] sm:w-[74px] sm:h-[74px] rounded-[11px] flex items-center justify-center p-[6px]"
          style={{
            background: '#0d0d0d',
            border: `1.5px solid ${hovered || depressed ? '#424242' : '#2b2b2b'}`,
            transform: depressed ? 'translateY(2px) scale(0.96)' : 'translateY(0) scale(1)',
            boxShadow: depressed ? '0 2px 6px rgba(0,0,0,0.85)' : '0 6px 14px rgba(0,0,0,0.75)',
            transition: 'transform 150ms cubic-bezier(0.23, 1, 0.32, 1), border-color 200ms ease',
          }}
        >
          <div className="w-full h-full rounded-[7px] bg-[#161616] flex items-center justify-center font-mono text-[32px] sm:text-[38px] text-[#f2f2f2] leading-none">
            /
          </div>
        </div>
        <span className="font-mono text-[8px] sm:text-[9px] text-[#7a7a7a] mt-2">search</span>
      </div>

      <div className="grid grid-cols-4 gap-x-1 gap-y-1 font-mono text-[5.5px] sm:text-[6.5px] leading-tight">
        {tools.map((t, i) => (
          <div key={t} className="truncate">
            <span className="text-[#4a4a4a] mr-1">{String(i + 1).padStart(2, '0')}</span>
            <span className="text-[#9e9e9e]">{t}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function CoverStackConfig({ active, hovered, pressed }) {
  const layers = ['BACKEND', 'STYLING', 'FRONTEND', 'RUNTIME']
  const spread = pressed ? -1.5 : active && hovered ? 3.2 : active ? 1 : 0

  return (
    <svg viewBox="0 0 260 260" className="w-full h-full block select-none" aria-hidden="true">
      <defs>
        <linearGradient id="sc-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#08090f" />
          <stop offset="100%" stopColor="#0b0b12" />
        </linearGradient>
        <radialGradient id="sc-g1" cx="16%" cy="18%" r="52%">
          <stop offset="0%" stopColor="rgba(45,70,165,0.34)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
        <radialGradient id="sc-g2" cx="88%" cy="86%" r="54%">
          <stop offset="0%" stopColor="rgba(104,44,142,0.28)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
        <pattern id="sc-dots" width="12" height="12" patternUnits="userSpaceOnUse">
          <circle cx="6" cy="6" r="0.65" fill="rgba(255,255,255,0.09)" />
        </pattern>
      </defs>

      <rect width="260" height="260" fill="url(#sc-bg)" />
      <rect width="260" height="260" fill="url(#sc-g1)" />
      <rect width="260" height="260" fill="url(#sc-g2)" />
      <rect width="260" height="260" fill="url(#sc-dots)" />

      <text
        x="130"
        y="46"
        textAnchor="middle"
        fill="#ecebf0"
        style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontWeight: 600, fontSize: '28px' }}
      >
        Tech Stack
      </text>
      <text
        x="130"
        y="72"
        textAnchor="middle"
        fill="#ecebf0"
        style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontWeight: 600, fontSize: '28px' }}
      >
        Architect
      </text>
      <text
        x="130"
        y="90"
        textAnchor="middle"
        fill="#8b8b96"
        style={{ fontFamily: 'Sora, system-ui, sans-serif', fontSize: '6.8px' }}
      >
        Select your technologies. Get the commands. Ship it.
      </text>

      {layers.map((label, i) => {
        const cy = 216 - i * 25
        const dy = (1.5 - i) * spread
        const w = 82
        const h = 38
        const top = i === 3
        return (
          <g
            key={label}
            style={{
              transform: `translateY(${dy.toFixed(1)}px)`,
              transition: `transform ${260 + i * 30}ms cubic-bezier(0.23, 1, 0.32, 1)`,
            }}
          >
            <polygon
              points={`130,${cy - h / 2} ${130 + w},${cy} 130,${cy + h / 2} ${130 - w},${cy}`}
              fill={top ? '#1f2130' : '#12131c'}
              stroke={top ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.16)'}
              strokeWidth="1"
            />
            <text
              x="130"
              y={cy + 2.6}
              textAnchor="middle"
              fill={top ? '#e6e7f2' : '#7b7c90'}
              style={{ fontFamily: 'Sora, system-ui, sans-serif', fontWeight: 600, fontSize: '7.5px', letterSpacing: '0.08em' }}
            >
              {label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

function ProjectArtwork({ p, active, hovered, pressed, eyeRef, innerRef }) {
  if (p.id === 'peek') {
    return <CoverPeek active={active} pressed={pressed} eyeRef={eyeRef} />
  }
  if (p.cover?.draw === 'developerCore') {
    return <CoverDeveloperCore active={active} hovered={hovered} pressed={pressed} />
  }
  if (p.cover?.draw === 'stackConfig') {
    return <CoverStackConfig active={active} hovered={hovered} pressed={pressed} />
  }

  const scale = p.cover?.scale ?? 1
  return (
    <div
      className="w-full h-full flex items-center justify-center overflow-hidden select-none"
      style={{ background: p.cover?.bg ?? '#0e0e0d' }}
    >
      <img
        ref={innerRef}
        src={p.cover.src}
        alt={p.title}
        draggable={false}
        className={scale === 1 ? 'w-full h-full object-cover' : 'object-contain'}
        style={
          scale === 1
            ? { transform: p.id === 'sanctuary' ? 'scale(1.04)' : undefined, willChange: 'transform' }
            : { width: `${scale * 100}%`, height: `${scale * 100}%`, willChange: 'transform' }
        }
      />
    </div>
  )
}

export default function ProjectDeck({ projects, active, onPick }) {
  const stageRef = useRef(null)
  const [hovered, setHovered] = useState(-1)
  const [pressedIdx, setPressedIdx] = useState(-1)
  const [isCompact, setIsCompact] = useState(false)

  const unitRefs = useRef([])
  const dimRefs = useRef([])
  const innerRefs = useRef([])
  const eyeRef = useRef(null)

  const sim = useRef({
    target: active,
    pos: active,
    posVel: 0,
    dragging: false,
    dragStartX: 0,
    dragStartPos: active,
    dragLastX: 0,
    dragLastT: 0,
    dragVel: 0,
    moved: false,
    hovered: -1,
    pressed: -1,
    pointerX: 0,
    pointerY: 0,
    pointerInside: false,
    rect: null,
    compact: false,
    reduced: false,
    boards: projects.map(() => ({
      tiltX: 0,
      tiltXVel: 0,
      tiltY: 0,
      tiltYVel: 0,
      scale: 1,
      scaleVel: 0,
      dim: 0,
      eyeX: 0,
      eyeY: 0,
    })),
  })

  useEffect(() => {
    sim.current.target = active
  }, [active])

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)')
    const sync = () => {
      sim.current.compact = mq.matches
      setIsCompact(mq.matches)
    }
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  // Smooth continuous trackpad sideways scroll
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    let wheelTimer
    const onWheel = (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      const s = sim.current
      if (s.dragging) return
      const stepPx = s.compact ? 220 : 280
      const delta = e.deltaX / stepPx
      s.pos = Math.max(-0.28, Math.min(projects.length - 1 + 0.28, s.pos + delta))
      s.posVel = Math.max(-6, Math.min(6, delta * 28))
      const nearest = Math.max(0, Math.min(projects.length - 1, Math.round(s.pos)))
      s.target = nearest
      if (nearest !== active) onPick(nearest)
      clearTimeout(wheelTimer)
      wheelTimer = setTimeout(() => {
        const snap = Math.max(0, Math.min(projects.length - 1, Math.round(s.pos)))
        s.target = snap
        onPick(snap)
      }, 95)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      el.removeEventListener('wheel', onWheel)
      clearTimeout(wheelTimer)
    }
  }, [projects.length, active, onPick])

  // Calm critically-damped physics loop — zero React re-renders per frame, sleeps offscreen
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    sim.current.reduced = reduced

    let rafId = null
    let visible = false
    let last = performance.now()

    function applyFrame(dt, now) {
      const s = sim.current
      const t = now / 1000
      const firstGap = s.compact ? 226 : 292
      const sideGap = s.compact ? 176 : 218

      // Critically damped track spring (2 * sqrt(145) ≈ 24.1 → buttery arrival, zero bounce jitter)
      if (!s.dragging) {
        if (reduced) {
          s.pos = s.target
          s.posVel = 0
        } else {
          ;[s.pos, s.posVel] = springStep(s.pos, s.posVel, s.target, 145, 24.2, dt)
        }
      }

      for (let i = 0; i < projects.length; i++) {
        const b = s.boards[i]
        const unit = unitRefs.current[i]
        if (!unit) continue

        const d = i - s.pos
        const ad = Math.abs(d)
        const side = Math.sign(d)
        const isFront = ad < 0.45
        const isHovered = s.hovered === i
        const isPressed = s.pressed === i

        // Restrained, velvety cursor tilt on the centered active cover only (never nervous)
        const wantTiltY = !reduced && s.pointerInside && isFront && isHovered ? s.pointerX * 2.8 : 0
        const wantTiltX = !reduced && s.pointerInside && isFront && isHovered ? -s.pointerY * 2.4 : 0
        ;[b.tiltY, b.tiltYVel] = springStep(b.tiltY, b.tiltYVel, wantTiltY, 75, 17.5, dt)
        ;[b.tiltX, b.tiltXVel] = springStep(b.tiltX, b.tiltXVel, wantTiltX, 75, 17.5, dt)

        // Subtle tactile press weight only — no jumpy hover leaps
        const baseScale = ad < 1 ? 1 - ad * 0.1 : Math.max(0.82, 0.9 - (ad - 1) * 0.06)
        const wantScale = isPressed ? baseScale * 0.978 : baseScale
        ;[b.scale, b.scaleVel] = springStep(b.scale, b.scaleVel, wantScale, 220, 29, dt)

        // Clean 3D perspective layout (no rotateZ hanging wobble)
        const x = ad < 1 ? d * firstGap : side * (firstGap + (ad - 1) * sideGap)
        const z = ad < 1 ? (1 - ad) * 32 - ad * 68 : -68 - (ad - 1) * 65
        const baseRotY = ad < 1 ? -d * 24 : -side * (24 + Math.min(ad - 1, 1.2) * 6)
        const rotY = baseRotY + b.tiltY
        const rotX = b.tiltX
        const opacity = Math.max(0, Math.min(1, 1 - Math.max(0, ad - 1.15) * 1.45))

        unit.style.opacity = opacity.toFixed(3)
        unit.style.zIndex = String(Math.round(50 - ad * 10))
        unit.style.pointerEvents = opacity > 0.1 ? 'auto' : 'none'
        unit.style.transform =
          `perspective(1100px) translate3d(${x.toFixed(2)}px, 0px, ${z.toFixed(2)}px) ` +
          `rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg) scale(${b.scale.toFixed(4)})`

        // Smooth dim veil on flanking cards (gently lifts on hover so clickability is obvious)
        const wantDim = isFront
          ? Math.max(0, ad * 0.32)
          : isHovered
            ? 0.16
            : Math.min(0.5, 0.32 + ad * 0.08)
        b.dim += (wantDim - b.dim) * Math.min(1, dt * 10)
        const dim = dimRefs.current[i]
        if (dim) dim.style.opacity = b.dim.toFixed(3)

        // Calm inner cover details
        if (projects[i].id === 'peek' && eyeRef.current) {
          const tx = s.pointerInside && isFront ? s.pointerX * 5.5 : Math.sin(t * 0.45) * 1.2
          const ty = s.pointerInside && isFront ? s.pointerY * 3.5 : Math.cos(t * 0.35) * 0.6
          b.eyeX += (tx - b.eyeX) * Math.min(1, dt * 7)
          b.eyeY += (ty - b.eyeY) * Math.min(1, dt * 7)
          eyeRef.current.style.transform = `translate3d(${b.eyeX.toFixed(2)}px, ${b.eyeY.toFixed(2)}px, 0)`
        } else if (projects[i].id === 'sanctuary' && innerRefs.current[i]) {
          const px = -b.tiltY * 1.0
          const py = b.tiltX * 1.0
          innerRefs.current[i].style.transform = `scale(1.04) translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0)`
        }
      }
    }

    function tick(now) {
      if (!visible || document.hidden) {
        rafId = null
        return
      }
      rafId = requestAnimationFrame(tick)
      const dt = Math.min((now - last) / 1000, 0.04)
      last = now
      applyFrame(dt, now)
    }

    function start() {
      if (rafId || !visible || document.hidden) return
      last = performance.now()
      rafId = requestAnimationFrame(tick)
    }

    function stop() {
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = null
      }
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible) {
          applyFrame(1 / 60, performance.now())
          start()
        } else {
          stop()
        }
      },
      { threshold: 0, rootMargin: '120px 0px' },
    )
    observer.observe(el)

    const onVis = () => { if (document.hidden) stop(); else start() }
    const onResize = () => { sim.current.rect = null }
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('resize', onResize, { passive: true })

    applyFrame(1 / 60, performance.now())

    return () => {
      stop()
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('resize', onResize)
    }
  }, [projects])

  const onPointerDown = useCallback((e) => {
    if (e.button !== 0) return
    const s = sim.current
    const now = performance.now()
    s.dragging = true
    s.moved = false
    s.dragStartX = e.clientX
    s.dragStartPos = s.pos
    s.dragLastX = e.clientX
    s.dragLastT = now
    s.dragVel = 0
    s.rect = stageRef.current?.getBoundingClientRect() ?? null
  }, [])

  const onPointerMove = useCallback((e) => {
    const s = sim.current
    if (!s.rect && stageRef.current) s.rect = stageRef.current.getBoundingClientRect()
    const r = s.rect
    if (r && r.width > 0 && r.height > 0) {
      s.pointerX = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2))
      s.pointerY = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2))
      s.pointerInside = true
    }

    if (s.dragging) {
      const dx = e.clientX - s.dragStartX
      if (!s.moved && Math.abs(dx) > 5) {
        s.moved = true
        s.pressed = -1
        setPressedIdx(-1)
        stageRef.current?.setPointerCapture?.(e.pointerId)
      }
      if (s.moved) {
        const now = performance.now()
        const stepPx = s.compact ? 220 : 280
        let rawPos = s.dragStartPos - dx / stepPx
        const max = projects.length - 1
        if (rawPos < 0) rawPos *= 0.25
        else if (rawPos > max) rawPos = max + (rawPos - max) * 0.25

        const dt = Math.max((now - s.dragLastT) / 1000, 0.004)
        const instVel = -(e.clientX - s.dragLastX) / stepPx / dt
        s.dragVel = s.dragVel * 0.6 + instVel * 0.4
        s.pos = rawPos
        s.posVel = Math.max(-7, Math.min(7, s.dragVel))
        s.dragLastX = e.clientX
        s.dragLastT = now
      }
    }
  }, [projects.length])

  const finishDrag = useCallback((e) => {
    const s = sim.current
    s.pressed = -1
    setPressedIdx(-1)
    if (!s.dragging) return
    s.dragging = false
    if (s.moved) {
      const projected = s.pos + s.dragVel * 0.12
      const next = Math.max(0, Math.min(projects.length - 1, Math.round(projected)))
      s.target = next
      s.posVel = Math.max(-7, Math.min(7, s.dragVel * 0.75))
      onPick(next)
      if (stageRef.current?.hasPointerCapture?.(e.pointerId)) {
        stageRef.current.releasePointerCapture(e.pointerId)
      }
    }
  }, [projects.length, onPick])

  const onPointerLeave = useCallback(() => {
    const s = sim.current
    s.pointerInside = false
    s.rect = null
    s.hovered = -1
    s.pressed = -1
    setHovered(-1)
    setPressedIdx(-1)
  }, [])

  const boxSize = isCompact ? 204 : 254

  return (
    <div
      ref={stageRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onPointerLeave={onPointerLeave}
      className="relative h-[264px] sm:h-[320px] -mx-6 sm:-mx-8 overflow-hidden select-none touch-pan-y cursor-grab active:cursor-grabbing"
      style={{
        maskImage: 'linear-gradient(to right, transparent 0%, #000 14%, #000 86%, transparent 100%)',
        WebkitMaskImage: 'linear-gradient(to right, transparent 0%, #000 14%, #000 86%, transparent 100%)',
      }}
      aria-hidden="true"
    >
      <div className="relative w-full h-full">
        {projects.map((p, i) => {
          const isActive = i === active
          const isHovered = i === hovered
          const isPressed = i === pressedIdx

          return (
            <div
              key={p.id}
              ref={(el) => { unitRefs.current[i] = el }}
              data-active={isActive}
              onPointerEnter={() => {
                sim.current.hovered = i
                setHovered(i)
              }}
              onPointerLeave={() => {
                if (sim.current.hovered === i) sim.current.hovered = -1
                setHovered((h) => (h === i ? -1 : h))
              }}
              onPointerDown={() => {
                sim.current.pressed = i
                setPressedIdx(i)
              }}
              onClick={() => {
                if (sim.current.moved) return
                onPick(i)
              }}
              className="deck-unit absolute left-1/2 top-1/2 cursor-pointer"
              style={{
                width: `${boxSize}px`,
                height: `${boxSize}px`,
                marginLeft: `${-boxSize / 2}px`,
                marginTop: `${-boxSize / 2}px`,
                willChange: 'transform, opacity',
              }}
            >
              <div className="deck-card w-full h-full">
                <ProjectArtwork
                  p={p}
                  active={isActive}
                  hovered={isHovered}
                  pressed={isPressed}
                  eyeRef={p.id === 'peek' ? eyeRef : undefined}
                  innerRef={(el) => { innerRefs.current[i] = el }}
                />
                <span ref={(el) => { dimRefs.current[i] = el }} className="deck-dim" />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
