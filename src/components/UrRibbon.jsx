import { useEffect, useMemo, useRef, useState } from 'react'

/* The Urban Radar hero ribbon, from the urbnradar.com site (TypographicRadar):
   a road shaped like the UR mark with real place names flowing along it.
   Same paths (the tail stops at the foot of the R so it stays clear of the text
   beside it) and the same seamless-tile loop; the live place list is swapped
   for the site's own fallback list, and the cursor rim light is left out. */

const RAIL =
  'M -500,560 L 180,560 C 250,560 200,250 262,250 C 290,250 294.697,262 294.697,320.584 L 294.697,427.725 C 294.697,458.101 319.321,482.725 349.697,482.725 C 380.073,482.725 404.033,460.949 404.697,427.725 L 406.838,320.584 C 452.745,313.431 492.279,314.218 499.465,363.052 C 502.898,386.384 488.205,405.826 483.366,408.086 C 469.273,414.667 465.067,432.709 474.796,444.844 L 495.5,470.6 C 506,483.7 518,490 545,490 L 552,490'
const FLOW =
  'M -500,560 L 180,560 C 250,560 200,250 262,250 C 290,250 294.697,262 294.697,320.584 L 294.697,427.725 C 294.697,458.101 319.321,482.725 349.697,482.725 C 380.073,482.725 404.033,460.949 404.697,427.725 L 406.436,340.718 C 406.668,329.073 415.228,319.277 426.736,317.484 C 452.745,313.431 492.279,314.218 499.465,363.052 C 502.898,386.384 488.205,405.826 483.366,408.086 C 469.273,414.667 465.067,432.709 474.796,444.844 L 495.5,470.6 C 506,483.7 518,490 545,490 L 552,490'

const SCALE = 1.6
const FLOW_LENGTH = 2454 * SCALE
const SPEED = 62
const MAX_FRAME_MS = 34
const PLACES = ['KRAKÓW · ZAKRZÓWEK', 'WARSZAWA · OGRÓD SASKI', 'KRAKÓW · BUNKIER SZTUKI', 'WARSZAWA · RYNEK NOWEGO MIASTA', 'KRAKÓW', 'WARSZAWA']

function buildTile(min = 72) {
  let tile = ''
  let i = 0
  while (tile.length < min) tile += `${PLACES[i++ % PLACES.length]} · `
  return tile
}

const TRANSFORM = `translate(400 400) scale(${SCALE}) translate(-400 -400)`

export default function UrRibbon({ paused = false }) {
  const tile = useMemo(() => buildTile(), [])
  const [tileWidth, setTileWidth] = useState(0)
  const width = tileWidth || tile.length * 15.7
  const stream = useMemo(() => tile.repeat(Math.ceil((FLOW_LENGTH + width) / width) + 1), [tile, width])
  const streamRef = useRef(null)
  const probeRef = useRef(null)
  const widthRef = useRef(width)
  const offsetRef = useRef(0)
  useEffect(() => { widthRef.current = width }, [width])

  // Measure one tile so the loop can shift by exactly one tile and never snap.
  useEffect(() => {
    let cancelled = false
    const measure = () => {
      const node = streamRef.current
      if (cancelled || !node) return
      const onPath = node.getSubStringLength(0, tile.length)
      const probe = probeRef.current
      let straight = 0
      if (probe) {
        probe.textContent = tile + tile
        straight = probe.getStartPositionOfChar(tile.length).x - probe.getStartPositionOfChar(0).x
      }
      const w = straight > 0 && Math.abs(onPath - straight) > 1 ? straight : onPath
      if (w > 0) setTileWidth(w)
    }
    measure()
    document.fonts?.ready.then(measure)
    return () => { cancelled = true }
  }, [tile])

  useEffect(() => {
    const node = streamRef.current
    if (!node || paused || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    let prev = 0
    let last = widthRef.current
    const step = (t) => {
      const size = widthRef.current
      let off = offsetRef.current
      if (size !== last) { off *= size / last; last = size }
      if (prev) off += (Math.min(t - prev, MAX_FRAME_MS) / 1000) * SPEED
      prev = t
      while (off >= 0) off -= size
      while (off < -size) off += size
      offsetRef.current = off
      node.setAttribute('x', off.toFixed(2))
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [paused])

  return (
    <figure className="ur-ribbon" aria-label="Place names flowing through the UrbanRadar UR mark">
      <svg viewBox="-30 130 740 560" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <defs>
          <path id="ur-ribbon-rail" d={RAIL} transform={TRANSFORM} fill="none" />
          <path id="ur-ribbon-flow" d={FLOW} transform={TRANSFORM} fill="none" />
        </defs>
        <use href="#ur-ribbon-rail" className="ur-ribbon__road" />
        <text ref={streamRef} className="ur-ribbon__text" x={0}>
          <textPath href="#ur-ribbon-flow">{stream}</textPath>
        </text>
        <text ref={probeRef} className="ur-ribbon__text" visibility="hidden" />
      </svg>
    </figure>
  )
}
