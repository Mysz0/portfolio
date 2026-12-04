import { useRef, useCallback, useEffect, useState } from 'react'
import { motion, useSpring, useMotionValue } from 'framer-motion'
import WindText from './WindText'

/* ── JIS keyboard → hiragana mapping ──────────────────── */
const JIS_HIRAGANA = {
  '1': 'ぬ', '2': 'ふ', '3': 'あ', '4': 'う', '5': 'え',
  '6': 'お', '7': 'や', '8': 'ゆ', '9': 'よ', '0': 'わ',
  '-': 'ほ', '=': 'へ',
  'q': 'た', 'w': 'て', 'e': 'い', 'r': 'す', 't': 'か',
  'y': 'ん', 'u': 'な', 'i': 'に', 'o': 'ら', 'p': 'せ',
  'a': 'ち', 's': 'と', 'd': 'し', 'f': 'は', 'g': 'き',
  'h': 'く', 'j': 'ま', 'k': 'の', 'l': 'り', ';': 'れ',
  'z': 'つ', 'x': 'さ', 'c': 'そ', 'v': 'ひ', 'b': 'こ',
  'n': 'み', 'm': 'も', ',': 'ね', '.': 'る', '/': 'め',
}

const ALL_HIRAGANA = Object.values(JIS_HIRAGANA)

const keyboards = [
  {
    title: 'Zoom65 v2',
    desc: '65% linear build with Akko Yellows and tuned Durock stabs.',
    specs: ['Akko V3 Pro Yellow', 'Durock V2', 'Kanagawa PBT'],
    year: '2024',
  },
  {
    title: 'Magnum65',
    desc: 'Gasket-mount 65% with Gateron Smoothies and PBTfans Origami.',
    specs: ['Gateron Smoothie', 'Typeplus', 'PBTfans Origami'],
    year: '2025',
  },
  {
    title: 'Dusk67',
    desc: 'Wooden 67% case with Napworks tactiles.',
    specs: ['Napworks Tactile', 'YIKB Stabs', 'PBTfans Classic'],
    year: '2025',
  },
  {
    title: 'Tofu65 v3',
    desc: 'Classic 65% in GMK Violet Alert with smooth linears and tuned stabs.',
    specs: ['Gateron Smoothie', 'Typeplus × YIKB', 'GMK Violet Alert'],
    year: '2026',
  },
]

/* Spring-physics tilt card on hover */
function TiltCard({ children, className }) {
  const ref = useRef(null)
  const rotateX = useMotionValue(0)
  const rotateY = useMotionValue(0)
  const springRotateX = useSpring(rotateX, { stiffness: 180, damping: 22, mass: 0.5 })
  const springRotateY = useSpring(rotateY, { stiffness: 180, damping: 22, mass: 0.5 })
  const springY = useSpring(0, { stiffness: 220, damping: 25 })

  const handleMouseMove = useCallback((e) => {
    if (!ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width - 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5
    rotateY.set(x * 6)
    rotateX.set(-y * 6)
    springY.set(-2)
  }, [rotateX, rotateY, springY])

  const handleMouseLeave = useCallback(() => {
    rotateX.set(0)
    rotateY.set(0)
    springY.set(0)
  }, [rotateX, rotateY, springY])

  return (
    <motion.article
      ref={ref}
      className={className}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        perspective: 600,
        rotateX: springRotateX,
        rotateY: springRotateY,
        y: springY,
      }}
    >
      {children}
    </motion.article>
  )
}

export default function Keyboards() {
  const sectionRef = useRef(null)
  const poolRef = useRef(null)
  const isVisible = useRef(false)
  const lastKeyTime = useRef(0)
  const [hasKeyboard, setHasKeyboard] = useState(false)

  // Detect keyboard-capable device (hover + fine pointer = desktop/laptop)
  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)')
    setHasKeyboard(mq.matches)
    const onChange = (e) => setHasKeyboard(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  /* ── Spawn a single hiragana ripple into the pool ──── */
  const spawnChar = useCallback((char) => {
    if (!poolRef.current) return
    if (poolRef.current.children.length >= 25) {
      poolRef.current.firstChild?.remove()
    }
    const el = document.createElement('span')
    el.textContent = char
    el.className = 'hiragana-ripple'
    el.style.left = `${8 + Math.random() * 84}%`
    el.style.top = `${5 + Math.random() * 90}%`
    el.style.animationDuration = `${2.5 + Math.random() * 1.5}s`
    poolRef.current.appendChild(el)
    el.addEventListener('animationend', () => el.remove())
  }, [])

  /* ── Hiragana keystroke ripples + ambient auto-spawn ── */
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    const section = sectionRef.current
    if (!section) return

    const observer = new IntersectionObserver(
      ([entry]) => { isVisible.current = entry.isIntersecting },
      { threshold: 0.25 },
    )
    observer.observe(section)

    // Keyboard listener — spawn on keypress
    function onKeyDown(e) {
      if (!isVisible.current) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const key = e.key.toLowerCase()
      const char = JIS_HIRAGANA[key]
      if (!char) return
      lastKeyTime.current = Date.now()
      spawnChar(char)
    }

    // Ambient auto-spawn — random hiragana when user isn't typing
    const autoInterval = setInterval(() => {
      if (!isVisible.current) return
      // Don't auto-spawn if user typed within last 2s
      if (Date.now() - lastKeyTime.current < 2000) return
      const char = ALL_HIRAGANA[Math.floor(Math.random() * ALL_HIRAGANA.length)]
      spawnChar(char)
    }, 2500)

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      observer.disconnect()
      clearInterval(autoInterval)
    }
  }, [spawnChar])

  return (
    <section ref={sectionRef} id="keyboards" className="relative py-20 sm:py-28 max-w-5xl mx-auto px-6 sm:px-8 border-t border-[var(--border)]">
      {/* Hiragana keystroke pool — ink-in-water dissolve overlay */}
      <div ref={poolRef} className="absolute inset-0 pointer-events-none overflow-hidden z-10" aria-hidden="true" />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12 sm:mb-16">
        <WindText className="text-5xl sm:text-7xl heading-accent">
          Keyboards
        </WindText>
        {/* Keyboard hint, only on devices with a physical keyboard */}
        {hasKeyboard && (
          <p className="flex items-center gap-3 text-sm text-[var(--text-muted)]">
            <kbd className="keycap" lang="ja">か</kbd>
            Type anything here. Each key lands as its kana.
          </p>
        )}
      </div>

      <div className="grid md:grid-cols-2 border-t border-[var(--border)]">
        {keyboards.map((kb, idx) => (
          <motion.div
            key={kb.title}
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: idx * 0.08 }}
            className="border-b border-[var(--border)] md:odd:border-r"
          >
            <TiltCard
              className="group p-8 sm:p-10 flex flex-col hover:bg-[var(--accent-soft)] transition-colors duration-500 h-full cursor-default"
            >
              <div className="flex justify-between items-baseline gap-4 mb-4">
                <h3 className="text-2xl font-bold text-[var(--text)] group-hover:translate-x-1 transition-transform duration-300">
                  {kb.title}
                </h3>
                <span className="text-xs font-mono text-[var(--text-muted)] shrink-0">
                  {kb.year}
                </span>
              </div>

              <p className="text-[var(--text-body)] mb-8 text-base leading-relaxed">
                {kb.desc}
              </p>

              <div className="mt-auto flex flex-wrap gap-2">
                {kb.specs.map((spec) => (
                  <span
                    key={spec}
                    className="text-xs font-medium text-[var(--text-muted)] px-3 py-1 rounded-full border border-[var(--border)] group-hover:border-[var(--border-hover)] transition-colors duration-300"
                  >
                    {spec}
                  </span>
                ))}
              </div>
            </TiltCard>
          </motion.div>
        ))}
      </div>

    </section>
  )
}
