// Tiny synthesized metal sounds (no files): a few inharmonic partials with fast decay,
// which is roughly how small silver pieces ring when they touch.
let ctx = null
let last = 0

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}
// audio may only start after a user gesture
addEventListener('pointerdown', ensure, { once: true, capture: true })

const PARTIALS = [1, 2.76, 5.4, 8.93]

export function clink(strength = 0.5, pitch = 1) {
  const now = performance.now()
  if (now - last < 18) return
  last = now
  const ac = ensure()
  if (!ac || ac.state !== 'running') return
  const t = ac.currentTime
  const out = ac.createGain()
  out.gain.value = Math.min(0.22, 0.05 + strength * 0.17)
  out.connect(ac.destination)
  const base = (1900 + Math.random() * 500) * pitch
  PARTIALS.forEach((ratio, i) => {
    if (base * ratio > 16000) return
    const o = ac.createOscillator()
    const g = ac.createGain()
    o.type = 'sine'
    o.frequency.value = base * ratio * (1 + (Math.random() - 0.5) * 0.01)
    const decay = 0.35 / (1 + i * 0.9)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(1 / (1 + i * 1.6), t + 0.002)
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay)
    o.connect(g).connect(out)
    o.start(t)
    o.stop(t + decay + 0.02)
  })
}
