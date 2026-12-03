import { useRef, Suspense, lazy } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import WindText from './WindText'
import KanjiStrokes from './KanjiStrokes'
import { setTanukiHappy } from './tanukiMood'

const Tanuki = lazy(() => import('./Tanuki'))

export default function Hero() {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  })

  const y = useTransform(scrollYProgress, [0, 1], [0, 100])
  const opacity = useTransform(scrollYProgress, [0, 0.5], [1, 0])

  /* Shared rhythm clock — both KanjiStrokes and WindText
     read from this to stay synchronized.
     origin is set at render time so it's available before effects. */
  const rhythmRef = useRef({ origin: performance.now(), cycle: 33 })

  return (
    <header ref={ref} className="relative z-10 min-h-[90vh] flex flex-col items-center justify-center">
      <motion.div
        style={{ y, opacity }}
        className="w-full max-w-5xl mx-auto px-6 sm:px-8 text-center"
      >
        {/* Kanji label — stroke-by-stroke calligraphy cycle */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 2.5, ease: [0.22, 1, 0.36, 1] }}
          className="mb-10"
        >
          <KanjiStrokes
            rhythmRef={rhythmRef}
            className="text-[var(--text-muted)]"
          />
        </motion.div>

        {/* Main title — WindText with living ink + spring orbits */}
        <motion.div
          className="mb-6"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.6, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          <WindText
            as="h1"
            className="text-7xl sm:text-9xl lg:text-[11rem] heading-accent"
            alive
            rhythmRef={rhythmRef}
          >
            Hyruki.
          </WindText>
        </motion.div>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.2, delay: 0.6 }}
          className="text-lg sm:text-xl text-[var(--text-body)] mb-12 leading-relaxed max-w-md mx-auto font-light"
        >
          Apps, web tools, and small hardware.
        </motion.p>

        {/* CTA buttons */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.9 }}
          className="flex items-center justify-center gap-6 flex-wrap"
        >
          <motion.a
            href="#projects"
            className="btn-primary"
            whileHover={{ y: -2 }}
            whileTap={{ y: 1, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 400, damping: 15 }}
          >
            <span>Projects</span>
          </motion.a>
          <motion.a
            href="#contact"
            className="btn-secondary"
            onMouseEnter={() => setTanukiHappy(true)}
            onMouseLeave={() => setTanukiHappy(false)}
            onFocus={() => setTanukiHappy(true)}
            onBlur={() => setTanukiHappy(false)}
            whileHover={{ y: -2 }}
            whileTap={{ y: 1, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 400, damping: 15 }}
          >
            Contact
          </motion.a>
        </motion.div>
      </motion.div>

      <Suspense fallback={null}>
        <Tanuki />
      </Suspense>
    </header>
  )
}
