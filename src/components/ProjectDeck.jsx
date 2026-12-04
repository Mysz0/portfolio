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

const XD_CHARMS = [
  { id: 'disco', src: '/library/xd-disco.png', u: 0.19, k: 26, c: 2.35 },
  { id: 'heart', src: '/library/xd-heart.png', u: 0.395, k: 33, c: 2.6 },
  { id: 'star', src: '/library/xd-star.png', u: 0.605, k: 39, c: 2.8 },
  { id: 'moon', src: '/library/xd-moon.png', u: 0.81, k: 30, c: 2.5 },
]
const XD_LINKS = 31

function bezierPoint(u, p1x, p1y) {
  const mt = 1 - u
  const p0x = -14
  const p0y = 100
  const p2x = 274
  const p2y = 100
  const x = mt * mt * p0x + 2 * mt * u * p1x + u * u * p2x
  const y = mt * mt * p0y + 2 * mt * u * p1y + u * u * p2y
  const dx = 2 * mt * (p1x - p0x) + 2 * u * (p2x - p1x)
  const dy = 2 * mt * (p1y - p0y) + 2 * u * (p2y - p1y)
  return { x, y, deg: (Math.atan2(dy, dx) * 180) / Math.PI }
}

function CoverXd({ p, active, innerRef }) {
  const wrapRef = useRef(null)
  const shadowPathRef = useRef(null)
  const linkRefs = useRef([])
  const ringRefs = useRef([])
  const charmRefs = useRef([])
  const physRef = useRef({
    sway: 0,
    swayV: 0,
    sag: 0,
    sagV: 0,
    charms: XD_CHARMS.map(() => ({ a: 0, v: 0 })),
    prevX: null,
    prevY: null,
    rect: null,
    raf: null,
    last: 0,
  })

  const paint = useCallback(() => {
    const st = physRef.current
    const p1x = 130 + st.sway
    const p1y = 178 + st.sag

    if (shadowPathRef.current) {
      shadowPathRef.current.setAttribute('d', `M -14 103 Q ${p1x.toFixed(1)} ${(p1y + 4).toFixed(1)} 274 103`)
    }

    for (let i = 0; i < XD_LINKS; i++) {
      const el = linkRefs.current[i]
      if (!el) continue
      const u = (i + 0.5) / XD_LINKS
      const pt = bezierPoint(u, p1x, p1y)
      el.setAttribute('transform', `translate(${pt.x.toFixed(2)} ${pt.y.toFixed(2)}) rotate(${pt.deg.toFixed(1)})`)
    }

    for (let i = 0; i < XD_CHARMS.length; i++) {
      const pt = bezierPoint(XD_CHARMS[i].u, p1x, p1y)
      const ring = ringRefs.current[i]
      if (ring) {
        ring.setAttribute('transform', `translate(${pt.x.toFixed(2)} ${(pt.y + 2.2).toFixed(2)})`)
      }
      const ch = charmRefs.current[i]
      if (ch) {
        const tx = (pt.x / 260) * 400
        const ty = ((pt.y + 3.2) / 260) * 400
        ch.style.transform = `translate3d(${tx.toFixed(2)}%, ${ty.toFixed(2)}%, 0) rotate(${st.charms[i].a.toFixed(2)}deg)`
      }
    }
  }, [])

  const wake = useCallback(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const st = physRef.current
    if (st.raf) return
    st.last = performance.now()
    const step = (now) => {
      const dt = Math.min((now - st.last) / 1000, 0.04)
      st.last = now

      // Chain catenary spring
      const aSway = -44 * st.sway - 6.8 * st.swayV
      st.swayV += aSway * dt
      st.sway += st.swayV * dt

      const aSag = -56 * st.sag - 8.2 * st.sagV
      st.sagV += aSag * dt
      st.sag += st.sagV * dt

      let energy = Math.abs(st.sway) + Math.abs(st.swayV) + Math.abs(st.sag) + Math.abs(st.sagV)

      // Independent damped pendulum per charm, subtly coupled to chain acceleration
      for (let i = 0; i < XD_CHARMS.length; i++) {
        const c = st.charms[i]
        const cfg = XD_CHARMS[i]
        const acc = -cfg.k * c.a - cfg.c * c.v - aSway * 0.14
        c.v += acc * dt
        c.a = Math.max(-28, Math.min(28, c.a + c.v * dt))
        energy += Math.abs(c.a) + Math.abs(c.v)
      }

      paint()

      if (energy > 0.025 && !document.hidden) {
        st.raf = requestAnimationFrame(step)
      } else {
        st.sway = 0
        st.swayV = 0
        st.sag = 0
        st.sagV = 0
        for (let i = 0; i < st.charms.length; i++) {
          st.charms[i].a = 0
          st.charms[i].v = 0
        }
        paint()
        st.raf = null
      }
    }
    st.raf = requestAnimationFrame(step)
  }, [paint])

  useEffect(() => {
    paint()
    return () => {
      if (physRef.current.raf) {
        cancelAnimationFrame(physRef.current.raf)
        physRef.current.raf = null
      }
    }
  }, [paint])

  // Gentle settle wave when xd becomes the active centered card
  useEffect(() => {
    if (!active) return
    const st = physRef.current
    st.swayV += 14
    st.sagV += 9
    st.charms.forEach((c, idx) => {
      c.v += (idx % 2 === 0 ? 1 : -1) * 18 + 14
    })
    wake()
  }, [active, wake])

  const onEnter = useCallback((e) => {
    const st = physRef.current
    const r = wrapRef.current?.getBoundingClientRect()
    if (!r || r.width === 0) return
    st.rect = r
    const nx = (e.clientX - r.left) / r.width
    const ny = (e.clientY - r.top) / r.height
    st.prevX = nx
    st.prevY = ny
    const dir = nx < 0.5 ? 1 : -1
    st.swayV += dir * 16
    st.sagV += 10
    st.charms.forEach((c, i) => {
      const dist = Math.abs(nx - XD_CHARMS[i].u)
      const w = Math.exp(-dist * dist * 16)
      c.v += -dir * (22 + 52 * w)
    })
    wake()
  }, [wake])

  const onMove = useCallback((e) => {
    const st = physRef.current
    const r = st.rect || wrapRef.current?.getBoundingClientRect()
    if (!r || r.width === 0) return
    st.rect = r
    const nx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))
    const ny = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))
    if (st.prevX == null) {
      st.prevX = nx
      st.prevY = ny
      return
    }
    const dx = nx - st.prevX
    const dy = ny - st.prevY
    st.prevX = nx
    st.prevY = ny
    if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return

    // Stronger response when brushing across the chain & charms band (y ~ 0.35..0.82)
    const band = Math.exp(-Math.pow((ny - 0.57) / 0.28, 2))
    const boost = 0.35 + 0.85 * band
    st.swayV = Math.max(-70, Math.min(70, st.swayV + dx * 160 * boost))
    st.sagV = Math.max(-55, Math.min(55, st.sagV + (dy * 120 + Math.abs(dx) * 45) * boost))

    for (let i = 0; i < XD_CHARMS.length; i++) {
      const dist = Math.abs(nx - XD_CHARMS[i].u)
      const prox = Math.exp(-dist * dist * 24)
      const impulse = (-dx * 520 * (0.18 + prox) + dy * (nx < XD_CHARMS[i].u ? -70 : 70) * prox) * boost
      st.charms[i].v = Math.max(-210, Math.min(210, st.charms[i].v + impulse))
    }
    wake()
  }, [wake])

  const onLeave = useCallback(() => {
    const st = physRef.current
    st.prevX = null
    st.prevY = null
    st.rect = null
  }, [])

  return (
    <div
      ref={wrapRef}
      onPointerEnter={onEnter}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="w-full h-full relative overflow-hidden select-none"
      style={{ background: p.cover?.bg ?? '#162447' }}
    >
      <img
        ref={innerRef}
        src={p.cover.src}
        alt={p.title}
        draggable={false}
        className="w-full h-full object-cover pointer-events-none"
        style={{ transform: 'scale(1.04)', willChange: 'transform' }}
      />

      <span
        className="absolute top-[9%] left-[9.5%] font-bold text-[34px] sm:text-[40px] leading-none tracking-[-0.04em] text-[#eef1f7] pointer-events-none"
        style={{ textShadow: '0 2px 14px rgba(8, 16, 36, 0.35)' }}
      >
        xd
      </span>

      {/* Live catenary silver cable chain */}
      <svg
        viewBox="0 0 260 260"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="xd-silver" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="50%" stopColor="#d8e0ef" />
            <stop offset="100%" stopColor="#7c89a3" />
          </linearGradient>
          <linearGradient id="xd-wire" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#e2e8f5" />
            <stop offset="100%" stopColor="#8592ad" />
          </linearGradient>
        </defs>

        <path
          ref={shadowPathRef}
          d="M -14 103 Q 130 182 274 103"
          fill="none"
          stroke="rgba(10, 20, 48, 0.18)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {Array.from({ length: XD_LINKS }, (_, i) => {
          const flat = i % 2 === 0
          return (
            <g key={i} ref={(el) => { linkRefs.current[i] = el }}>
              {flat ? (
                <>
                  <rect
                    x="-5.8"
                    y="-2.8"
                    width="11.6"
                    height="5.6"
                    rx="2.8"
                    fill="none"
                    stroke="rgba(22, 34, 62, 0.45)"
                    strokeWidth="2.4"
                  />
                  <rect
                    x="-5.8"
                    y="-2.8"
                    width="11.6"
                    height="5.6"
                    rx="2.8"
                    fill="none"
                    stroke="url(#xd-silver)"
                    strokeWidth="1.65"
                  />
                </>
              ) : (
                <>
                  <rect x="-5.4" y="-1.5" width="10.8" height="3.0" rx="1.5" fill="rgba(22, 34, 62, 0.45)" />
                  <rect x="-5.0" y="-1.05" width="10.0" height="2.1" rx="1.05" fill="url(#xd-wire)" />
                </>
              )}
            </g>
          )
        })}

        {XD_CHARMS.map((ch, i) => (
          <g key={ch.id} ref={(el) => { ringRefs.current[i] = el }}>
            <ellipse cx="0" cy="0" rx="1.7" ry="3.2" fill="none" stroke="rgba(22, 34, 62, 0.45)" strokeWidth="2.0" />
            <ellipse cx="0" cy="0" rx="1.7" ry="3.2" fill="none" stroke="url(#xd-wire)" strokeWidth="1.3" />
          </g>
        ))}
      </svg>

      {/* Four real studio-lit 3D metallic charms hanging on damped pendulums */}
      {XD_CHARMS.map((ch, i) => (
        <img
          key={ch.id}
          ref={(el) => { charmRefs.current[i] = el }}
          src={ch.src}
          alt=""
          draggable={false}
          className="absolute left-0 top-0 w-[25%] h-[25%] object-contain pointer-events-none"
          style={{
            marginLeft: '-12.5%',
            marginTop: '-2.53%',
            transformOrigin: '50% 10.1%',
            willChange: 'transform',
          }}
        />
      ))}
    </div>
  )
}

const FIDGET_SLOTS = [
  { x: 104.66, y: 104.66 }, // TL (33.7%, 33.7%)
  { x: 205.9, y: 104.66 },  // TR (66.3%, 33.7%)
  { x: 104.66, y: 205.9 },  // BL (33.7%, 66.3%)
  { x: 205.9, y: 205.9 },   // BR (66.3%, 66.3%)
]

const FIDGET_SLICES = [
  [0, 1], // top row
  [2, 3], // bottom row
  [0, 2], // left col
  [1, 3], // right col
]

function FidgetGlyph({ kind }) {
  if (kind === 'circle') {
    return (
      <svg viewBox="0 0 9 9" className="w-full h-full block" shapeRendering="crispEdges" aria-hidden="true">
        <path fill="#f0c996" d="M3 1h3v1h1v1h1v3H7v1H6v1H3V7H2V6H1V3h1V2h1z" />
      </svg>
    )
  }
  if (kind === 'plus') {
    return (
      <svg viewBox="0 0 9 9" className="w-full h-full block" shapeRendering="crispEdges" aria-hidden="true">
        <path fill="#f0c996" d="M4 1h1v3h3v1H5v3H4V5H1V4h3z" />
      </svg>
    )
  }
  if (kind === 'diamond') {
    return (
      <svg viewBox="0 0 9 9" className="w-full h-full block" shapeRendering="crispEdges" aria-hidden="true">
        <path fill="#f0c996" d="M4 0h1v1h1v1h1v1h1v1h1v1H8v1H7v1H6v1H5v1H4V8H3V7H2V6H1V5H0V4h1V3h1V2h1V1h1z" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 9 9" className="w-full h-full block" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="1" y="1" width="7" height="7" fill="#2ea854" />
    </svg>
  )
}

const FIDGET_GLYPHS = ['circle', 'plus', 'diamond', 'square']

function CoverFidget({ active, hovered, pressed }) {
  const [tiles, setTiles] = useState(() =>
    FIDGET_GLYPHS.map((kind, i) => ({ kind, slot: i, rot: 0, depth: 0 })),
  )
  const lastMoveRef = useRef({ kind: '', idx: -1 })
  const depthTimerRef = useRef(null)
  const prevHoverRef = useRef(false)
  const prevPressRef = useRef(false)

  const performMove = useCallback((preferred) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    clearTimeout(depthTimerRef.current)

    const roll = Math.random()
    const mode = preferred || (roll < 0.5 ? 'single' : roll < 0.86 ? 'slice' : 'orbit')
    const dir = Math.random() < 0.5 ? 90 : -90

    if (mode === 'single') {
      // Independent staggered cubie quarter-turn (never repeats the same cubie twice)
      let idx = Math.floor(Math.random() * 4)
      if (idx === lastMoveRef.current.idx) idx = (idx + 1 + Math.floor(Math.random() * 3)) % 4
      lastMoveRef.current = { kind: 'single', idx }
      setTiles((prev) =>
        prev.map((t, i) => (i === idx ? { ...t, rot: t.rot + dir, depth: 0 } : { ...t, depth: 0 })),
      )
    } else if (mode === 'slice') {
      // 2-tile Rubik's row or column turn with subtle front/back depth pass
      let sIdx = Math.floor(Math.random() * FIDGET_SLICES.length)
      if (lastMoveRef.current.kind === 'slice' && sIdx === lastMoveRef.current.idx) {
        sIdx = (sIdx + 1) % FIDGET_SLICES.length
      }
      lastMoveRef.current = { kind: 'slice', idx: sIdx }
      const [sA, sB] = FIDGET_SLICES[sIdx]
      setTiles((prev) =>
        prev.map((t) => {
          if (t.slot === sA) return { ...t, slot: sB, rot: t.rot + dir, depth: 1 }
          if (t.slot === sB) return { ...t, slot: sA, rot: t.rot + dir, depth: -1 }
          return { ...t, depth: 0 }
        }),
      )
      depthTimerRef.current = setTimeout(() => {
        setTiles((prev) => prev.map((t) => (t.depth !== 0 ? { ...t, depth: 0 } : t)))
      }, 240)
    } else {
      // Full 2x2 face quarter-turn orbit around center
      lastMoveRef.current = { kind: 'orbit', idx: -1 }
      const cw = dir > 0
      const nextSlot = cw ? [1, 3, 0, 2] : [2, 0, 3, 1]
      setTiles((prev) =>
        prev.map((t) => ({ ...t, slot: nextSlot[t.slot], rot: t.rot + dir, depth: 0 })),
      )
    }
  }, [])

  // Calm staggered Rubik's moves at varied intervals while active
  useEffect(() => {
    if (!active) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let timer
    let alive = true
    const schedule = (delay) => {
      timer = setTimeout(() => {
        if (!alive) return
        if (!document.hidden) performMove()
        schedule(680 + Math.random() * 620)
      }, delay)
    }
    schedule(360)
    return () => {
      alive = false
      clearTimeout(timer)
      clearTimeout(depthTimerRef.current)
    }
  }, [active, performMove])

  // Immediate tactile twist on hover enter or press
  useEffect(() => {
    if (hovered && !prevHoverRef.current && active) performMove('slice')
    prevHoverRef.current = hovered
  }, [hovered, active, performMove])

  useEffect(() => {
    if (pressed && !prevPressRef.current && active) performMove('orbit')
    prevPressRef.current = pressed
  }, [pressed, active, performMove])

  return (
    <div className="w-full h-full bg-[#1c1b19] relative overflow-hidden select-none">
      {tiles.map((t) => {
        const pos = FIDGET_SLOTS[t.slot]
        const scale = t.depth === 1 ? 1.07 : t.depth === -1 ? 0.85 : 1
        return (
          <div
            key={t.kind}
            className="absolute left-0 top-0 w-[32.2%] h-[32.2%] pointer-events-none"
            style={{
              marginLeft: '-16.1%',
              marginTop: '-16.1%',
              zIndex: t.depth === 1 ? 3 : t.depth === -1 ? 1 : 2,
              transform: `translate3d(${pos.x}%, ${pos.y}%, 0)`,
              transition: 'transform 540ms cubic-bezier(0.22, 1.06, 0.36, 1)',
              willChange: 'transform',
            }}
          >
            <div
              className="w-full h-full"
              style={{
                transform: `rotate(${t.rot}deg) scale(${scale})`,
                opacity: t.depth === -1 ? 0.78 : 1,
                transition: 'transform 480ms cubic-bezier(0.22, 1.12, 0.36, 1), opacity 220ms ease',
                willChange: 'transform',
              }}
            >
              <FidgetGlyph kind={t.kind} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

function ProjectArtwork({ p, active, hovered, pressed, eyeRef, innerRef }) {
  if (p.id === 'xd') {
    return <CoverXd p={p} active={active} innerRef={innerRef} />
  }
  if (p.id === 'peek') {
    return <CoverPeek active={active} pressed={pressed} eyeRef={eyeRef} />
  }
  if (p.id === 'fidget') {
    return <CoverFidget active={active} hovered={hovered} pressed={pressed} />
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
            ? { transform: p.id === 'portfolio' ? 'scale(1.04)' : undefined, willChange: 'transform' }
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
    if (sim.current.boards.length !== projects.length) {
      sim.current.boards = projects.map((_, idx) => sim.current.boards[idx] ?? {
        tiltX: 0,
        tiltXVel: 0,
        tiltY: 0,
        tiltYVel: 0,
        scale: 1,
        scaleVel: 0,
        dim: 0,
        eyeX: 0,
        eyeY: 0,
      })
    }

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
        } else if ((projects[i].id === 'portfolio' || projects[i].id === 'xd') && innerRefs.current[i]) {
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
      className="relative h-[328px] sm:h-[388px] -mb-14 sm:-mb-16 -mx-6 sm:-mx-8 overflow-hidden select-none touch-pan-y cursor-grab active:cursor-grabbing"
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
              className="deck-unit absolute left-1/2 top-[128px] sm:top-[158px] cursor-pointer"
              style={{
                width: `${boxSize}px`,
                height: `${boxSize}px`,
                marginLeft: `${-boxSize / 2}px`,
                marginTop: `${-boxSize / 2}px`,
                willChange: 'transform, opacity',
              }}
            >
              <div className="deck-card w-full h-full">
                <div className="deck-clip">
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
            </div>
          )
        })}
      </div>
    </div>
  )
}
