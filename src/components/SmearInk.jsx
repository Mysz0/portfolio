import { useEffect, useRef } from 'react'
import { isRevealing } from './intro'

/* ── SmearInk ───────────────────────────────────────────────
   Moving the mouse opens a portal that follows and drifts
   with the motion, and the big text it passes over smears
   along the stroke with split red/cyan edges, then settles.

   How: a quarter-res WebGL2 field holds the mouse's velocity
   (rg) and ink density (b); each frame it is carried along its
   own velocity, blurred a little and faded. Text marked
   [data-smear] is redrawn into a 2D canvas at its exact on-screen
   place (every WindText letter with its own transform), and the
   final shader samples that canvas pulled back along the field's
   velocity. Only while the ink is alive: the real text is hidden
   (text-fill transparent, still selectable and read aloud) and
   shown again once the ink has faded. No WebGL2, a touch screen
   or reduced motion: nothing happens and the page is untouched. */

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`

const FIELD = `#version 300 es
precision highp float;
uniform sampler2D uPrev;
uniform vec2 uTexel;
uniform vec2 uRes;
uniform vec2 uA;
uniform vec2 uB;
uniform vec2 uVel;
uniform float uAmt;
uniform float uRadius;
in vec2 vUv;
out vec4 o;
void main() {
  // Velocity spreads and fades where it is (carrying it along itself
  // would bunch it into a hard wall); it only carries the ink
  vec4 here = texture(uPrev, vUv);
  vec2 vn = texture(uPrev, vUv + vec2(uTexel.x, 0.0)).rg + texture(uPrev, vUv - vec2(uTexel.x, 0.0)).rg
          + texture(uPrev, vUv + vec2(0.0, uTexel.y)).rg + texture(uPrev, vUv - vec2(0.0, uTexel.y)).rg;
  vec2 v = mix(here.rg, vn * 0.25, 0.4) * 0.93;
  vec2 back = vUv - v / uRes * 0.22;
  float n = texture(uPrev, back + vec2(uTexel.x, 0.0)).b + texture(uPrev, back - vec2(uTexel.x, 0.0)).b
          + texture(uPrev, back + vec2(0.0, uTexel.y)).b + texture(uPrev, back - vec2(0.0, uTexel.y)).b;
  float d = mix(texture(uPrev, back).b, n * 0.25, 0.1) * 0.95;
  // Splat along the mouse's path this frame, not just its end point
  vec2 p = vUv * uRes;
  vec2 ab = uB - uA;
  float t = clamp(dot(p - uA, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
  float dist = length(p - (uA + ab * t));
  float g = exp(-dist * dist / (uRadius * uRadius));
  float gv = exp(-dist * dist / (uRadius * uRadius * 1.8));
  v += uVel * gv * 0.22;
  d += g * uAmt;
  // Cap the speed, or strokes pile up and tear the ink apart
  float sp = length(v);
  if (sp > 22.0) v *= 22.0 / sp;
  o = vec4(v, min(d, 1.6), 1.0);
}`

const COMPOSITE = `#version 300 es
precision highp float;
uniform sampler2D uField;
uniform sampler2D uText;
uniform sampler2D uElems;
uniform vec2 uRes;
uniform float uTime;
in vec2 vUv;
out vec4 o;

float hash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}

void main() {
  vec4 f = texture(uField, vUv);
  vec2 vel = f.rg / uRes;          // uv per frame
  float dens = f.b;

  // ── Smeared text: averaged along the motion, channels pulled apart ──
  vec2 dir = vel * 2.8;
  vec2 split = vel * 0.55;
  float jit = hash(gl_FragCoord.xy + fract(uTime) * 61.0) / 15.0;
  vec4 acc = vec4(0.0);
  float wsum = 0.0;
  for (int i = 0; i < 16; i++) {
    float t = float(i) / 15.0 + jit;
    float w = 1.0 - min(t, 1.0) * 0.8;
    vec2 uv = vUv - dir * t;
    vec4 r = texture(uText, uv + split);
    vec4 g = texture(uText, uv);
    vec4 b = texture(uText, uv - split);
    acc += vec4(r.r, g.g, b.b, max(max(r.a, g.a), b.a)) * w;
    wsum += w;
  }
  vec4 text = acc / wsum;

  // ── Portal: a crisp hole in the page, lit at the rim, and through it
  //    floating ink (suminagashi) slowly turning on a dark ground ──
  vec2 px = vUv * uRes;
  float edge = vnoise(px / 70.0 + uTime * 0.5) * 0.7 + vnoise(px / 26.0 - uTime * 0.8) * 0.3;
  float sd = dens + (edge - 0.5) * 0.14 - 0.18;     // > 0 inside
  float aa = fwidth(sd) * 1.2 + 1e-4;
  float inside = smoothstep(-aa, aa, sd);

  // Through the portal: the same page, made of floating ink (suminagashi).
  // Rings warped by slow currents, anchored to the screen so the portal
  // reads as a window onto a second version of the page behind this one.
  vec2 q = px / uRes.y;
  vec2 w = vec2(vnoise(q * 3.0 + uTime * 0.12), vnoise(q * 3.0 + 7.3 - uTime * 0.1));
  vec2 w2 = vec2(vnoise(q * 7.0 + w * 2.0 + 1.7), vnoise(q * 7.0 + w * 2.0 + 9.1));
  float r = length(q - vec2(0.9, 0.5) + (w - 0.5) * 0.9 + (w2 - 0.5) * 0.3);

  vec3 sumi = vec3(0.075, 0.055, 0.05);
  vec3 kaki = vec3(0.88, 0.44, 0.23);
  vec3 moss = vec3(0.45, 0.60, 0.34);
  vec3 paper = vec3(0.96, 0.91, 0.82);

  // Ground: dark water with faint rings
  float gl = smoothstep(0.9, 0.99, sin(r * 120.0 - uTime * 1.2));
  vec3 world = sumi + paper * gl * 0.10;

  // Every element (text, tanuki, covers, images) as a print in floating
  // ink: its own light and dark bend the rings, so its detail shows through
  vec4 el = texture(uElems, vUv);
  float shape = max(el.a, text.a);
  vec3 ec = el.a > 0.001 ? el.rgb / el.a : vec3(0.0);
  float lum = dot(ec, vec3(0.3, 0.55, 0.15));
  float ph = r * 90.0 + lum * 10.0 - uTime * 1.5;
  vec3 fill = mix(kaki, paper, smoothstep(0.35, 0.95, sin(ph)));
  fill = mix(fill, moss, smoothstep(0.55, 0.95, sin(r * 23.0 + lum * 4.0 + 2.0)) * 0.6);
  fill = mix(fill, sumi, smoothstep(0.75, 1.0, sin(ph * 0.5 + 1.0)) * 0.5);
  // the text stays crisp and pale so it still reads
  fill = mix(fill, paper, text.a);
  world = mix(world, fill, shape);
  // a fine pale outline round every shape
  float sedge = clamp(fwidth(shape) * 2.2, 0.0, 1.0);
  world = mix(world, paper, sedge * 0.7);
  // darker deeper in, so the hole has depth
  world *= 0.8 + 0.2 * smoothstep(0.5, 0.0, sd);

  // Light caught along the rim: a hairline, then a short glow outside,
  // only where the portal actually is (no haze over the rest)
  float near = smoothstep(0.04, 0.1, dens);
  float rim = exp(-abs(sd) / (aa * 2.5 + 0.01)) * near;
  float glow = smoothstep(-0.07, 0.0, sd) * (1.0 - inside) * near;
  vec3 light = vec3(1.0, 0.96, 0.88);

  vec4 col = vec4(light * glow * 0.3, glow * 0.3);
  col = vec4(world * inside, inside) + col * (1.0 - inside);
  col.rgb += light * rim * 0.8 * (1.0 - inside * 0.6);
  col.a = max(col.a, rim * 0.8);

  // Outside the portal the text is the page's own, smeared by the stroke
  vec4 tOut = text * (1.0 - inside);
  col = tOut + col * (1.0 - tOut.a);
  o = col;
}`

function compile(gl, type, src) {
  const s = gl.createShader(type)
  gl.shaderSource(s, src)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
  return s
}

function program(gl, frag) {
  const p = gl.createProgram()
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, VERT))
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, frag))
  gl.bindAttribLocation(p, 0, 'aPos')
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))
  const u = {}
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS)
  for (let i = 0; i < n; i++) {
    const name = gl.getActiveUniform(p, i).name
    u[name] = gl.getUniformLocation(p, name)
  }
  return { p, u }
}

function target(gl, w, h) {
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  const fb = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)
  return { tex, fb }
}

/* ── Text layer: every [data-smear] element drawn where it sits ── */

const fontCache = new Map()
function metrics(ctx, font) {
  let m = fontCache.get(font)
  if (!m) {
    ctx.font = font
    const t = ctx.measureText('Hg')
    m = { asc: t.fontBoundingBoxAscent, desc: t.fontBoundingBoxDescent }
    fontCache.set(font, m)
  }
  return m
}

const fontOf = (cs) => `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`

function opacityChain(el) {
  let o = 1
  for (let e = el; e && e !== document.body; e = e.parentElement) {
    const v = parseFloat(getComputedStyle(e).opacity)
    if (!Number.isNaN(v)) o *= v
    if (o < 0.01) return 0
  }
  return o
}

const TF = /translate3d\(([-\d.]+)px,\s*([-\d.]+)px[^)]*\)\s*rotate\(([-\d.]+)deg\)\s*scale\(([-\d.]+)\)/

function drawWindLetters(ctx, el, alpha, H) {
  const cs = getComputedStyle(el)
  const font = fontOf(cs)
  const { asc, desc } = metrics(ctx, font)
  ctx.font = font
  ctx.fillStyle = cs.color
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'center'
  for (const span of el.querySelectorAll('[data-wind]')) {
    const ch = span.textContent
    if (!ch.trim()) continue
    const r = span.getBoundingClientRect()
    if (r.bottom < 0 || r.top > H) continue
    const m = TF.exec(span.style.transform || '')
    const rot = m ? parseFloat(m[3]) : 0
    const sc = m ? parseFloat(m[4]) : 1
    const op = parseFloat(span.style.opacity || '1')
    const lh = span.offsetHeight
    // The box's centre survives rotation and scaling, so draw round it
    ctx.save()
    ctx.globalAlpha = alpha * (Number.isNaN(op) ? 1 : op)
    ctx.translate(r.left + r.width / 2, r.top + r.height / 2)
    if (rot) ctx.rotate((rot * Math.PI) / 180)
    if (sc !== 1) ctx.scale(sc, sc)
    ctx.fillText(ch, 0, -lh / 2 + (lh - asc - desc) / 2 + asc)
    ctx.restore()
  }
  ctx.textAlign = 'left'
}

const range = typeof document !== 'undefined' ? document.createRange() : null

function drawPlainText(ctx, el, alpha, H) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent
    if (!text.trim()) continue
    const cs = getComputedStyle(node.parentElement)
    const font = fontOf(cs)
    const { asc, desc } = metrics(ctx, font)
    ctx.font = font
    ctx.fillStyle = cs.color
    ctx.globalAlpha = alpha
    for (let i = 0; i < text.length; i++) {
      const c = text[i]
      if (c === ' ' || c === '\n') continue
      range.setStart(node, i)
      range.setEnd(node, i + 1)
      const r = range.getBoundingClientRect()
      if (!r.width || r.bottom < 0 || r.top > H) continue
      ctx.fillText(c, r.left, r.top + (r.height - asc - desc) / 2 + asc)
    }
  }
}

function drawTextLayer(ctx, W, H) {
  ctx.clearRect(0, 0, W, H)
  for (const el of document.querySelectorAll('[data-smear]')) {
    const r = el.getBoundingClientRect()
    if (r.bottom < -50 || r.top > H + 50 || !r.width) continue
    const alpha = opacityChain(el)
    if (!alpha) continue
    if (el.querySelector('[data-wind]')) drawWindLetters(ctx, el, alpha, H)
    else drawPlainText(ctx, el, alpha, H)
  }
  ctx.globalAlpha = 1
}

/* ── Element layer: everything that isn't body text, for the portal ── */

const svgCache = new WeakMap()
function svgImage(el, w, h, now) {
  let c = svgCache.get(el)
  if (!c || now - c.t > 400) {
    const clone = el.cloneNode(true)
    // CSS classes and variables don't reach an SVG drawn as an image,
    // so copy the resolved paint onto every node of the copy
    const src = [el, ...el.querySelectorAll('*')]
    const dst = [clone, ...clone.querySelectorAll('*')]
    for (let i = 0; i < src.length; i++) {
      // paths in <defs> take their paint from the <use> that shows them
      if (src[i].closest('defs')) continue
      const cs = getComputedStyle(src[i])
      const d = dst[i]
      d.setAttribute('fill', cs.fill)
      d.setAttribute('stroke', cs.stroke)
      d.setAttribute('stroke-width', cs.strokeWidth)
      d.setAttribute('opacity', cs.opacity)
      if (cs.fontFamily) d.setAttribute('font-family', cs.fontFamily)
      if (cs.fontSize) d.setAttribute('font-size', cs.fontSize)
      if (cs.fontWeight) d.setAttribute('font-weight', cs.fontWeight)
    }
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    clone.setAttribute('width', w)
    clone.setAttribute('height', h)
    clone.setAttribute('color', getComputedStyle(el).color)
    const img = new Image()
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone))
    c = { img: c?.img?.complete ? c.img : img, next: img, t: now }
    svgCache.set(el, c)
  } else if (c.next !== c.img && c.next.complete) {
    c.img = c.next
  }
  return c.img
}

function roundRect(ctx, r, rad) {
  ctx.beginPath()
  ctx.roundRect(r.left, r.top, r.width, r.height, rad)
  ctx.fill()
}

function drawElementLayer(ctx, W, H, skip, now) {
  ctx.clearRect(0, 0, W, H)
  const els = document.querySelectorAll('.deck-card, .btn-primary, .btn-secondary, img, svg, canvas, [role="tab"]')
  for (const el of els) {
    if (skip.has(el)) continue
    const r = el.getBoundingClientRect()
    if (r.width < 6 || r.height < 6 || r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) continue
    if (r.width * r.height > W * H * 0.6) continue   // page backgrounds
    if (el.closest('[data-smear], [aria-hidden="true"].pointer-events-none.fixed')) continue
    const alpha = opacityChain(el)
    if (alpha < 0.05) continue
    ctx.globalAlpha = alpha
    try {
      if (el.matches('.deck-card, .btn-primary, .btn-secondary, [role="tab"]')) {
        const cs = getComputedStyle(el)
        const bg = cs.backgroundColor
        if (bg && !bg.endsWith(', 0)') && bg !== 'transparent') {
          ctx.fillStyle = bg
          roundRect(ctx, r, parseFloat(cs.borderTopLeftRadius) || 0)
        } else if (parseFloat(cs.borderTopWidth) > 0) {
          ctx.strokeStyle = cs.borderTopColor
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.roundRect(r.left, r.top, r.width, r.height, parseFloat(cs.borderTopLeftRadius) || 0)
          ctx.stroke()
        }
        if (!el.matches('.deck-card')) drawPlainText(ctx, el, alpha, H)
      } else if (el.tagName === 'IMG') {
        if (el.complete && el.naturalWidth) ctx.drawImage(el, r.left, r.top, r.width, r.height)
      } else if (el.tagName === 'CANVAS') {
        ctx.drawImage(el, r.left, r.top, r.width, r.height)
      } else if (el.tagName.toLowerCase() === 'svg' && !el.closest('svg:not(:scope)')) {
        const img = svgImage(el, r.width, r.height, now)
        if (img.complete && img.naturalWidth) ctx.drawImage(img, r.left, r.top, r.width, r.height)
      }
    } catch { /* tainted or not ready: skip this one */ }
  }
  ctx.globalAlpha = 1
}

export default function SmearInk() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    if (reduce || !finePointer) return

    const canvas = canvasRef.current
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false })
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) return

    let progField, progComp
    try {
      progField = program(gl, FIELD)
      progComp = program(gl, COMPOSITE)
    } catch (e) {
      console.warn('SmearInk off:', e)
      return
    }

    const quad = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, quad)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

    const layerTex = () => {
      const t = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      return t
    }
    const textCanvas = document.createElement('canvas')
    const tctx = textCanvas.getContext('2d')
    const textTex = layerTex()
    const elemCanvas = document.createElement('canvas')
    const ectx = elemCanvas.getContext('2d')
    const elemTex = layerTex()
    const skip = new Set([canvas])

    let W = 0, H = 0, dpr = 1, fw = 0, fh = 0
    let fA = null, fB = null
    const resize = () => {
      W = window.innerWidth
      H = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      textCanvas.width = canvas.width
      textCanvas.height = canvas.height
      tctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      elemCanvas.width = canvas.width
      elemCanvas.height = canvas.height
      ectx.setTransform(dpr, 0, 0, dpr, 0, 0)
      fw = Math.ceil(W / 2)
      fh = Math.ceil(H / 2)
      for (const t of [fA, fB]) if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb) }
      fA = target(gl, fw, fh)
      fB = target(gl, fw, fh)
    }
    resize()
    window.addEventListener('resize', resize)

    // Mouse in GL pixels (y up); the path since the last frame
    const mouse = { x: 0, y: 0, px: 0, py: 0, moved: false, last: -1e9 }
    const onMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return
      mouse.x = e.clientX
      mouse.y = H - e.clientY
      if (!mouse.moved) { mouse.px = mouse.x; mouse.py = mouse.y }
      mouse.moved = true
      mouse.last = performance.now()
      if (!running && isRevealing()) start()
    }
    window.addEventListener('pointermove', onMove, { passive: true })


    const root = document.documentElement
    let running = false
    let raf = 0
    let quiet = 0

    const start = () => {
      running = true
      quiet = 0
      root.classList.add('smear-live')
      raf = requestAnimationFrame(frame)
    }

    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
      root.classList.remove('smear-live')
      for (const t of [fA, fB]) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb)
        gl.clear(gl.COLOR_BUFFER_BIT)
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT)
      mouse.moved = false
    }

    const t0 = performance.now()
    const frame = (now) => {
      if (!running) return
      // ── Field step ──
      const dx = mouse.x - mouse.px
      const dy = mouse.y - mouse.py
      const speed = Math.hypot(dx, dy)
      gl.useProgram(progField.p)
      gl.bindFramebuffer(gl.FRAMEBUFFER, fB.fb)
      gl.viewport(0, 0, fw, fh)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, fA.tex)
      gl.uniform1i(progField.u.uPrev, 0)
      gl.uniform2f(progField.u.uTexel, 1 / fw, 1 / fh)
      gl.uniform2f(progField.u.uRes, W, H)
      gl.uniform2f(progField.u.uA, mouse.px, mouse.py)
      gl.uniform2f(progField.u.uB, mouse.x, mouse.y)
      gl.uniform2f(progField.u.uVel, Math.max(-60, Math.min(60, dx)), Math.max(-60, Math.min(60, dy)))
      gl.uniform1f(progField.u.uAmt, speed > 0.3 ? 0.04 + Math.min(speed / 25, 1) * 0.34 : 0)
      gl.uniform1f(progField.u.uRadius, 14 + Math.min(speed, 60) * 0.95)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      ;[fA, fB] = [fB, fA]
      mouse.px = mouse.x
      mouse.py = mouse.y

      // ── Text layer ──
      drawTextLayer(tctx, W, H)
      gl.bindTexture(gl.TEXTURE_2D, textTex)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textCanvas)
      drawElementLayer(ectx, W, H, skip, now)
      gl.bindTexture(gl.TEXTURE_2D, elemTex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, elemCanvas)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)

      // ── Composite ──
      gl.useProgram(progComp.p)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, fA.tex)
      gl.uniform1i(progComp.u.uField, 0)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, textTex)
      gl.uniform1i(progComp.u.uText, 1)
      gl.activeTexture(gl.TEXTURE2)
      gl.bindTexture(gl.TEXTURE_2D, elemTex)
      gl.uniform1i(progComp.u.uElems, 2)
      gl.activeTexture(gl.TEXTURE0)
      gl.uniform2f(progComp.u.uRes, W, H)
      gl.uniform1f(progComp.u.uTime, (now - t0) / 1000)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

      // Hand the page back once the ink has had ~2.5 s to fade out
      quiet = speed > 0.5 ? 0 : quiet + 1
      if (quiet > 70) { stop(); return }
      raf = requestAnimationFrame(frame)
    }

    const onVis = () => { if (document.hidden && running) stop() }
    document.addEventListener('visibilitychange', onVis)

    return () => {
      stop()
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', onVis)
      // Free what we made, but keep the context: React's dev double-mount
      // reuses this canvas, and a lost context breaks it for good
      for (const t of [fA, fB]) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb) }
      gl.deleteTexture(textTex)
      gl.deleteTexture(elemTex)
      gl.deleteBuffer(quad)
      gl.deleteProgram(progField.p)
      gl.deleteProgram(progComp.p)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none z-[45]"
      aria-hidden="true"
    />
  )
}
