// Copied from zimowy-lancuszek/xd/web/src (the xd app). Changes: pause()/destroy() added.
// One WebGL canvas for the whole story: a deep colour backdrop lit like a product shot (shader)
// and silver charms hanging on a real chain in front of it, swinging with pendulum physics.
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { buildCharm, buildFlame, linkMaterial } from './charms.js'
import { clink } from './audio.js'

const BG_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }`
// Draped silk backdrop, the way jewellery is shot: a few long soft folds that move very slowly,
// lit by one key light, with a silky sheen on the fold crests. Output is linear; tone mapping +
// sRGB happen in the OutputPass.
const BG_FRAG = `
precision highp float;
varying vec2 vUv;
uniform float uTime; uniform vec2 uRes; uniform vec3 uColor; uniform vec2 uSpot; uniform vec2 uTilt; uniform float uClock; uniform vec3 uTap[12];
// sin-free hash on whole pixel coordinates: sin() of big numbers streaks on many phone GPUs
float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
// height of the cloth: folds run mostly top to bottom and fan out a little towards the floor
float cloth(vec2 p, float t){
  float x = p.x * (1.15 - p.y * .35) + .18 * sin(p.y * 1.6 + t * .23);
  float h = .50 * sin(x * 3.3 + 1.1 * sin(p.y * 1.1 + .6 + t * .11) + t * .21)
          + .26 * sin(x * 5.9 - p.y * 1.4 + 2.1 - t * .16)
          + .10 * sin(x * 11.3 + p.y * 2.7 + .7 + t * .09);
  // taps: a soft swell rolls outward from the finger and settles, like pressing into silk
  for (int i = 0; i < 12; i++) {
    float age = uClock - uTap[i].z;
    if (age < 0. || age > 4.) continue;
    float d = length(p - uTap[i].xy);
    float fade = exp(-age * 1.1) * smoothstep(0., .12, age);
    h += .32 * fade * exp(-pow((d - age * .42) * 5.5, 2.));
    h -= .22 * fade * exp(-d * d * 18.);
  }
  return h;
}
void main(){
  vec2 uv = vUv;
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2((uv.x - .5) * aspect, uv.y - .5);
  float t = uTime;
  vec2 q = p + uTilt * vec2(.03, .02);
  float e = .004;
  float h = cloth(q, t);
  vec2 g = vec2(cloth(q + vec2(e, 0.), t) - h, cloth(q + vec2(0., e), t) - h) / e;
  // the light pool breathes a little so the silk never sits dead still
  vec3 n = normalize(vec3(-g * .11, 1.));
  vec3 L = normalize(vec3(-.35, .55, .75));
  float diff = clamp(dot(n, L), 0., 1.);
  // silk: a broad, soft sheen on the folds facing the light
  vec3 H = normalize(L + vec3(0., 0., 1.));
  float sheen = pow(clamp(dot(n, H), 0., 1.), 18.);
  vec2 s = uSpot + vec2(.06 * sin(t * .13), .04 * sin(t * .17 + 1.));
  float d = length((p - s) * vec2(1., .8));
  float key = exp(-d * d * 3.2);
  vec3 col = uColor * (.10 + (.30 + 1.1 * key) * diff * diff);
  col += mix(uColor, vec3(1.), .35) * sheen * (.10 + .55 * key);
  col *= smoothstep(1.3, .25, length(p * vec2(.95, .8)));
  // fixed grain (not re-rolled each frame, so nothing shimmers) breaks up banding in the dark gradient
  col += (hash(mod(floor(gl_FragCoord.xy), 1024.)) - .5) * .006;
  gl_FragColor = vec4(max(col, 0.), 1.);
}`

// per-slide backdrop colour: silver reads best on deep, saturated grounds
export const MOODS = {
  start: '#26407a', intro: '#5a2a62', calm: '#1d5a50', stats: '#283670', chain: '#43337a',
  quiz: '#175463', form: '#26407a', end: '#6a2840', lost: '#30303a', og: '#26407a',
}

function studioEnv(renderer) {
  // equirect studio: one big warm softbox above, cool window light on the side, dark room
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512
  const g = cv.getContext('2d')
  const room = g.createLinearGradient(0, 0, 0, 512)
  room.addColorStop(0, '#5a5a66'); room.addColorStop(0.5, '#2a2a33'); room.addColorStop(1, '#0c0c10')
  g.fillStyle = room; g.fillRect(0, 0, 1024, 512)
  const soft = (x, y, w, h, col, blur) => { g.filter = `blur(${blur}px)`; g.fillStyle = col; g.fillRect(x, y, w, h); g.filter = 'none' }
  soft(300, 20, 420, 90, '#fff4e6', 18)   // overhead softbox (warm)
  soft(40, 140, 120, 220, '#cfe0ff', 22)  // window light (cool)
  soft(820, 170, 90, 180, '#ffc28a', 26)  // lamp (warm)
  soft(560, 230, 30, 120, '#ffffff', 6)   // sharp strip for crisp highlights
  const tex = new THREE.CanvasTexture(cv)
  tex.mapping = THREE.EquirectangularReflectionMapping
  tex.colorSpace = THREE.SRGBColorSpace
  const pm = new THREE.PMREMGenerator(renderer)
  const out = pm.fromEquirectangular(tex).texture
  pm.dispose(); tex.dispose()
  return out
}

// Cable-chain link: an oval with straight sides and round ends, the same wire thickness all the
// way round (a squashed torus thins the wire at the ends, which is what made it look cheap).
class Stadium extends THREE.Curve {
  constructor(a, r) { super(); this.a = a; this.r = r }
  getPoint(u, out = new THREE.Vector3()) {
    const { a, r } = this, straight = 2 * a, arc = Math.PI * r, total = 2 * straight + 2 * arc
    let d = u * total
    if (d < straight) return out.set(-a + d, -r, 0)
    d -= straight
    if (d < arc) { const t = -Math.PI / 2 + d / r; return out.set(a + Math.cos(t) * r, Math.sin(t) * r, 0) }
    d -= arc
    if (d < straight) return out.set(a - d, r, 0)
    d -= straight
    const t = Math.PI / 2 + d / r
    return out.set(-a + Math.cos(t) * r, Math.sin(t) * r, 0)
  }
}
const LINK_A = 0.045, LINK_R = 0.052, LINK_T = 0.019
const LINK_GEO = new THREE.TubeGeometry(new Stadium(LINK_A, LINK_R), 96, LINK_T, 12, true)
// link geometry, in units of `size`
const LINK = { side: LINK_R, tube: LINK_T, end: LINK_A + LINK_R, endTube: LINK_T }
// links alternate flat / upright; `phase` picks which comes first. userData.links keeps every
// link's centre, rotation and whether it is twisted, so rings can be hooked through real wire.
function chainAlong(curve, spacing = 0.15, size = 1, phase = 0, count = 0) {
  const len = curve.getLength()
  const n = count || Math.max(2, Math.floor(len / spacing))
  const mesh = new THREE.InstancedMesh(LINK_GEO, linkMaterial, n)
  const one = new THREE.Vector3(size, size, size)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), twist = new THREE.Quaternion()
  const X = new THREE.Vector3(1, 0, 0)
  const links = []
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n
    const twisted = (i + phase) % 2 === 1
    q.setFromUnitVectors(X, curve.getTangentAt(u))
    twist.setFromAxisAngle(X, twisted ? Math.PI / 2 : 0)
    q.multiply(twist)
    const p = curve.getPointAt(u)
    m.compose(p, q, one)
    mesh.setMatrixAt(i, m)
    links.push({ p, q: q.clone(), twisted, u })
  }
  mesh.userData.links = links
  return mesh
}

export function createStage(canvas) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  const dpr = Math.min(devicePixelRatio, 2)
  renderer.setPixelRatio(dpr)
  renderer.toneMapping = THREE.AgXToneMapping
  renderer.toneMappingExposure = 1.1

  const scene = new THREE.Scene()
  scene.environment = studioEnv(renderer)
  scene.environmentIntensity = 1.1
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50)
  camera.position.set(0, 0, 10)

  // key light from above-front, cool rim from the window behind
  const key = new THREE.SpotLight('#fff1de', 14, 30, 0.45, 0.8, 1.6); key.position.set(1.5, 7, 6); scene.add(key, key.target)
  const rim = new THREE.DirectionalLight('#9fbfff', 1.6); rim.position.set(-3, 2, -5); scene.add(rim)

  // background quad lives in the same scene so bloom and tone mapping treat it the same
  const bgU = { uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uColor: { value: new THREE.Color(MOODS.start) }, uSpot: { value: new THREE.Vector2(0, .1) }, uTilt: { value: new THREE.Vector2() }, uClock: { value: 0 }, uTap: { value: Array.from({ length: 12 }, () => new THREE.Vector3(0, 0, -99)) } }
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: BG_VERT, fragmentShader: BG_FRAG, uniforms: bgU, depthWrite: false, depthTest: false }))
  bg.frustumCulled = false; bg.renderOrder = -1
  scene.add(bg)
  let mood = new THREE.Color(MOODS.start)

  // MSAA render target so thin chain links stay smooth with post-processing
  // half-float keeps the dark gradient smooth; multisampling float targets needs EXT_color_buffer_float,
  // which some Android GPUs lack (the frame then comes out broken), so ask for each only when it's there
  const ext = (n) => renderer.extensions.has(n)
  const floatRT = ext('EXT_color_buffer_float') || ext('EXT_color_buffer_half_float')
  const rt = new THREE.WebGLRenderTarget(1, 1, {
    type: floatRT ? THREE.HalfFloatType : THREE.UnsignedByteType,
    samples: !floatRT || ext('EXT_color_buffer_float') ? (dpr > 1.5 ? 2 : 4) : 0,
  })
  const composer = new EffectComposer(renderer, rt)
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.14, 0.35, 1.4)
  composer.addPass(bloom)
  composer.addPass(new OutputPass())
  // last step: half a level of fixed noise on the 8-bit output, so the slow light never shows bands
  composer.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `precision highp float; uniform sampler2D tDiffuse; varying vec2 vUv;
      float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
      void main(){ vec4 c = texture2D(tDiffuse, vUv); gl_FragColor = vec4(c.rgb + (hash(mod(floor(gl_FragCoord.xy), 1024.)) - .5) / 255., c.a); }`,
  }))

  // everything hangs inside a fitter, so the keyboard can shrink/raise the whole stage without
  // fighting the rigs' own enter/leave animations
  const fitter = new THREE.Group(); scene.add(fitter)
  const fit = { y: 0, s: 1 }, fitTo = { y: 0, s: 1 }
  let rig = new THREE.Group(); fitter.add(rig)
  let hangers = []
  let fallers = []
  let layout = { mode: 'none' }
  let viewH = 1, viewW = 1
  let pan = {
    enabled: false, s: 0, v: 0, realV: 0, min: 0, max: 0, slotArc: 1,
    target: null, dragging: false, dragV: 0, lastDragT: 0,
    centerIdx: -1, onFocus: null, onArrive: null,
  }
  let uCurve = null
  let rope = { sag: 0, sagV: 0, sway: 0, swayV: 0 }
  const resetPan = () => {
    pan = {
      enabled: false, s: 0, v: 0, realV: 0, min: 0, max: 0, slotArc: 1,
      target: null, dragging: false, dragV: 0, lastDragT: 0,
      centerIdx: -1, onFocus: null, onArrive: null,
    }
    uCurve = null
    rope = { sag: 0, sagV: 0, sway: 0, swayV: 0 }
  }
  const nearestIdx = (sVal) => {
    if (!hangers.length) return -1
    return Math.max(0, Math.min(hangers.length - 1, Math.round(sVal / Math.max(0.01, pan.slotArc))))
  }
  const _uP = new THREE.Vector3(), _uT = new THREE.Vector3(), _uQ = new THREE.Quaternion(), _uTw = new THREE.Quaternion()
  const _uM = new THREE.Matrix4(), _uDown = new THREE.Vector3(), _uZero = new THREE.Vector3(0, 0, 0), _uX = new THREE.Vector3(1, 0, 0)
  function evalUCurve(uc, t, outP, outT) {
    const { halfW, baseY, sag } = uc
    const belly = Math.max(0, 1 - t * t * 0.65)
    outP.set(
      t * halfW + rope.sway * belly,
      baseY + (sag + rope.sag) * (t * t) - rope.sag,
      0.28 * Math.cos(Math.min(Math.PI / 2, Math.abs(t) * 1.05)),
    )
    if (outT) {
      const dx = halfW - (t * t * 0.65 < 1 ? rope.sway * 1.3 * t : 0)
      const dy = 2 * (sag + rope.sag) * t
      const at = Math.abs(t) * 1.05
      const dz = at < Math.PI / 2 ? -0.28 * 1.05 * Math.sin(at) * Math.sign(t) : 0
      outT.set(dx, dy, dz).normalize()
    }
  }
  function rebuildArcTable(uc) {
    const { N, tMax, ts, ss } = uc
    let acc = 0
    const prev = new THREE.Vector3(), cur = new THREE.Vector3()
    for (let i = 0; i <= N; i++) {
      const t = -tMax + (2 * tMax * i) / N
      ts[i] = t
      evalUCurve(uc, t, cur)
      if (i > 0) acc += cur.distanceTo(prev)
      ss[i] = acc
      prev.copy(cur)
    }
    uc.totalS = acc
  }
  function sampleUCurve(uc, s, outP, outQ, twisted) {
    const { N, ts, ss } = uc
    let lo = 0, hi = N
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1
      if (ss[mid] <= s) lo = mid; else hi = mid
    }
    const span = ss[hi] - ss[lo]
    const f = span > 1e-6 ? (s - ss[lo]) / span : 0
    const t = ts[lo] + (ts[hi] - ts[lo]) * f
    evalUCurve(uc, t, outP, _uT)
    outQ.setFromUnitVectors(_uX, _uT)
    if (twisted) { _uTw.setFromAxisAngle(_uX, Math.PI / 2); outQ.multiply(_uTw) }
  }
  function syncScrollableU() {
    if (!uCurve) return
    const uc = uCurve
    const sCenter = uc.totalS * 0.5
    const mStart = Math.floor((pan.s - sCenter) / uc.linkStep) - 1
    for (let i = 0; i < uc.maxLinks; i++) {
      const m = mStart + i
      const s = sCenter + m * uc.linkStep - pan.s
      if (s < 0 || s > uc.totalS) {
        _uM.compose(_uZero, _uQ.identity(), _uZero)
      } else {
        sampleUCurve(uc, s, _uP, _uQ, (m & 1) !== 0)
        _uM.compose(_uP, _uQ, uc.one)
      }
      uc.mesh.setMatrixAt(i, _uM)
    }
    uc.mesh.instanceMatrix.needsUpdate = true
    for (const h of hangers) {
      const s = sCenter + h.arcPos - pan.s
      if (s < 0.04 || s > uc.totalS - 0.04) {
        h.pivot.visible = false
      } else {
        h.pivot.visible = true
        sampleUCurve(uc, s, _uP, _uQ, false)
        _uDown.set(0, -1, 0).applyQuaternion(_uQ).multiplyScalar(LINK.side * uc.linkSize)
        h.pivot.position.copy(_uP).add(_uDown)
      }
    }
  }

  // A hanger = jump ring + swivel + charm. The pivot sits on the chain wire the jump ring hooks over.
  // The jump ring stands edge-on (so it threads a face-on link); the swivel's fixed eye hangs
  // face-on from it. Below the swivel barrel everything (lower eye + charm) can turn freely,
  // so spinning a charm never drags one ring through another.
  const RING = { r: 0.085, tube: 0.021 }
  const EYE = { r: 0.03, tube: 0.01 }
  const ringGeo = new THREE.TorusGeometry(RING.r, RING.tube, 16, 40)
  const eyeGeo = new THREE.TorusGeometry(EYE.r, EYE.tube, 12, 32)
  const barrelGeo = new THREE.CapsuleGeometry(0.02, 0.03, 8, 24)
  const collarGeo = new THREE.TorusGeometry(0.021, 0.005, 8, 28)
  const pinGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.02, 16)
  const makeHanger = (kind, { scale = 1, wire = 0.02 } = {}) => {
    const pivot = new THREE.Group()
    const inner = new THREE.Group()
    inner.scale.setScalar(scale)
    const ring = new THREE.Mesh(ringGeo, linkMaterial)
    ring.rotation.y = Math.PI / 2
    ring.position.y = wire / scale + RING.tube - RING.r
    // swivel: upper eye (face-on, rests on the ring's bottom wire) + barrel
    const ringBottom = ring.position.y - RING.r
    const eye = new THREE.Mesh(eyeGeo, linkMaterial)
    eye.position.y = ringBottom + RING.tube + EYE.tube - EYE.r
    const barrelTop = eye.position.y - EYE.r + EYE.tube * 0.6
    const barrel = new THREE.Mesh(barrelGeo, linkMaterial)
    barrel.position.y = barrelTop - 0.035
    const c1 = new THREE.Mesh(collarGeo, linkMaterial); c1.rotation.x = Math.PI / 2; c1.position.y = barrelTop - 0.02
    const c2 = c1.clone(); c2.position.y = barrelTop - 0.05
    inner.add(ring, eye, barrel, c1, c2)
    // the turning part: pin + lower eye (edge-on) + charm
    const spinner = new THREE.Group()
    spinner.position.y = barrelTop - 0.068
    const pin = new THREE.Mesh(pinGeo, linkMaterial); pin.position.y = -0.006
    const low = new THREE.Mesh(eyeGeo, linkMaterial); low.rotation.y = Math.PI / 2
    low.position.y = -0.014 - EYE.r + EYE.tube * 0.5
    spinner.add(pin, low)
    spinner.userData.hookY = low.position.y - EYE.r
    inner.add(spinner)
    pivot.add(inner)
    const h = { pivot, inner, ring, spinner, kind, theta: 0, omega: 0, phi: 0, phiV: 0, spin: 0, spinV: 0, sway: Math.random() * 6, pop: 1, popV: 0, landed: true }
    setCharm(h, kind)
    return h
  }
  function setCharm(h, kind) {
    const charm = buildCharm(kind)
    // charm origin = centre of the bail's top wire; rest it on the swivel's lower eye
    charm.position.y = h.spinner.userData.hookY + EYE.tube + charm.userData.bailTube
    h.spinner.add(charm)
    h.charm = charm; h.kind = kind
  }
  // replace the charm on a hanger: the old one drops off, the new one pops onto the ring
  function swapCharm(h, kind, dir = 1) {
    const old = h.charm
    if (old) {
      rig.attach(old)
      fallers.push({ obj: old, vx: -dir * (0.9 + Math.random() * 0.5), vy: 1.4, rotV: -dir * (3 + Math.random() * 2) })
    }
    setCharm(h, kind)
    h.pop = 0.3; h.popV = 0; h.landed = false; h.silentLand = true
    h.charm.scale.setScalar(h.pop)
    h.omega += dir * 0.7
    clink(0.55, 0.96 + Math.random() * 0.22)
  }

  // Changing the scene: the old rig sinks and shrinks away, the new one settles in from above.
  let leaving = []
  let instant = false
  function clear() {
    if (instant || reduce || !rig.children.length) {
      fitter.remove(rig)
      rig.traverse((o) => { if (o.isInstancedMesh) o.dispose() })
    } else leaving.push({ rig, t: 0, y: rig.position.y, s: rig.scale.x })
    rig = new THREE.Group(); fitter.add(rig)
    rig.userData.enter = instant || reduce ? 1 : 0
    hangers = []
    fallers = []
    flying.forEach((fl) => scene.remove(fl.f)); flying = []
    resetPan()
  }
  // Fit the current charm into a band of the screen (CSS px from the canvas top), or back to normal.
  function fitInto(topPx, bottomPx) {
    if (topPx == null || !rig.children.length) { fitTo.y = 0; fitTo.s = 1; return }
    const keep = { fy: fitter.position.y, fs: fitter.scale.x, ry: rig.position.y, rs: rig.scale.x }
    fitter.position.y = 0; fitter.scale.setScalar(1); rig.position.y = 0; rig.scale.setScalar(1)
    scene.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(rig)
    fitter.position.y = keep.fy; fitter.scale.setScalar(keep.fs); rig.position.y = keep.ry; rig.scale.setScalar(keep.rs)
    if (box.isEmpty()) return
    const ch = canvas.clientHeight || 1
    const wy = (px) => camera.position.y + viewH / 2 - (px / ch) * viewH
    const top = wy(topPx), bottom = wy(bottomPx)
    const room = (top - bottom) * 0.9
    const s = Math.max(0.35, Math.min(1, room / (box.max.y - box.min.y)))
    fitTo.s = s
    fitTo.y = (top + bottom) / 2 - s * (box.min.y + box.max.y) / 2
  }
  function stepRigs(dt) {
    const fk = 1 - Math.exp(-dt * (reduce ? 60 : 11))
    fit.y += (fitTo.y - fit.y) * fk; fit.s += (fitTo.s - fit.s) * fk
    fitter.position.y = fit.y; fitter.scale.setScalar(fit.s)
    for (const l of leaving) {
      l.t += dt / 0.32
      const e = Math.min(1, l.t) ** 2
      l.rig.position.y = l.y - e * 0.9
      l.rig.scale.setScalar(l.s * (1 - e * 0.25))
    }
    leaving = leaving.filter((l) => {
      if (l.t < 1) return true
      fitter.remove(l.rig); l.rig.traverse((o) => { if (o.isInstancedMesh) o.dispose() }); return false
    })
    const en = rig.userData.enter
    if (en < 1) {
      rig.userData.enter = Math.min(1, en + dt / 0.55)
      const k = rig.userData.enter
      // starts after the old rig is mostly gone, eases out
      const e = k < 0.3 ? 0 : 1 - Math.pow(1 - (k - 0.3) / 0.7, 3)
      rig.position.y = (1 - e) * 0.7
      rig.scale.setScalar(0.9 + 0.1 * e)
      rig.visible = k >= 0.3
    }
  }

  function single(kind, { y = 0, scale = 1 } = {}) {
    clear()
    layout = { mode: 'single', kind, y, scale }
    const hs = scale * 1.15
    const sz = scale * 0.85
    // two links: first flat (threads the face-on key ring), last upright (holds the jump ring)
    const n = 2, pitch = 2 * (LINK.end - LINK.endTube) * sz
    const hook = y + 0.95 * scale
    const bottom = hook + LINK.end * sz
    const holder = new THREE.Group()
    const links = chainAlong(new THREE.LineCurve3(new THREE.Vector3(0, bottom + (n - 0.5) * pitch, 0), new THREE.Vector3(0, bottom - 0.5 * pitch, 0)), pitch, sz, 1, n)
    holder.add(links)
    const keyR = 0.24 * scale, keyT = 0.032 * scale
    const key = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 18, 56), linkMaterial)
    key.scale.setScalar(scale)
    const firstEnd = links.userData.links[0].p.y + LINK.end * sz
    key.position.y = firstEnd - LINK.endTube * sz - keyT + keyR
    holder.add(key)
    rig.add(holder)
    const last = links.userData.links[n - 1].p.y - LINK.end * sz
    const h = makeHanger(kind, { scale: hs, wire: LINK.endTube * sz })
    h.pivot.position.set(0, last, 0)
    h.holder = holder; h.baseY = last
    rig.add(h.pivot)
    hangers.push(h)
    nudge(0.35)
  }

  function chain(kinds, { y = 0.5, emptySlot = false, scrollable = false, focusIndex = null, onFocus = null } = {}) {
    clear()
    layout = { mode: 'chain', kinds, y, emptySlot, scrollable, focusIndex, onFocus }
    // emptySlot: true for one free slot, or a number of slots to fill one by one (fillEmpty)
    const all = emptySlot ? [...kinds, ...Array(emptySlot === true ? 1 : emptySlot).fill('empty')] : kinds
    const w = Math.min(viewW * 0.92, 7)
    const size = 0.68
    const down = new THREE.Vector3()

    if (scrollable && all.length > 3) {
      // Fixed U-shape catenary draped across the viewport; links & charms physically feed along the U!
      const linkStep = 0.1
      const halfW = Math.min(viewW * 0.56, 3.6)
      const sag = Math.min(0.95, Math.max(0.68, halfW * 0.52))
      const tMax = 1.75
      const N = 96
      const linksPerSlot = Math.max(8, Math.round(Math.min(viewW * 0.34, 1.06) / (2 * linkStep)) * 2)
      const slotArc = linksPerSlot * linkStep
      const scale = Math.min(0.64, Math.max(0.48, slotArc * 0.58))

      const uc = {
        halfW, baseY: y, sag, tMax, N,
        ts: new Float32Array(N + 1), ss: new Float32Array(N + 1), totalS: 0,
        linkStep, linkSize: size, one: new THREE.Vector3(size, size, size),
        maxLinks: 0, mesh: null,
      }
      rebuildArcTable(uc)
      uc.maxLinks = Math.ceil(uc.totalS / linkStep) + 6
      uc.mesh = new THREE.InstancedMesh(LINK_GEO, linkMaterial, uc.maxLinks)
      uc.mesh.frustumCulled = false
      rig.add(uc.mesh)
      uCurve = uc

      const startIdx = focusIndex != null
        ? Math.max(0, Math.min(all.length - 1, focusIndex))
        : (emptySlot ? Math.max(0, all.length - 2) : all.length - 1)

      all.forEach((kind, i) => {
        const h = makeHanger(kind, { scale, wire: LINK.tube * size })
        h.index = i
        h.arcPos = i * slotArc // even multiple of linkStep → always hooked through an upright link
        if (kind !== 'empty' && !instant) {
          h.pop = 0; h.landed = false
          h.delay = 0.08 + Math.min(4, Math.abs(i - startIdx)) * 0.07
          h.charm.scale.setScalar(0.0001)
        }
        rig.add(h.pivot)
        hangers.push(h)
      })

      pan.enabled = true
      pan.slotArc = slotArc
      pan.min = 0
      pan.max = (all.length - 1) * slotArc
      pan.centerIdx = startIdx
      pan.onFocus = onFocus
      const destS = startIdx * slotArc
      if (!instant && !reduce) {
        // physical discovery cue: start ~1.2 charms back and glide smoothly along the U into place
        const leadDir = startIdx > 0 ? -1 : 1
        pan.s = THREE.MathUtils.clamp(destS + leadDir * slotArc * 1.15, pan.min - slotArc * 0.25, pan.max + slotArc * 0.25)
        pan.target = destS
        pan.v = -leadDir * 1.1
        rope.swayV = leadDir * 0.9
        rope.sagV = 0.55
      } else {
        pan.s = destS
      }
      syncScrollableU()
      nudge(0.35)
      return
    }

    const leftX = -w / 2 - 0.2, rightX = w / 2 + 0.2, sag = scrollable ? 0.72 : 1.0, topY = scrollable ? y + sag : y + 0.9
    const pts = []
    for (let i = 0; i <= 40; i++) {
      const u = i / 40
      pts.push(new THREE.Vector3(THREE.MathUtils.lerp(leftX, rightX, u), topY - sag * (1 - Math.pow(2 * u - 1, 2)), Math.sin(u * Math.PI) * 0.3))
    }
    const curve = new THREE.CatmullRomCurve3(pts)
    const mesh = chainAlong(curve, 0.1, size)
    rig.add(mesh)
    const links = mesh.userData.links
    const scale = Math.min(0.68, (w * 0.66 / Math.max(all.length, 1)) / 0.8)
    all.forEach((kind, i) => {
      // nearest upright link to the even spacing; hook over its bottom wire
      const want = (i + 0.5) / all.length * 0.66 + 0.17
      let k = Math.round(want * links.length - 0.5)
      if (links[k].twisted) k += links[k + 1] && Math.abs(links[k + 1].u - want) < Math.abs((links[k - 1]?.u ?? -9) - want) ? 1 : -1
      const L = links[k]
      down.set(0, -1, 0).applyQuaternion(L.q).multiplyScalar(LINK.side * size)
      const h = makeHanger(kind, { scale, wire: LINK.tube * size })
      h.pivot.position.copy(L.p).add(down)
      h.index = i
      if (kind !== 'empty' && !instant) { h.pop = 0; h.landed = false; h.delay = 0.15 + i * 0.09; h.charm.scale.setScalar(0.0001) }
      rig.add(h.pivot)
      hangers.push(h)
    })
    nudge(0.3)
  }

  // picker: same chain and jump ring, the charm on it changes
  function swap(kind, dir = 1) {
    if (layout.mode !== 'single' || !hangers[0]) return single(kind)
    layout.kind = kind
    swapCharm(hangers[0], kind, dir)
  }

  function none() { clear(); layout = { mode: 'none' } }

  function fillEmpty(kind) {
    const slot = hangers.find((h) => h.kind === 'empty')
    if (!slot) return
    swapCharm(slot, kind, 1)
    slot.omega += 0.5
  }

  // screen rectangle (CSS px, relative to the canvas) around the last charm, for preview images
  function charmRect() {
    const h = hangers[hangers.length - 1]
    if (!h) return null
    const box = new THREE.Box3().setFromObject(h.charm)
    const r = canvas.getBoundingClientRect()
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
      const v = new THREE.Vector3(x, y, z).project(camera)
      const sx = (v.x + 1) / 2 * r.width, sy = (1 - v.y) / 2 * r.height
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy)
    }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
  }

  // A link-preview frame (1200×630) straight from the scene: the camera is re-aimed so the newest
  // charm sits on the right third, the silk is rendered at full size behind it with the light
  // pooled on the charm, then everything goes back the way it was before the next paint.
  function snapshot(W = 1200, H = 630) {
    const h = hangers[hangers.length - 1]
    if (!h) return null
    const cw = canvas.clientWidth, ch = canvas.clientHeight
    const saved = { pos: camera.position.clone(), spot: bgU.uSpot.value.clone(), taps: bgU.uTap.value.map((v) => v.clone()), tilt: bgU.uTilt.value.clone() }
    renderer.setPixelRatio(1); composer.setPixelRatio(1)
    renderer.setSize(W, H, false); composer.setSize(W, H); bloom.resolution.set(W / 2, H / 2)
    camera.aspect = W / H
    // only the new charm: no neighbours or chain behind the type
    const hidden = rig.children.filter((o) => o !== h.pivot && o.visible)
    hidden.forEach((o) => { o.visible = false })
    const box = new THREE.Box3().setFromObject(h.charm)
    const c = box.getCenter(new THREE.Vector3())
    const top = h.pivot.getWorldPosition(new THREE.Vector3()).y
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    // frame from the hook (top edge, so the ring reads as hanging from above) to just under the charm
    const span = (top - box.min.y) / 0.8
    const d = span / (2 * tan)
    camera.position.set(c.x - 0.5 * d * tan * camera.aspect, top - d * tan, c.z + d)
    camera.updateProjectionMatrix()
    bgU.uRes.value.set(W, H)
    bgU.uSpot.value.set(0.42, 0.04)
    bgU.uTilt.value.set(0, 0)
    bgU.uTap.value.forEach((v) => v.set(0, 0, -99))
    composer.render()
    const out = document.createElement('canvas'); out.width = W; out.height = H
    out.getContext('2d').drawImage(renderer.domElement, 0, 0)
    hidden.forEach((o) => { o.visible = true })
    renderer.setPixelRatio(dpr); composer.setPixelRatio(dpr)
    renderer.setSize(cw, ch, false); composer.setSize(cw, ch); bloom.resolution.set(cw / 2, ch / 2)
    camera.aspect = cw / ch
    camera.position.copy(saved.pos)
    camera.updateProjectionMatrix()
    bgU.uRes.value.set(cw * dpr, ch * dpr)
    bgU.uSpot.value.copy(saved.spot); bgU.uTilt.value.copy(saved.tilt)
    saved.taps.forEach((v, i) => bgU.uTap.value[i].copy(v))
    composer.render()
    return out
  }

  // small random sway, used when a slide appears
  function nudge(power = 0.3) { hangers.forEach((h) => { h.omega += (Math.random() - 0.5) * power; h.phiV += (Math.random() - 0.5) * power * 0.5 }) }
  // finger drag: charms follow the direction of the drag (right drag → swing right)
  function push(vx, vy = 0) { hangers.forEach((h) => { h.omega += vx * 0.006; h.phiV += vy * 0.003 }) }
  function isScrollable() { return pan.enabled }
  function scrollDrag(dxPx, dyPx = 0) {
    if (!pan.enabled) return push(dxPx, dyPx)
    const now = performance.now()
    pan.dragging = true
    pan.target = null
    // dragging right (dxPx > 0) pulls earlier charms down from the left → decreases arc offset pan.s
    let ds = -(dxPx / Math.max(1, canvas.clientWidth)) * viewW * 1.28
    if ((pan.s < pan.min && ds < 0) || (pan.s > pan.max && ds > 0)) ds *= 0.34
    pan.s += ds
    const dtS = Math.max(0.008, (now - pan.lastDragT) / 1000)
    if (pan.lastDragT && dtS < 0.16) {
      const instV = THREE.MathUtils.clamp(ds / dtS, -20, 20)
      pan.dragV = pan.dragV * 0.45 + instV * 0.55
    } else pan.dragV = 0
    pan.lastDragT = now
    // plush weighted necklace feel: pulling down deepens the U, horizontal pull sways the belly & swings charms
    rope.sagV += dyPx * 0.014 + Math.abs(dxPx) * 0.003
    rope.swayV += dxPx * 0.011
    hangers.forEach((h) => {
      if (!h.pivot.visible) return
      h.omega -= dxPx * 0.0045
      if (dyPx) h.phiV += dyPx * 0.0035
    })
  }
  function scrollRelease() {
    if (!pan.enabled || !pan.dragging) return
    pan.dragging = false
    const stale = performance.now() - pan.lastDragT > 110
    pan.v = stale ? 0 : THREE.MathUtils.clamp(pan.dragV * 1.12, -18, 18)
    pan.dragV = 0
    if (Math.abs(pan.v) < 0.32 && pan.s >= pan.min && pan.s <= pan.max) {
      const near = nearestIdx(pan.s)
      if (near >= 0) pan.target = near * pan.slotArc
    }
  }
  function scrollWheel(deltaPx) {
    if (!pan.enabled) return
    pan.dragging = false
    pan.target = null
    const dv = (deltaPx / Math.max(1, canvas.clientWidth)) * viewW * 4.4
    pan.v = THREE.MathUtils.clamp(pan.v + dv, -16, 16)
    rope.swayV -= deltaPx * 0.004
    rope.sagV += Math.abs(deltaPx) * 0.0025
  }
  function focus(index, { spinCharm = true } = {}) {
    const h = hangers.find((x) => x.index === index)
    if (!h) return
    if (pan.enabled) {
      pan.dragging = false
      pan.onArrive = null
      pan.centerIdx = index
      const dest = THREE.MathUtils.clamp(index * pan.slotArc, pan.min, pan.max)
      if (reduce) { pan.s = dest; pan.v = 0; pan.target = null; syncScrollableU() }
      else pan.target = dest
    }
    if (spinCharm) spin(h, 9)
  }
  function scrollToEnd(onDone) {
    if (!onDone) return
    const last = hangers[hangers.length - 1]
    if (!pan.enabled || reduce || !last) {
      if (last) spin(last, 10)
      return setTimeout(onDone, reduce ? 0 : 150)
    }
    const dist = pan.max - pan.s
    pan.dragging = false
    pan.target = pan.max
    if (Math.abs(dist) < 0.08) {
      spin(last, 10)
      return setTimeout(onDone, 160)
    }
    // brisk, juicy zip along the U to the empty slot, capped so long chains never feel slow
    pan.v = Math.max(pan.v, Math.min(20, Math.abs(dist) * 3.8)) * Math.sign(dist)
    rope.sagV += 0.65
    pan.onArrive = {
      target: pan.max,
      deadline: performance.now() + Math.min(720, Math.max(320, Math.abs(dist) * 140)),
      cb: () => { spin(last, 10); setTimeout(onDone, 140) },
    }
  }
  // tap on the background: a gentle push away from the tap
  function tapAt(x, y) {
    const r = canvas.getBoundingClientRect()
    const wx = ((x - r.left) / r.width - 0.5) * viewW
    if (!reduce) {
      const px = ((x - r.left) / r.width - 0.5) * (r.width / r.height), py = 0.5 - (y - r.top) / r.height
      const now = bgU.uClock.value
      // every tap gets its own ripple; running ones keep going (the slot reused is the oldest,
      // which with 12 slots has almost always finished)
      bgU.uTap.value.reduce((a, b) => (b.z < a.z ? b : a)).set(px, py, now)
    }
    hangers.forEach((h) => {
      if (!h.pivot.visible) return
      const dx = (h.pivot.position.x + rig.position.x) - wx
      h.omega += Math.sign(dx || 1) * 0.55 * Math.exp(-Math.abs(dx) * 0.6)
    })
    if (uCurve) rope.sagV += 0.35
  }
  // ---- warm flames: one tiny silver flame charm per warm, floating beside the charm ----------
  // up to MAX_FLAMES; when full, the oldest floats away as a new one arrives
  const FLAME_SIZE = 0.09, MAX_FLAMES = 6
  function makeFlame() {
    const g = buildFlame()
    g.userData = { ph: Math.random() * 6, grow: 0, size: FLAME_SIZE, tilt: (Math.random() - 0.5) * 0.4 }
    return g
  }
  let flying = []
  // spots scattered loosely around the charm, left and right and under it (never above, where the
  // chain is): each charm gets its own random layout, the same every time for that charm
  function scatter(h) {
    if (h.spots) return h.spots
    let seed = (h.index + 1) * 2654435761 % 4294967296
    const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296 }
    const deg = Math.PI / 180, spots = []
    for (let tries = 0; spots.length < MAX_FLAMES && tries < 400; tries++) {
      // from the upper-left side (160°) down under the charm (270°) round to the upper-right (380°)
      const a = (160 + rnd() * 220) * deg
      const pad = 0.02 + rnd() * 0.06
      if (spots.some((o) => Math.abs(o.a - a) < 30 * deg && Math.abs(o.pad - pad) < 0.05)) continue
      spots.push({ a, pad, z: (rnd() - 0.5) * 0.08 })
    }
    return (h.spots = spots)
  }
  function flameSpot(h, slot = 0) {
    h.pivot.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(h.charm)
    const c = box.getCenter(new THREE.Vector3())
    const sp = scatter(h)
    const { a, pad, z } = sp[slot % sp.length]
    const rx = (box.max.x - box.min.x) / 2 + 0.03 + pad, ry = (box.max.y - box.min.y) / 2 + 0.02 + pad
    const p = new THREE.Vector3(c.x + Math.cos(a) * rx, c.y + Math.sin(a) * ry, c.z + 0.08 + z)
    return h.pivot.worldToLocal(p)
  }
  const liveFlames = (h) => (h.flames ||= []).filter((f) => !f.userData.leaving)
  function freeSlot(h) {
    const used = new Set(liveFlames(h).map((f) => f.userData.slot))
    for (let i = 0; i < MAX_FLAMES; i++) if (!used.has(i)) return i
    return 0
  }
  // make room for one more: when full, the oldest flame floats up, spins and fades out
  function makeRoom(h) {
    const live = liveFlames(h)
    if (live.length < MAX_FLAMES) return freeSlot(h)
    const old = live[0]
    old.userData.leaving = 0.0001
    return old.userData.slot
  }
  function addFlame(h, slot, delay = 0) {
    const f = makeFlame()
    Object.assign(f.userData, { slot, delay, home: null })
    f.scale.setScalar(0.0001)
    h.pivot.add(f); h.flames.push(f)
    return f
  }
  // counts per hanger index; called right after a chain is laid out
  function setWarmMarks(counts) {
    counts.forEach((n, i) => {
      const h = hangers.find((x) => x.index === i)
      if (!h?.charm || h.kind === 'empty' || n <= 0) return
      h.flames ||= []
      for (let k = 0; k < Math.min(n, MAX_FLAMES); k++) addFlame(h, k, 0.9 + i * 0.05 + k * 0.12)
    })
  }
  // a fresh warm: a new flame leaves the finger and flies into a free spot beside the charm
  function warmFly(index, clientX, clientY) {
    const h = hangers.find((x) => x.index === index)
    if (!h?.charm || h.kind === 'empty') return
    h.flames ||= []
    const slot = makeRoom(h)
    if (reduce || clientX == null) return addFlame(h, slot)
    const r = canvas.getBoundingClientRect()
    const toWorld = h.pivot.localToWorld(flameSpot(h, slot))
    // start where the finger is, on the plane of the charm
    const v = new THREE.Vector3(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1, 0.5).unproject(camera)
    const dir = v.sub(camera.position).normalize()
    const from = camera.position.clone().add(dir.multiplyScalar((toWorld.z - camera.position.z) / dir.z))
    const f = makeFlame()
    f.position.copy(from); f.scale.setScalar(FLAME_SIZE * 1.8)
    scene.add(f)
    flying.push({ f, h, from, slot, t: 0 })
  }
  function stepFlames(dt, t) {
    for (const fl of flying) {
      fl.t = Math.min(1, fl.t + dt / 0.75)
      const e = 1 - Math.pow(1 - fl.t, 3)
      const target = fl.h.pivot.localToWorld(flameSpot(fl.h, fl.slot))
      fl.f.position.lerpVectors(fl.from, target, e)
      fl.f.position.y += Math.sin(Math.PI * e) * 0.35 // a little arc
      fl.f.scale.setScalar(FLAME_SIZE * (1.8 - 0.8 * e))
      fl.f.rotation.z = Math.sin(Math.PI * e) * 0.3
    }
    flying = flying.filter((fl) => {
      if (fl.t < 1) return true
      scene.remove(fl.f)
      if (fl.h.pivot.parent) {
        const g = addFlame(fl.h, fl.slot)
        g.userData.grow = 1; g.userData.home = flameSpot(fl.h, fl.slot); g.position.copy(g.userData.home); g.scale.setScalar(g.userData.size)
        fl.h.omega += 0.35
        clink(0.35, 1.9)
      }
      return false
    })
    for (const h of hangers) {
      if (!h.flames?.length) continue
      for (const f of h.flames) {
        const u = f.userData
        if (u.delay > 0) { u.delay -= dt; continue }
        if (!u.home) {
          if (h.charm.scale.x < 0.98) continue
          u.home = flameSpot(h, u.slot); f.position.copy(u.home)
        }
        if (u.leaving) {
          // the oldest makes room: lifts, twirls and shrinks away
          u.leaving = Math.min(1, u.leaving + dt / 0.55)
          const e = u.leaving * u.leaving
          f.scale.setScalar(u.size * (1 - e))
          f.position.y = u.home.y + e * 0.18
          f.rotation.y += dt * 9
          continue
        }
        u.grow = Math.min(1, u.grow + dt / 0.45)
        const pop = 1 - Math.pow(1 - u.grow, 3)
        // floats: slow bob and drift, a gentle sway, no flicker
        f.scale.setScalar(u.size * pop)
        f.position.x = u.home.x + Math.sin(t * 0.9 + u.ph * 1.7) * 0.008
        f.position.y = u.home.y + Math.sin(t * 1.4 + u.ph) * 0.02
        f.rotation.y = Math.sin(t * 0.8 + u.ph) * 0.35
        f.rotation.z = u.tilt + Math.sin(t * 1.1 + u.ph * 1.3) * 0.08
      }
      h.flames = h.flames.filter((f) => {
        if (f.userData.leaving >= 1) { h.pivot.remove(f); return false }
        return true
      })
    }
  }

  function spin(h, amount = 14) { if (h) { h.spinV += amount; h.omega += 0.4; clink(0.45, 1.1) } }
  function highlight(index) { focus(index, { spinCharm: true }) }

  const ray = new THREE.Raycaster()
  // a tap picks the charm whose on-screen disc it lands in: each charm gets a round hitbox around
  // its bounds (at least a fingertip wide), so thin shapes like the snowflake are easy to hit
  const _box = new THREE.Box3(), _c = new THREE.Vector3(), _e = new THREE.Vector3()
  function pick(x, y) {
    const r = canvas.getBoundingClientRect()
    const toPx = (v) => [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]
    let best = null, bestD = Infinity
    for (const h of hangers) {
      if (!h.pivot.visible || !h.charm) continue
      _box.setFromObject(h.charm)
      if (_box.isEmpty()) continue
      _box.getCenter(_c)
      const half = Math.max(_box.max.x - _box.min.x, _box.max.y - _box.min.y) / 2
      const [cx, cy] = toPx(_e.copy(_c).project(camera))
      const [ex] = toPx(_e.copy(_c).setX(_c.x + half).project(camera))
      const radius = Math.max(26, Math.abs(ex - cx) * 1.1)
      const d = Math.hypot(x - cx, y - cy)
      if (d <= radius && d / radius < bestD) { best = h; bestD = d / radius }
    }
    return best
  }

  function setMood(name) { mood = new THREE.Color(MOODS[name] || MOODS.start) }

  let tilt = 0, tiltY = 0
  const onTilt = (e) => {
    if (e.gamma == null) return
    tilt = Math.max(-1, Math.min(1, e.gamma / 35))
    tiltY = Math.max(-1, Math.min(1, (e.beta - 45) / 45))
  }
  addEventListener('deviceorientation', onTilt)

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    renderer.setSize(w, h, false)
    composer.setSize(w, h)
    bloom.resolution.set(w / 2, h / 2)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    viewH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    viewW = viewH * camera.aspect
    bgU.uRes.value.set(w * dpr, h * dpr)
    instant = true
    if (layout.mode === 'single') single(layout.kind, layout)
    if (layout.mode === 'chain') chain(layout.kinds, { ...layout, focusIndex: pan.centerIdx >= 0 ? pan.centerIdx : layout.focusIndex })
    instant = false
  }
  const ro = new ResizeObserver(resize); ro.observe(canvas)
  resize()

  const clock = new THREE.Clock()
  let running = true, paused = false, dead = false
  const onVis = () => { const was = running; running = !document.hidden && !paused && !dead; if (running && !was) { clock.getDelta(); loop() } }
  document.addEventListener('visibilitychange', onVis)
  function pause(p) { paused = p; onVis() }
  function destroy() {
    dead = true; running = false
    document.removeEventListener('visibilitychange', onVis)
    removeEventListener('deviceorientation', onTilt)
    ro.disconnect()
    composer.dispose?.(); rt.dispose()
    renderer.dispose(); renderer.forceContextLoss()
  }

  function step(dt, t) {
    bgU.uTime.value = reduce ? 20 : t
    bgU.uClock.value = t
    const k = 1 - Math.exp(-dt * 2)
    bgU.uColor.value.lerp(mood, k)
    bgU.uTilt.value.x += (tilt - bgU.uTilt.value.x) * k
    bgU.uTilt.value.y += (tiltY - bgU.uTilt.value.y) * k

    // light pool follows the charms
    const sp = layout.mode === 'single' ? layout.y / viewH + 0.03 : layout.mode === 'chain' ? (layout.y + 0.2) / viewH : 0.1
    bgU.uSpot.value.y += (sp - bgU.uSpot.value.y) * k

    // U-shape catenary scroll physics (loose glide + elastic rubber-band + soft settle + plush rope bounce + pendulum swing)
    let panAccel = 0
    if (pan.enabled && uCurve) {
      const prevS = pan.s
      const prevV = pan.realV
      if (!pan.dragging) {
        if (pan.target !== null) {
          pan.v += ((pan.target - pan.s) * 44 - pan.v * 10.5) * dt
          pan.s += pan.v * dt
          if (Math.abs(pan.target - pan.s) < 0.002 && Math.abs(pan.v) < 0.008) { pan.s = pan.target; pan.v = 0 }
        } else if (pan.s < pan.min || pan.s > pan.max) {
          const edge = pan.s < pan.min ? pan.min : pan.max
          pan.v += ((edge - pan.s) * 78 - pan.v * 12.5) * dt
          pan.s += pan.v * dt
          if (Math.abs(edge - pan.s) < 0.004 && Math.abs(pan.v) < 0.04) { pan.s = edge; pan.v = 0 }
        } else {
          pan.v *= Math.exp(-dt * 2.15)
          pan.s += pan.v * dt
          if (Math.abs(pan.v) < 0.28) {
            const near = nearestIdx(pan.s)
            if (near >= 0) pan.target = near * pan.slotArc
          }
        }
      }
      const rawV = (pan.s - prevS) / Math.max(dt, 1 / 120)
      const smoothV = prevV + (rawV - prevV) * Math.min(1, dt * 18)
      panAccel = THREE.MathUtils.clamp((smoothV - prevV) / Math.max(dt, 1 / 120), -34, 34)
      pan.realV = smoothV

      // plush catenary tension: belly flexes deeper under motion and sways organically with momentum
      rope.sagV += (-22 * rope.sag - 3.8 * rope.sagV + Math.abs(smoothV) * 0.42) * dt
      rope.sag = THREE.MathUtils.clamp(rope.sag + rope.sagV * dt, -0.28, 0.36)
      rope.swayV += (-19 * rope.sway - 3.4 * rope.swayV - panAccel * 0.14) * dt
      rope.sway = THREE.MathUtils.clamp(rope.sway + rope.swayV * dt, -0.34, 0.34)
      if (Math.abs(rope.sag) + Math.abs(rope.sway) + Math.abs(rope.sagV) + Math.abs(rope.swayV) > 1e-4) {
        rebuildArcTable(uCurve)
      }
      syncScrollableU()

      if (pan.dragging || pan.target === null || pan.onArrive) {
        const near = nearestIdx(pan.s)
        if (near >= 0 && near !== pan.centerIdx) {
          pan.centerIdx = near
          if (Math.abs(smoothV) > 1.2) clink(Math.min(0.45, Math.abs(smoothV) * 0.06), 1.15)
          pan.onFocus?.(near)
        }
      }
      if (pan.onArrive && (Math.abs(pan.s - pan.onArrive.target) < 0.14 || performance.now() >= pan.onArrive.deadline)) {
        const done = pan.onArrive.cb
        pan.onArrive = null
        done()
      }
    }

    const damp = pan.enabled ? 1.35 : 1.8
    for (const h of hangers) {
      // damped pendulum; phone tilt shifts rest angle, U-chain acceleration swings charms by real inertia
      h.omega += (-22 * Math.sin(h.theta - tilt * 0.25) - damp * h.omega + panAccel * Math.cos(h.theta) * 0.42) * dt
      h.theta += h.omega * dt
      h.phiV += (-16 * h.phi - 1.6 * h.phiV) * dt
      h.phi += h.phiV * dt
      const home = Math.round(h.spin / (Math.PI * 2)) * Math.PI * 2
      h.spinV += (-(h.spin - home) * 9 - h.spinV * 2.2) * dt
      h.spin += h.spinV * dt
      h.pivot.rotation.set(h.phi, 0, h.theta)
      // only the part below the swivel turns
      h.spinner.rotation.y = h.spin + (reduce ? 0 : Math.sin(t * 0.5 + h.sway) * 0.3)
      if (h.holder && !reduce) { const bob = Math.sin(t * 1.1) * 0.04; h.holder.position.y = bob; h.pivot.position.y = h.baseY + bob }
      if (h.delay > 0) { h.delay -= dt; continue }
      if (!h.landed || Math.abs(h.pop - 1) > 1e-3 || Math.abs(h.popV) > 1e-3) {
        // springy pop onto the ring, scaled from the bail so it stays hooked
        if (h.pop < 0.05 && !h.landed) h.pop = 0.3
        h.popV += (-(h.pop - 1) * 190 - 15 * h.popV) * dt
        const was = h.pop
        h.pop += h.popV * dt
        h.charm.scale.setScalar(Math.max(h.pop, 0.0001))
        if (!h.landed && was < 1 && h.pop >= 1) {
          h.landed = true
          if (!h.silentLand) clink(Math.min(1, h.popV / 9), 1)
          h.silentLand = false
          h.omega += (Math.random() - 0.5) * 0.6
        }
      }
    }
  }

  function stepFallers(dt) {
    for (const f of fallers) {
      f.vy -= 14 * dt
      f.obj.position.x += f.vx * dt; f.obj.position.y += f.vy * dt
      f.obj.rotation.z += f.rotV * dt
      f.obj.rotation.y += f.rotV * 0.8 * dt
    }
    fallers = fallers.filter((f) => {
      if (f.obj.position.y > -viewH) return true
      rig.remove(f.obj); return false
    })
  }

  function loop() {
    if (!running) return
    const dt = Math.min(clock.getDelta(), 1 / 30)
    step(dt, clock.elapsedTime)
    stepFallers(dt)
    stepRigs(dt)
    stepFlames(dt, clock.elapsedTime)
    composer.render()
    requestAnimationFrame(loop)
  }
  loop()

    return { pause, destroy, single, swap, charmRect, snapshot, fitInto, setWarmMarks, warmFly, chain, none, fillEmpty, nudge, push, isScrollable, scrollDrag, scrollRelease, scrollWheel, focus, scrollToEnd, tapAt, pick, spin, highlight, setMood, renderer, renderNow: () => composer.render() }
}
