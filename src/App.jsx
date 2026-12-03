import { Suspense, lazy } from 'react'
import { motion } from 'framer-motion'
import Hero from './components/Hero'
import Projects from './components/Projects'
import Keyboards from './components/Keyboards'
import Contact from './components/Contact'
import Footer from './components/Footer'
import InkTrailCanvas from './components/InkTrailCanvas'
import WindGust from './components/WindGust'
import RainCanvas from './components/RainCanvas'

const ShaderBackground = lazy(() => import('./components/ShaderBackground'))

const RevealSection = ({ children, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.15 }}
    transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
  >
    {children}
  </motion.div>
)

export default function App() {
  return (
    <>
      <Suspense fallback={null}>
        <ShaderBackground />
      </Suspense>
      <RainCanvas />
      <InkTrailCanvas />
      <WindGust />

      <div
        className="relative min-h-screen text-[var(--text)] overflow-x-hidden selection:bg-[var(--accent)] selection:text-white"
        style={{
          paddingTop: 'env(safe-area-inset-top, 0px)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
      >
        <main className="relative z-10 space-y-0 pb-16">
          <Hero />

          <RevealSection>
            <Projects />
          </RevealSection>

          <RevealSection>
            <Keyboards />
          </RevealSection>

          <RevealSection>
            <Contact />
          </RevealSection>

          <Footer />
        </main>
      </div>
    </>
  )
}
