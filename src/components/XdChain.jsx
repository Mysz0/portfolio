import { useEffect, useRef } from 'react'

/* The real xd start screen chain: the app's own three.js scene (copied into
   src/vendor/xd), five charms you can swing by dragging and spin by tapping. */

export default function XdChain({ paused = false }) {
  const canvasRef = useRef(null)
  const stageRef = useRef(null)

  useEffect(() => {
    let stage
    let alive = true
    import('../vendor/xd/scene.js').then(({ createStage }) => {
      if (!alive || !canvasRef.current) return
      try {
        stage = createStage(canvasRef.current)
      } catch {
        return
      }
      stageRef.current = stage
      stage.setMood('start')
      stage.chain(['heart', 'tree', 'disco', 'star', 'flake'], { y: 0.2 })
    })
    return () => {
      alive = false
      stage?.destroy()
      stageRef.current = null
    }
  }, [])

  useEffect(() => { stageRef.current?.pause(paused) }, [paused])

  // Same gestures as the app: drag swings the charms, a tap spins the one under it.
  useEffect(() => {
    const el = canvasRef.current
    let down = null
    const onDown = (e) => {
      down = { lx: e.clientX, ly: e.clientY, t: performance.now(), moved: 0 }
      el.setPointerCapture(e.pointerId)
    }
    const onMove = (e) => {
      if (!down) return
      const dx = e.clientX - down.lx
      const dy = e.clientY - down.ly
      down.moved += Math.abs(dx) + Math.abs(dy)
      stageRef.current?.push(dx, dy)
      down.lx = e.clientX
      down.ly = e.clientY
    }
    const onUp = (e) => {
      if (!down) return
      const tap = down.moved < 10 && performance.now() - down.t < 400
      down = null
      const st = stageRef.current
      if (!tap || !st) return
      const hit = st.pick(e.clientX, e.clientY)
      if (hit) st.spin(hit)
      else st.tapAt(e.clientX, e.clientY)
    }
    const onCancel = () => { down = null }
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onCancel)
    return () => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onCancel)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="block w-full h-full touch-none cursor-grab active:cursor-grabbing"
      aria-label="xd charm chain. Drag to swing it, tap a charm to spin it."
      role="img"
    />
  )
}
