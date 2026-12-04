import { useState, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import WindText from './WindText'
import ProjectDeck from './ProjectDeck'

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
    tech: ['React', 'Three.js', 'Framer Motion'],
    link: 'https://urbnradar.com',
    year: '2025/26',
    cover: { src: '/library/urban-radar-icon.png', bg: '#0c1310', scale: 0.78 },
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
    tech: ['Three.js', 'Hono', 'SQLite'],
    link: 'https://xd.hyruki.cc',
    year: '2026',
    cover: { src: '/library/xd-bg.jpg', bg: '#162447', scale: 1 },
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
    tech: ['Swift', 'SwiftUI', 'AppKit'],
    link: '/peek',
    year: '2026',
    cover: { src: '/library/peek-icon.png', bg: '#0e0f11', scale: 0.72 },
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
    tech: ['C++', 'ESP32', 'SwiftUI'],
    link: '/fidget',
    year: '2026',
    cover: { src: '/library/fidget-icon.png', bg: '#1c1b19', scale: 1 },
  },
  {
    id: 'portfolio',
    title: 'Portfolio',
    desc: 'This site. Built with Three.js shaders, a raymarched tanuki, and canvas rain.',
    tracks: [
      'Hand-written GLSL background that shifts as you scroll',
      'Kanji drawn stroke by stroke from KanjiVG data',
      'Quill cursor trail and wind that kicks up on fast scrolls',
    ],
    tech: ['Vite', 'Three.js', 'GLSL'],
    link: 'https://hyruki.cc',
    year: '2026',
    cover: { src: '/library/portfolio.jpg', bg: '#141413', scale: 1 },
  },
  {
    id: 'developer-core',
    title: 'Developer Core',
    desc: 'Browser utilities where no data leaves your device. Fast, keyboard-first, nothing to sign up for.',
    tracks: [
      'Eleven tools: palettes, passwords, QR, JSON, diff, markdown and more',
      'Describe a vibe and get a matching five-colour palette',
      'Press / anywhere to search',
    ],
    tech: ['React', 'Bun', 'ShadCN'],
    link: 'https://tools.hyruki.cc',
    year: '2026',
    cover: { draw: 'developerCore' },
  },
  {
    id: 'stack-config',
    title: 'Stack Config',
    desc: 'Pick your technologies, get the install commands, and ship it.',
    tracks: [
      'Runtimes from Node and Bun to Go and Rust',
      'Frontend, styling and backend picks in one pass',
      'Outputs install commands and setup scripts',
    ],
    tech: ['React', 'Bun', 'Tailwind'],
    link: 'https://tech.hyruki.cc',
    year: '2026',
    cover: { draw: 'stackConfig' },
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
      className="btn-secondary group/x inline-flex items-center gap-3 w-fit hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors duration-300"
    >
      Explore <ArrowRight size={14} className="group-hover/x:translate-x-1 transition-transform duration-300" />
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
    <section id="projects" className="py-16 sm:py-22 max-w-5xl mx-auto px-6 sm:px-8">
      <div className="mb-4 sm:mb-6">
        <WindText className="text-5xl sm:text-7xl heading-accent">
          Projects
        </WindText>
      </div>

      {/* Clean floating covers — drag, scroll sideways or click */}
      <ProjectDeck projects={projects} active={active} onPick={pick} />

      {/* Synced text switcher */}
      <div
        className="relative z-10 mt-1 flex flex-wrap justify-center gap-x-1 gap-y-1"
        role="tablist"
        aria-label="Projects"
        onKeyDown={(e) => {
          const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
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
            className={`relative rounded-full px-3.5 py-1.5 text-sm transition-colors duration-200 active:scale-[0.97] cursor-pointer ${
              i === active ? 'text-[var(--bg)]' : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}
          >
            {i === active && (
              <motion.span
                layoutId="signboard-pick"
                className="absolute inset-0 rounded-full bg-[var(--text)]"
                transition={{ type: 'spring', stiffness: 420, damping: 30, mass: 0.7 }}
              />
            )}
            <span className="relative">{q.title}</span>
          </button>
        ))}
      </div>

      <div className="relative min-h-[260px] sm:min-h-[225px]">
        <AnimatePresence mode="popLayout" custom={dir} initial={false}>
          <motion.div
            key={p.id}
            id="project-detail"
            role="tabpanel"
            custom={dir}
            className="mt-8 sm:mt-9 grid md:grid-cols-2 gap-8 md:gap-16 border-t border-[var(--border)] pt-8 sm:pt-9"
            initial={{ opacity: 0, x: dir * 18, filter: 'blur(2px)' }}
            animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, x: dir * -14, filter: 'blur(2px)', transition: { duration: 0.14, ease } }}
            transition={{ type: 'spring', stiffness: 360, damping: 32, mass: 0.85 }}
          >
            <div className="space-y-5">
              <div className="flex items-baseline justify-between gap-6">
                <h3 className="text-3xl sm:text-4xl font-bold text-[var(--text)]">{p.title}</h3>
                <span className="text-xs font-mono text-[var(--text-muted)] shrink-0">{p.year}</span>
              </div>
              <p className="text-[var(--text-body)] text-lg leading-relaxed">
                {p.desc}
              </p>
            </div>
            <div className="space-y-7 md:pt-1">
              <ol className="space-y-2.5 text-[var(--text-body)]">
                {p.tracks.map((t, i) => (
                  <li key={t} className="grid grid-cols-[2rem_1fr] gap-2">
                    <span className="font-mono text-xs text-[var(--accent)] pt-1.5">{String(i + 1).padStart(2, '0')}</span>
                    <span>{t}</span>
                  </li>
                ))}
              </ol>
              <div className="flex flex-wrap items-center justify-between gap-6">
                <p className="text-sm text-[var(--text-muted)]">{p.tech.join(' · ')}</p>
                <Explore p={p} />
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  )
}
