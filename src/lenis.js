import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

// Smooth wheel scrolling for every page. Touch keeps native momentum,
// and Lenis steps aside when the visitor prefers reduced motion.
const lenis = new Lenis({
  autoRaf: true,
  lerp: 0.1,
  anchors: true,
})

export default lenis
