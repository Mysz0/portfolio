import { useEffect, useRef, useState, lazy, Suspense } from 'react'

/* The big panel under the project picker: the project itself, working.
   Each demo is lazy-loaded the first time its project is picked, and
   paused whenever the stage is off screen. */

const KnobDemo = lazy(() => import('./KnobDemo'))
const PeekDemo = lazy(() => import('./PeekDemo'))
const XdChain = lazy(() => import('./XdChain'))
import UrRibbon from './UrRibbon'

/* Scale a fixed-size scene down to the space available */
function FitToBox({ width, height, children }) {
  const ref = useRef(null)
  const [scale, setScale] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => {
      const r = e.contentRect
      setScale(Math.min(r.width / width, r.height / height))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [width, height])
  return (
    <div ref={ref} className="absolute inset-0 grid place-items-center">
      <div style={{ width: width * scale, height: height * scale }}>
        <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: 'top left' }}>{children}</div>
      </div>
    </div>
  )
}

function useOnScreen(ref) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { threshold: 0.1 })
    io.observe(el)
    return () => io.disconnect()
  }, [ref])
  return on
}

/* ── Urban Radar: the ribbon from its own site, running off the page ── */
function RadarStage({ paused }) {
  return (
    <a href="https://urbnradar.com" target="_blank" rel="noopener noreferrer" aria-label="Visit urbnradar.com" className="absolute inset-0">
      <UrRibbon paused={paused} />
    </a>
  )
}

/* ── Fidget Knob: the real sprite renderer, with its three main modes ── */
const KNOB_MODES = [
  { id: 'lights', label: 'Lights' },
  { id: 'timer', label: 'Timer' },
  { id: 'dice', label: 'Dice' },
]

function FidgetStage({ paused }) {
  const [mode, setMode] = useState('lights')
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-14">
      <div className="w-[min(280px,56%)]">
        <Suspense fallback={null}>
          <KnobDemo mode={mode} pack={0} palette={1} effect={1} paused={paused} />
        </Suspense>
      </div>
      <div className="stage-switch" role="group" aria-label="Knob mode">
        {KNOB_MODES.map((m) => (
          <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => setMode(m.id)}>
            {m.label}
          </button>
        ))}
      </div>
    </div>
  )
}

/* ── Peek: the notch demo running on a MacBook screen ── */
function PeekStage({ paused }) {
  return (
    <FitToBox width={1360} height={872}>
      <div style={{ width: 1304, margin: '0 auto', padding: '12px 12px 0', borderRadius: '28px 28px 0 0', background: '#0b0b0d' }}>
        <Suspense fallback={<div style={{ height: 846 }} />}>
          <PeekDemo start={{ id: 'music', n: 0 }} onChapter={() => {}} paused={paused} />
        </Suspense>
      </div>
      <div style={{ width: 1360, height: 14, borderRadius: '0 0 12px 12px', background: '#1d1d20' }} />
    </FitToBox>
  )
}

/* ── xd: the app's own chain scene, in the phone-shaped card it lives in ── */
function XdStage({ paused }) {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div className="stage-xd">
        <Suspense fallback={null}>
          <XdChain paused={paused} />
        </Suspense>
      </div>
    </div>
  )
}

/* ── Portfolio: this site, in a browser window ── */
function PortfolioStage() {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div className="stage-browser">
        <div className="stage-browser__bar"><span /><span /><span /></div>
        <img src="/library/portfolio.jpg" alt="The hyruki.cc home page" loading="lazy" />
      </div>
    </div>
  )
}

export default function ProjectStage({ p }) {
  const ref = useRef(null)
  const onScreen = useOnScreen(ref)
  const paused = !onScreen

  return (
    <div ref={ref} className="stage" data-project={p.id}>
      {p.id === 'urban-radar' && <RadarStage paused={paused} />}
      {p.id === 'fidget' && <FidgetStage paused={paused} />}
      {p.id === 'peek' && <PeekStage paused={paused} />}
      {p.id === 'xd' && <XdStage paused={paused} />}
      {p.id === 'portfolio' && <PortfolioStage />}
    </div>
  )
}
