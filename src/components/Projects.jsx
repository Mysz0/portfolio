import { useState, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import WindText from './WindText'
import ProjectStage from './ProjectStage'

const projects = [
  {
    id: 'urban-radar',
    title: 'Urban Radar',
    desc: 'A location game for the streets you already walk. Places around you show up as nodes. Walk within 20 m, claim it on the spot, and come back tomorrow to keep your streak.',
    tracks: [
      'Live map of claimable nodes where the ground you hold turns green',
      'UrbanCard with handle, XP and streak that venues scan for rewards',
      'Daily streaks, with Streak Freeze for the days you miss',
    ],
    line: 'A location game for the streets you already walk. Find places near you, claim them on the spot, and come back each day to keep your streak.',
    facts: [
      ['20 m', 'to claim a place'],
      ['iOS', 'on the App Store'],
      ['UrbanCard', 'for venue rewards'],
    ],
    tech: ['SwiftUI', 'Kotlin', 'Supabase'],
    link: 'https://urbnradar.com',
    cta: 'Visit urbnradar.com',
    year: '2025/26',
    cover: { src: '/library/urban-radar-icon.png', bg: '#0c1310', scale: 0.78 },
  },
  {
    id: 'fidget',
    title: 'Fidget Knob',
    desc: 'A desk puck you twist in your hand to dim the lights, skip songs and run timers. Round screen, no touchscreen, open source down to the firmware.',
    tracks: [
      'Gyroscope twist with haptic detents, no moving parts',
      'Nine modes, from IKEA lights to dice, driven by an iPhone app over Bluetooth',
      'Sprite-field renderer that streams the screen in bands over DMA',
    ],
    line: 'A desk puck you twist to dim the lights, skip songs and run timers. Round screen, no touchscreen.',
    facts: [
      ['9 modes', 'lights to dice'],
      ['No buttons', 'a gyro reads the twist'],
      ['Open source', 'firmware too'],
    ],
    tech: ['C++', 'ESP32', 'SwiftUI'],
    link: '/fidget',
    cta: 'See the Fidget Knob page',
    year: '2026',
    cover: { src: '/library/fidget-icon.png', bg: '#1c1b19', scale: 1 },
  },
  {
    id: 'peek',
    title: 'Peek',
    desc: 'A native macOS app that turns the MacBook notch into a Dynamic Island, so the dead space at the top of the screen becomes something useful.',
    tracks: [
      'Media controls that live in the notch',
      'Calendar at a glance',
      'A file shelf for drag-and-drop between apps',
    ],
    line: 'A macOS app that turns the MacBook notch into a little island: music, calendar and a file shelf where your eyes already are.',
    facts: [
      ['Notch', 'music controls'],
      ['Shelf', 'for dragged files'],
      ['Free', 'macOS 13+'],
    ],
    tech: ['Swift', 'SwiftUI', 'AppKit'],
    link: '/peek',
    cta: 'See the Peek page',
    year: '2026',
    cover: { src: '/library/peek-icon.png', bg: '#0e0f11', scale: 0.72 },
  },
  {
    id: 'xd',
    title: 'xd',
    desc: 'A charm chain you pass between friends. Pick a silver charm, leave a wish for the next person, and hand them the link.',
    tracks: [
      'Twelve procedural 3D silver charms on a chain you can grab and swing, with synthesized metal clinks',
      'Draped silk shader backdrop that ripples on tap, plus a "who wrote this?" quiz per chain',
      'No accounts — public links or password-locked private chains with shareable cards and QR codes',
    ],
    line: 'A charm chain you pass between friends. Pick a silver charm, leave a wish for the next person, and send them the link.',
    facts: [
      ['12 charms', 'in silver'],
      ['No accounts', 'just a link'],
      ['QR cards', 'to pass it on'],
    ],
    tech: ['Three.js', 'Hono', 'SQLite'],
    link: 'https://xd.hyruki.cc',
    cta: 'Start a chain on xd',
    year: '2026',
    cover: { src: '/library/xd-bg.jpg', bg: '#162447', scale: 1 },
  },
  {
    id: 'portfolio',
    title: 'Portfolio',
    desc: 'This site. Built with Three.js shaders, a raymarched tanuki, and an ink loader.',
    tracks: [
      'Hand-written GLSL background that shifts as you scroll',
      'Kanji drawn stroke by stroke from KanjiVG data',
      'Quill cursor trail and wind that kicks up on fast scrolls',
    ],
    line: 'This site. A paper background drawn in a shader, a tanuki built from math, and kanji drawn stroke by stroke.',
    facts: [
      ['GLSL', 'written by hand'],
      ['KanjiVG', 'stroke order'],
      ['1 tanuki', 'watching you'],
    ],
    tech: ['Vite', 'Three.js', 'GLSL'],
    link: '#',
    cta: 'Back to the top',
    year: '2026',
    cover: { src: '/library/portfolio-cover.jpg', bg: '#ECD9BF', scale: 1 },
  },
]

const ease = [0.22, 1, 0.36, 1]

function Explore({ p }) {
  const external = p.link.startsWith('http')
  return (
    <a
      href={p.link}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      className="btn-primary group/x w-fit"
    >
      <span className="inline-flex items-center gap-2">{p.cta}</span> <ArrowRight size={15} className="relative z-[1] group-hover/x:translate-x-1 transition-transform duration-300" />
    </a>
  )
}

export default function Projects() {
  const [active, setActive] = useState(0)
  const dirRef = useRef(1)

  const pick = useCallback((nextOrFn) => {
    setActive((prev) => {
      const raw = typeof nextOrFn === 'function' ? nextOrFn(prev) : nextOrFn
      const clamped = Math.max(0, Math.min(projects.length - 1, raw))
      if (clamped !== prev) dirRef.current = clamped > prev ? 1 : -1
      return clamped
    })
  }, [])

  const p = projects[active]
  const dir = dirRef.current

  return (
    <section id="projects" className="relative min-h-[100svh] px-5 sm:px-10 lg:px-14 pt-20 sm:pt-28 pb-16 sm:pb-24">
      <div className="flex items-start gap-3 sm:gap-5 mb-8 sm:mb-14">
        <WindText className="text-[17vw] lg:text-[11.5vw] leading-[0.85] tracking-[-0.045em] heading-accent whitespace-nowrap">
          Projects
        </WindText>
        <span className="mt-[1.2vw] font-mono text-sm sm:text-base text-[var(--text-muted)] tabular-nums">
          ({String(projects.length).padStart(2, '0')})
        </span>
      </div>

      <div className="grid lg:grid-cols-[1.35fr_1fr] gap-10 lg:gap-16 items-start">
        {/* The project itself, working, as big as the screen allows */}
        <div className="relative lg:sticky lg:top-10 order-2 lg:order-1">
          <AnimatePresence mode="popLayout" custom={dir} initial={false}>
            <motion.div
              key={p.id}
              custom={dir}
              style={{ transformOrigin: '50% 50%' }}
              variants={{
                enter: (d) => ({ opacity: 0, y: d * 40, scale: 0.94 }),
                center: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 210, damping: 26, mass: 0.9 } },
                exit: (d) => ({ opacity: 0, y: d * -40, scale: 0.97, transition: { duration: 0.18, ease } }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
            >
              <ProjectStage p={p} />
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="order-1 lg:order-2">
          {/* Index: the project names are the picker */}
          <div
            className="project-index"
            role="tablist"
            aria-label="Projects"
            aria-orientation="vertical"
            onKeyDown={(e) => {
              const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
              if (!step) return
              e.preventDefault()
              const next = (active + step + projects.length) % projects.length
              pick(next)
              e.currentTarget.children[next]?.focus()
            }}
          >
            {projects.map((q, i) => (
              <button
                key={q.id}
                type="button"
                role="tab"
                aria-selected={i === active}
                tabIndex={i === active ? 0 : -1}
                aria-controls="project-detail"
                onClick={() => pick(i)}
                className="project-index__row"
              >
                <span className="project-index__no">{String(i + 1).padStart(2, '0')}</span>
                <span data-smear="" className="project-index__name">{q.title}</span>
                <span className="project-index__year">{q.year}</span>
              </button>
            ))}
          </div>

          <div className="relative mt-8 sm:mt-10 min-h-[17rem]">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={p.id}
                id="project-detail"
                role="tabpanel"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0, transition: { type: 'spring', stiffness: 260, damping: 30, delay: 0.06 } }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
              >
                <p data-smear="" className="text-xl sm:text-2xl leading-snug tracking-[-0.01em] text-[var(--text)] max-w-[34ch]">{p.line}</p>

                <ul data-smear="" className="mt-6 grid grid-cols-3 gap-4 max-w-md">
                  {p.facts.map(([k, v]) => (
                    <li key={k} className="text-sm text-[var(--text-muted)]">
                      <span className="block text-base font-semibold text-[var(--text)]">{k}</span>
                      {v}
                    </li>
                  ))}
                </ul>
                <p className="mt-5 font-mono text-xs text-[var(--text-muted)]">{p.tech.join(' · ')}</p>

                <div className="mt-7">
                  <Explore p={p} />
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}
