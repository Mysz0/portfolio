// Procedural jewellery charms. Each fits roughly in a 1×1.1 box with the bail at the top (y ≈ 0.45).
// One metal in three finishes plus clear crystal: no colour, the shape and the light do the work.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export const CHARMS = {
  disco: { name: 'Bombka disco' },
  flake: { name: 'Płatek' },
  heart: { name: 'Serce' },
  snowman: { name: 'Bałwan' },
  star: { name: 'Gwiazdka' },
  bell: { name: 'Dzwoneczek' },
  moon: { name: 'Księżyc' },
  mitten: { name: 'Rękawiczka' },
  tree: { name: 'Choinka' },
  gift: { name: 'Prezent' },
  cane: { name: 'Laska' },
  globe: { name: 'Kula śnieżna' },
}

const silver = new THREE.MeshPhysicalMaterial({ color: '#ececf2', metalness: 1, roughness: 0.13 })
export const linkMaterial = new THREE.MeshPhysicalMaterial({ color: '#e4e4ea', metalness: 1, roughness: 0.2 })
// one metal, three finishes: polished, satin (brushed), oxidized (dark) — no colour
const satin = new THREE.MeshPhysicalMaterial({ color: '#dcdce2', metalness: 1, roughness: 0.38 })
const oxidized = new THREE.MeshPhysicalMaterial({ color: '#4a4a52', metalness: 1, roughness: 0.32 })
const coal = oxidized
// a silver with a faint oil-slick shimmer for frames; broad faces get a soft, bright satin so they never
// mirror the dark room straight back at the camera
const faceMat = new THREE.MeshPhysicalMaterial({ color: '#f2f2f8', metalness: 1, roughness: 0.26, envMapIntensity: 1.7, clearcoat: 0.5, clearcoatRoughness: 0.08 })
const shimmer = new THREE.MeshPhysicalMaterial({ color: '#ececf2', metalness: 1, roughness: 0.12, iridescence: 0.55, iridescenceIOR: 1.5, iridescenceThicknessRange: [180, 520] })
const crystal = new THREE.MeshPhysicalMaterial({ color: '#eaf7ff', metalness: 0, roughness: 0, transmission: 1, thickness: 0.35, ior: 2.1, dispersion: 0.6, specularIntensity: 1, envMapIntensity: 1.6 })

// the loop on top of each charm; face-on, it hangs from the edge-on jump ring
function bail(y, size = 1) {
  const b = new THREE.Mesh(new THREE.TorusGeometry(0.07 * size, 0.022 * size, 14, 32), silver)
  b.position.y = y
  b.userData.bail = { r: 0.07 * size, tube: 0.022 * size }
  return b
}

function roundedBar(w, h, depth, bevel) {
  const s = new THREE.Shape()
  const r = w / 2
  s.moveTo(-r, -h / 2 + r)
  s.lineTo(-r, h / 2 - r); s.absarc(0, h / 2 - r, r, Math.PI, 0, true)
  s.lineTo(r, -h / 2 + r); s.absarc(0, -h / 2 + r, r, 0, Math.PI, true)
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 4, curveSegments: 10 })
  g.translate(0, 0, -depth / 2)
  return g
}

// Mirror ball: hundreds of separate square tiles on a dark core, each tilted a hair differently.
function disco() {
  const g = new THREE.Group()
  const R = 0.4
  const core = new THREE.Mesh(new THREE.SphereGeometry(R * 0.985, 64, 48), oxidized)
  g.add(core)
  const tile = 0.042
  const spots = []
  const rows = Math.round((Math.PI * R) / tile)
  for (let i = 1; i < rows; i++) {
    const th = (i / rows) * Math.PI
    const n = Math.max(4, Math.round((2 * Math.PI * R * Math.sin(th)) / tile))
    for (let j = 0; j < n; j++) spots.push([th, (j / n) * Math.PI * 2 + (i % 2) * (Math.PI / n)])
  }
  const geo = new THREE.BoxGeometry(tile * 0.9, tile * 0.9, 0.012)
  // slightly brushed, slightly dim mirror tiles: sparkle without blinding
  const tiles = new THREE.InstancedMesh(geo, new THREE.MeshPhysicalMaterial({ color: '#c6c6cc', metalness: 1, roughness: 0.14, envMapIntensity: 1 }), spots.length)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1)
  const look = new THREE.Object3D(), col = new THREE.Color()
  spots.forEach(([th, ph], k) => {
    pos.set(R * Math.sin(th) * Math.cos(ph), R * Math.cos(th), R * Math.sin(th) * Math.sin(ph))
    look.position.copy(pos); look.lookAt(pos.clone().multiplyScalar(2)); look.updateMatrix()
    q.copy(look.quaternion).multiply(new THREE.Quaternion().setFromEuler(e.set((Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.08, 0)))
    m.compose(pos, q, one)
    tiles.setMatrixAt(k, m)
    const v = 0.7 + Math.random() * 0.3
    tiles.setColorAt(k, col.setRGB(v, v, v * (0.97 + Math.random() * 0.06)))
  })
  g.add(tiles)
  // cap with ridges
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.11, 64), silver)
  cap.position.y = R + 0.03
  g.add(cap)
  for (const y of [-0.03, 0.0, 0.03]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.112 - y * 0.3, 0.008, 8, 40), silver)
    rib.rotation.x = Math.PI / 2; rib.position.y = R + 0.03 + y
    g.add(rib)
  }
  g.add(bail(R + 0.14))
  g.position.y = -0.05
  return g
}

// Snowflake bent from round silver wire: capsule arms with rounded ends, small branches,
// ball tips and a crystal in the middle. No flat faces anywhere, so it never looks blocky.
function capsule(r, len) {
  return new THREE.CapsuleGeometry(r, len, 8, 20)
}
function flake() {
  const g = new THREE.Group()
  const arm = capsule(0.026, 0.42)
  const br1 = capsule(0.02, 0.13)
  const br2 = capsule(0.017, 0.08)
  const tip = new THREE.SphereGeometry(0.036, 24, 16)
  for (let i = 0; i < 6; i++) {
    const h = new THREE.Group()
    h.rotation.z = (i / 6) * Math.PI * 2
    const a = new THREE.Mesh(arm, silver); a.position.y = 0.27
    const t = new THREE.Mesh(tip, silver); t.position.y = 0.5
    h.add(a, t)
    for (const [geo, y, len] of [[br1, 0.22, 0.13 + 0.04], [br2, 0.36, 0.08 + 0.034]]) {
      for (const sgn of [-1, 1]) {
        const b = new THREE.Mesh(geo, silver)
        b.rotation.z = -sgn * 0.85
        b.position.set(sgn * Math.sin(0.85) * len / 2, y + Math.cos(0.85) * len / 2, 0)
        h.add(b)
      }
    }
    g.add(h)
  }
  const hub = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.022, 20, 48), silver)
  const gem = new THREE.Mesh(new THREE.SphereGeometry(0.07, 40, 24), crystal)
  gem.scale.set(1, 1, 0.7)
  g.add(hub, gem, bail(0.6))
  g.scale.setScalar(0.88)
  g.position.y = -0.06
  return g
}

// Heart locket: bevelled silver frame with a glossy black enamel face on both sides and a crystal.
function heartShape(k = 1, dy = 0) {
  const s = new THREE.Shape()
  s.moveTo(0, -0.42 * k + dy)
  s.bezierCurveTo(-0.12 * k, -0.3 * k + dy, -0.48 * k, -0.08 * k + dy, -0.46 * k, 0.14 * k + dy)
  s.bezierCurveTo(-0.44 * k, 0.36 * k + dy, -0.16 * k, 0.42 * k + dy, 0, 0.24 * k + dy)
  s.bezierCurveTo(0.16 * k, 0.42 * k + dy, 0.44 * k, 0.36 * k + dy, 0.46 * k, 0.14 * k + dy)
  s.bezierCurveTo(0.48 * k, -0.08 * k + dy, 0.12 * k, -0.3 * k + dy, 0, -0.42 * k + dy)
  return s
}
function heart() {
  const back = new THREE.ExtrudeGeometry(heartShape(), { depth: 0.1, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 10, curveSegments: 64 })
  back.center()
  const inlay = new THREE.ExtrudeGeometry(heartShape(0.8, 0.01), { depth: 0.01, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.045, bevelSegments: 14, curveSegments: 64 })
  inlay.center()
  const g = new THREE.Group()
  const i1 = new THREE.Mesh(inlay, faceMat); i1.position.z = 0.09
  const i2 = i1.clone(); i2.position.z = -0.09; i2.rotation.y = Math.PI
  const gem = new THREE.Mesh(new THREE.SphereGeometry(0.04, 24, 16), crystal)
  gem.position.set(0.2, 0.13, 0.13)
  g.add(new THREE.Mesh(back, shimmer), i1, i2, gem, bail(0.33))
  g.position.y = -0.04
  return g
}

// Warm flame: a tiny loose charm (no bail) that floats beside a warmed wish. Same silver as the
// heart: puffy shimmer body with a lick on the right, a raised satin-bright drop on both faces.
function flameShape() {
  const s = new THREE.Shape()
  s.moveTo(0, -0.5)
  s.bezierCurveTo(-0.34, -0.5, -0.46, -0.24, -0.42, -0.02)
  s.bezierCurveTo(-0.38, 0.24, -0.12, 0.38, 0.04, 0.56)
  s.bezierCurveTo(0.1, 0.36, 0.12, 0.22, 0.2, 0.17)
  s.bezierCurveTo(0.25, 0.2, 0.29, 0.29, 0.33, 0.31)
  s.bezierCurveTo(0.46, 0.14, 0.47, -0.1, 0.41, -0.25)
  s.bezierCurveTo(0.34, -0.44, 0.18, -0.5, 0, -0.5)
  return s
}
function dropShape() {
  const s = new THREE.Shape()
  s.moveTo(0, -0.24)
  s.bezierCurveTo(-0.2, -0.24, -0.23, -0.02, -0.15, 0.1)
  s.bezierCurveTo(-0.08, 0.2, -0.02, 0.22, 0.02, 0.3)
  s.bezierCurveTo(0.06, 0.18, 0.15, 0.04, 0.14, -0.08)
  s.bezierCurveTo(0.13, -0.19, 0.08, -0.24, 0, -0.24)
  return s
}
let flameGeo = null
export function buildFlame() {
  if (!flameGeo) {
    const body = new THREE.ExtrudeGeometry(flameShape(), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.07, bevelSegments: 14, curveSegments: 48 })
    body.center()
    const drop = new THREE.ExtrudeGeometry(dropShape(), { depth: 0.01, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 14, curveSegments: 48 })
    drop.center()
    flameGeo = { body, drop }
  }
  const g = new THREE.Group()
  const d1 = new THREE.Mesh(flameGeo.drop, silver); d1.position.set(-0.06, -0.16, 0.2)
  const d2 = d1.clone(); d2.position.z = -0.2; d2.rotation.y = Math.PI
  g.add(new THREE.Mesh(flameGeo.body, faceMat), d1, d2)
  return g
}

// same treatment as the heart: iridescent silver frame, glossy black enamel face on both sides
// `keep` leaves the shape where it was drawn (only centred in depth) and insets around its middle
function locket(shape, k = 0.78, keep = false) {
  const opts = (depth, t, sz) => ({ depth, bevelEnabled: true, bevelThickness: t, bevelSize: sz, bevelSegments: 10, curveSegments: 64 })
  const pts = shape.getPoints(96)
  const c = keep ? new THREE.Box2().setFromPoints(pts).getCenter(new THREE.Vector2()) : new THREE.Vector2()
  const inset = new THREE.Shape(pts.map((v) => v.clone().sub(c).multiplyScalar(k).add(c)))
  const back = new THREE.ExtrudeGeometry(shape, opts(0.08, 0.055, 0.045))
  const face = new THREE.ExtrudeGeometry(inset, { ...opts(0.01, 0.045, 0.04), bevelSegments: 14 })
  if (keep) { back.translate(0, 0, -0.04); face.translate(0, 0, -0.005) } else { back.center(); face.center() }
  const g = new THREE.Group()
  const f1 = new THREE.Mesh(face, faceMat); f1.position.z = 0.075
  const f2 = f1.clone(); f2.position.z = -0.075
  g.add(new THREE.Mesh(back, shimmer), f1, f2)
  return g
}

// Five-point puffy star, hung from its top point.
function star() {
  const s = new THREE.Shape()
  for (let i = 0; i <= 10; i++) {
    const r = i % 2 ? 0.19 : 0.42
    const a = Math.PI / 2 + (i / 10) * Math.PI * 2
    const x = Math.cos(a) * r, y = Math.sin(a) * r
    i ? s.lineTo(x, y) : s.moveTo(x, y)
  }
  const body = locket(s, 0.72)
  body.position.y = 0.03
  const g = new THREE.Group()
  g.add(body, bail(0.49))
  g.position.y = -0.04
  return g
}

// Bell turned on a lathe, with a dark band at the lip and a clapper ball.
function bell() {
  const pts = [[0, 0.27], [0.05, 0.27], [0.08, 0.24], [0.1, 0.16], [0.12, 0.05], [0.15, -0.06], [0.2, -0.16], [0.25, -0.21], [0.255, -0.235], [0.235, -0.245],
    [0.2, -0.22], [0.16, -0.17], [0.12, -0.08], [0.095, 0.04], [0.075, 0.15], [0.04, 0.21], [0, 0.22]]
  const geo = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 72)
  const g = new THREE.Group()
  const body = new THREE.Mesh(geo, silver)
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.014, 14, 72), oxidized); band.rotation.x = Math.PI / 2; band.position.y = -0.17
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 32, 20), silver); knob.position.y = 0.28
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.06, 32, 20), satin); clapper.position.y = -0.24
  g.add(body, band, knob, clapper, bail(0.36))
  g.position.y = 0.02
  return g
}

// Puffy crescent moon with a tiny crystal star near its tip.
function moon() {
  const R1 = 0.38, cx = 0.2, R2 = 0.3
  const ix = (cx * cx + R1 * R1 - R2 * R2) / (2 * cx), iy = Math.sqrt(R1 * R1 - ix * ix)
  const a1 = Math.atan2(iy, ix), a2 = Math.atan2(iy, ix - cx)
  const s = new THREE.Shape()
  s.absarc(0, 0, R1, a1, Math.PI * 2 - a1, false)
  s.absarc(cx, 0, R2, -a2, a2, true)
  const g = new THREE.Group()
  g.add(locket(s, 0.8))
  const gem = new THREE.Mesh(new THREE.SphereGeometry(0.035, 24, 16), crystal); gem.position.set(0.3, -0.05, 0.03)
  g.add(gem, bail(0.44))
  return g
}

// Mitten: one silhouette, rounded top with the thumb lobe on the side, on a satin cuff.
function mitten() {
  const s = new THREE.Shape()
  s.moveTo(-0.15, -0.17)
  s.lineTo(-0.15, -0.12)
  s.bezierCurveTo(-0.22, -0.11, -0.31, -0.06, -0.33, 0.03)   // thumb, outer edge, leaning out
  s.bezierCurveTo(-0.35, 0.11, -0.28, 0.15, -0.23, 0.12)     // thumb tip
  s.bezierCurveTo(-0.19, 0.1, -0.17, 0.04, -0.155, 0.0)      // inner edge down into the notch
  s.bezierCurveTo(-0.17, 0.12, -0.16, 0.24, 0.01, 0.24)      // over the top of the hand
  s.bezierCurveTo(0.15, 0.23, 0.17, 0.12, 0.17, 0.02)
  s.lineTo(0.17, -0.17)
  s.lineTo(-0.15, -0.17)
  const g = new THREE.Group()
  const hand = locket(s, 0.78, true)
  const cuff = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.3, 10, 24), satin)
  cuff.rotation.z = Math.PI / 2; cuff.scale.set(1, 1, 0.9); cuff.position.set(0.01, -0.22, 0)
  g.add(hand, cuff, bail(0.31))
  g.position.y = 0.02
  return g
}

// Silver snowman: oxidized eyes and buttons, satin nose, scarf and hat.
function snowman() {
  const g = new THREE.Group()
  const pearl = silver
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.27, 64, 48), pearl); body.position.y = -0.24
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 64, 48), pearl); head.position.y = 0.13
  g.add(body, head)
  const dot = (r, x, y, z) => { const d = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), coal); d.position.set(x, y, z); g.add(d) }
  dot(0.022, -0.065, 0.17, 0.18); dot(0.022, 0.065, 0.17, 0.18)
  for (let k = 0; k < 5; k++) { const a = -0.5 + k * 0.25; dot(0.011, Math.sin(a) * 0.08, 0.105 - Math.cos(a) * 0.03, 0.18) }
  for (const y of [-0.13, -0.24, -0.35]) dot(0.022, 0, y, Math.sqrt(0.27 ** 2 - (y + 0.24) ** 2) - 0.005)
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.17, 32), satin)
  nose.rotation.x = Math.PI / 2; nose.position.set(0, 0.13, 0.26)
  g.add(nose)
  const knit = satin
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 16, 48), knit)
  scarf.rotation.x = Math.PI / 2; scarf.position.y = -0.03
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.13, 8, 20), knit)
  tail.scale.z = 0.5
  tail.position.set(0.09, -0.12, 0.16); tail.rotation.z = 0.25
  g.add(scarf, tail)
  // hat turned on a lathe: rounded brim edge, soft top
  const hatProfile = [[0, 0], [0.16, 0], [0.175, 0.008], [0.172, 0.02], [0.115, 0.025], [0.11, 0.05], [0.108, 0.14], [0.1, 0.165], [0.07, 0.172], [0, 0.172]]
  const hat = new THREE.Mesh(new THREE.LatheGeometry(hatProfile.map(([x, y]) => new THREE.Vector2(x, y)), 64), silver)
  hat.position.y = 0.29
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.012, 12, 64), oxidized); band.rotation.x = Math.PI / 2; band.position.y = 0.335
  g.add(hat, band, bail(0.5))
  return g
}

// placeholder: a faint outline where the next charm will hang
function empty() {
  const g = new THREE.Group()
  const m = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.012, 8, 64), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.25 }))
  m.position.y = -0.3
  g.add(m)
  return g
}


// Christmas tree: three tiers in one outline, a few crystal baubles.
function tree() {
  const P = [[0, 0.36], [0.13, 0.18], [0.07, 0.18], [0.22, -0.02], [0.12, -0.02], [0.3, -0.24], [0.06, -0.24], [0.06, -0.34],
    [-0.06, -0.34], [-0.06, -0.24], [-0.3, -0.24], [-0.12, -0.02], [-0.22, -0.02], [-0.07, 0.18], [-0.13, 0.18]]
  const s = new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x, y)))
  const g = new THREE.Group()
  g.add(locket(s, 0.7, true))
  for (const [x, y] of [[0.05, 0.1], [-0.09, -0.08], [0.13, -0.17], [-0.16, -0.19]]) {
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.028, 20, 14), crystal); gem.position.set(x, y, 0.1); g.add(gem)
  }
  g.add(bail(0.45))
  return g
}

// Gift box: rounded silver box, satin ribbon both ways, bow on top.
function gift() {
  const g = new THREE.Group()
  g.add(new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.42, 0.32, 5, 0.05), silver))
  g.add(new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.44, 0.34, 3, 0.02), satin))
  g.add(new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.09, 0.34, 3, 0.02), satin))
  for (const d of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.02, 12, 32), satin)
    loop.scale.set(1.25, 0.8, 1); loop.rotation.z = d * 0.45; loop.position.set(d * 0.08, 0.27, 0)
    g.add(loop)
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.035, 20, 14), satin); knot.position.y = 0.245
  g.add(knot, bail(0.36))
  g.position.y = -0.06
  return g
}

// Candy cane: a hooked silver rod in alternating polished / shimmer stripes.
function cane() {
  const pts = []
  for (let i = 0; i <= 10; i++) pts.push(new THREE.Vector3(0.1, -0.38 + i * 0.05, 0))
  for (let i = 1; i <= 16; i++) { const a = (i / 16) * Math.PI; pts.push(new THREE.Vector3(-0.02 + Math.cos(a) * 0.12, 0.12 + Math.sin(a) * 0.12, 0)) }
  for (let i = 1; i <= 2; i++) pts.push(new THREE.Vector3(-0.14, 0.12 - i * 0.04, 0))
  const curve = new THREE.CatmullRomCurve3(pts)
  const g = new THREE.Group()
  const N = 14
  for (let i = 0; i < N; i++) {
    const sub = []
    for (let j = 0; j <= 8; j++) sub.push(curve.getPointAt((i + j / 8) / N))
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sub), 12, 0.06, 18, false), i % 2 ? shimmer : silver))
  }
  for (const u of [0, 1]) { const cap = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 14), silver); cap.position.copy(curve.getPointAt(u)); g.add(cap) }
  const b = bail(0.35); b.position.x = -0.02
  g.add(b)
  g.position.x = 0.025; g.scale.setScalar(1.2)
  return g
}

// Snow globe: clear crystal ball with a little silver tree inside, on a satin base.
function globe() {
  const g = new THREE.Group()
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.27, 64, 48), crystal); ball.position.y = 0.02
  const base = new THREE.Mesh(new THREE.LatheGeometry([[0, -0.36], [0.2, -0.36], [0.23, -0.33], [0.22, -0.24], [0.17, -0.2], [0, -0.2]].map(([x, y]) => new THREE.Vector2(x, y)), 64), satin)
  const t1 = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.16, 32), silver); t1.position.y = -0.07
  const t2 = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.13, 32), silver); t2.position.y = 0.02
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), shimmer); top.position.y = 0.1
  g.add(t1, t2, top, ball, base, bail(0.34))
  return g
}

const BUILDERS = { disco, flake, heart, snowman, star, bell, moon, mitten, tree, gift, cane, globe, empty }
// Wrapped so the origin is the centre of the bail's top wire: that is the point that rests on
// the jump ring, and scaling around it keeps the charm hooked.
// Each kind is built once; every charm on screen is a clone sharing its geometry and materials, so a
// long chain (rebuilt on every resize) costs almost nothing to lay out and never piles up GPU memory.
const made = new Map()
export function buildCharm(kind) {
  if (!BUILDERS[kind]) kind = 'disco'
  if (!made.has(kind)) made.set(kind, makeCharm(kind))
  return made.get(kind).clone()
}
function makeCharm(kind) {
  const g = BUILDERS[kind]()
  const wrap = new THREE.Group()
  wrap.add(g)
  wrap.updateMatrixWorld(true)
  let found = null
  g.traverse((o) => { if (o.userData.bail) found = o })
  wrap.userData.bailTube = 0
  if (found) {
    const s = found.getWorldScale(new THREE.Vector3()).x
    const top = found.getWorldPosition(new THREE.Vector3()).y + found.userData.bail.r * s
    g.position.y -= top
    wrap.userData.bailTube = found.userData.bail.tube * s
  }
  return wrap
}
