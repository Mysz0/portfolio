import { useRef, useEffect, Suspense, lazy } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import WindText from './WindText'
import RollText from './RollText'
import KanjiStrokes from './KanjiStrokes'
import { setTanukiHappy } from './tanukiMood'
import { useRevealing } from './intro'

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

  /* Title lands like a dropped blob of ink: stretched and leaning as the
     loader opens, then a damped spring pulls it square. Transforms only,
     so it behaves the same in Safari, Chrome and Firefox. */
  const go = useRevealing()
  const titleRef = useRef(null)
  useEffect(() => {
    if (!go) return
    const el = titleRef.current
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) { el.style.transform = 'none'; return }
    // Spring state: x = deformation (1 = fully stretched), v = velocity
    let x = 1
    let v = 0
    let elapsed = -200
    let last = performance.now()
    let raf = 0
    const K = 120   // stiffness
    const D = 14    // damping: a soft overshoot, no bounce-bounce-bounce
    const frame = (now) => {
      const dt = Math.min(now - last, 1000 / 30) / 1000
      last = now
      elapsed += dt * 1000
      if (elapsed > 0) {
        v += (-K * x - D * v) * dt
        x += v * dt
      }
      const sx = 1 - 0.1 * x
      const sy = 1 + 0.16 * x
      el.style.transform = `translateY(${x * 18}px) skewX(${x * -7}deg) scale(${sx}, ${sy})`
      if (elapsed < 0 || Math.abs(x) > 0.001 || Math.abs(v) > 0.001) raf = requestAnimationFrame(frame)
      else el.style.transform = 'none'
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [go])

  return (
    <header ref={ref} className="relative z-10 min-h-[100svh] flex flex-col">
      <motion.div
        style={{ y, opacity }}
        className="flex-1 w-full flex flex-col px-5 sm:px-10 lg:px-14 pt-8 sm:pt-10 pb-[200px] sm:pb-12"
      >
        {/* Kanji label — stroke-by-stroke calligraphy cycle */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={go ? { opacity: 1 } : undefined}
          transition={{ duration: 2.5, ease: [0.22, 1, 0.36, 1] }}
          className="self-start"
        >
          <KanjiStrokes
            rhythmRef={rhythmRef}
            className="text-[var(--text-muted)]"
          />
        </motion.div>

        {/* Main title — WindText with living ink + spring orbits */}
        <motion.div
          ref={titleRef}
          className="my-auto py-6"
          style={{ transform: 'translateY(18px) skewX(-7deg) scale(0.9, 1.16)', transformOrigin: '0% 100%' }}
          initial={{ opacity: 0 }}
          animate={go ? { opacity: 1 } : undefined}
          transition={{ duration: 0.35, delay: 0.2, ease: 'easeOut' }}
        >
          <WindText
            as="h1"
            className="text-[26.5vw] leading-[0.82] tracking-[-0.045em] heading-accent whitespace-nowrap"
            alive
            rhythmRef={rhythmRef}
          >
            Hyruki.
          </WindText>
        </motion.div>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={go ? { opacity: 1 } : undefined}
          transition={{ duration: 1, delay: 0.9 }}
          data-smear=""
          className="text-2xl sm:text-3xl lg:text-4xl text-[var(--text)] mb-8 leading-[1.15] tracking-[-0.02em] max-w-[15ch] sm:max-w-[22ch]"
        >
          Apps, web tools, and small hardware.
        </motion.p>

        {/* CTA buttons */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={go ? { opacity: 1 } : undefined}
          transition={{ duration: 0.8, delay: 1.1 }}
          className="flex items-center gap-4 flex-wrap"
        >
          <motion.a
            href="#projects"
            className="btn-primary roll-host"
            whileHover={{ y: -2 }}
            whileTap={{ y: 1, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 400, damping: 15 }}
          >
            <RollText>Projects</RollText>
          </motion.a>
          <motion.a
            href="#contact"
            className="btn-secondary roll-host"
            onMouseEnter={() => setTanukiHappy(true)}
            onMouseLeave={() => setTanukiHappy(false)}
            onFocus={() => setTanukiHappy(true)}
            onBlur={() => setTanukiHappy(false)}
            whileHover={{ y: -2 }}
            whileTap={{ y: 1, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 400, damping: 15 }}
          >
            <RollText>Contact</RollText>
          </motion.a>
        </motion.div>
      </motion.div>

      <Suspense fallback={null}>
        <Tanuki />
      </Suspense>
    </header>
  )
}
