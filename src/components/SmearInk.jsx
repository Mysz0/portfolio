import { useEffect, useRef } from 'react'
import { isRevealing } from './intro'

/* ── SmearInk ───────────────────────────────────────────────
   Moving the mouse opens a portal that follows the stroke. Through it
   is the same page made of floating ink (suminagashi): text, tanuki,
   covers and icons redrawn in sumi, persimmon and moss. Around it, the
   text the stroke passes over smears with split red/cyan edges.

   How: a half-res WebGL2 field holds the mouse's velocity (rg) and
   portal density (b). All other work stays inside a box round the
   cursor's last ~1.2 s of path: the text and element layers are drawn
   and uploaded only for that box, and the final pass is scissored to
   it. The page's own text stays visible; the shader paints paper only
   over letters it is drawing smeared. No WebGL2, a touch screen or
   reduced motion: nothing happens and the page is untouched. */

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
uniform vec4 uTL;   // text layer: left, top (css px), dpr / width, dpr / height
uniform vec4 uEL;   // element layer, same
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

// The layers only cover a box round the cursor's recent path
vec4 layer(sampler2D s, vec4 L, vec2 uv) {
  vec2 p = vec2(uv.x * uRes.x, (1.0 - uv.y) * uRes.y) - L.xy;
  vec2 t = vec2(p.x * L.z, 1.0 - p.y * L.w);
  if (t.x < 0.0 || t.y < 0.0 || t.x > 1.0 || t.y > 1.0) return vec4(0.0);
  return texture(s, t);
}

void main() {
  vec4 f = texture(uField, vUv);
  vec2 mv = f.rg;
  vec2 vel = mv / uRes;            // uv per frame
  float dens = f.b;

  // ── Smeared text: averaged along the motion, channels pulled apart ──
  vec2 dir = vel * 2.8;
  vec2 split = vel * 0.55;
  vec4 text;
  // Most of the screen isn't moving: one plain read there, no smear loop
  if (length(mv) < 0.15) {
    text = layer(uText, uTL, vUv);
  } else {
    float jit = hash(gl_FragCoord.xy + fract(uTime) * 61.0) / 15.0;
    vec4 acc = vec4(0.0);
    float wsum = 0.0;
    for (int i = 0; i < 16; i++) {
      float t = float(i) / 15.0 + jit;
      float w = 1.0 - min(t, 1.0) * 0.8;
      vec2 uv = vUv - dir * t;
      vec4 r = layer(uText, uTL, uv + split);
      vec4 g = layer(uText, uTL, uv);
      vec4 b = layer(uText, uTL, uv - split);
      acc += vec4(r.r, g.g, b.b, max(max(r.a, g.a), b.a)) * w;
      wsum += w;
    }
    text = acc / wsum;
  }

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
  vec4 el = layer(uElems, uEL, vUv);
  float orig = layer(uText, uTL, vUv).a;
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

  // Outside the portal the page's own text shows. Where the stroke moves,
  // paint paper over its letters and draw them smeared on top instead.
  float moving = smoothstep(0.05, 0.9, length(mv)) * (1.0 - inside);
  vec4 cover = vec4(vec3(0.925, 0.851, 0.749), 1.0) * min(orig * 3.0, 1.0);
  cover = text + cover * (1.0 - text.a);
  cover *= moving;
  col = cover + col * (1.0 - cover.a);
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

const opCache = new WeakMap()
function opacityChain(el) {
  const now = performance.now()
  const c = opCache.get(el)
  if (c && now - c.t < 250) return c.o
  const o = opacityRaw(el)
  opCache.set(el, { o, t: now })
  return o
}
function opacityRaw(el) {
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

/* Where each glyph sits, relative to its element. Measuring letters is the
   slow part, so it's done once and redone only when the element changes
   size or text, or after a while (colour changes on hover etc.). */
const glyphCache = new WeakMap()
function glyphsOf(ctx, el, box) {
  const now = performance.now()
  const text = el.textContent
  const c = glyphCache.get(el)
  if (c && c.w === box.width && c.h === box.height && c.text === text && now - c.t < 1500) return c.runs
  const runs = []
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const t = node.textContent
    if (!t.trim()) continue
    const cs = getComputedStyle(node.parentElement)
    const font = fontOf(cs)
    const { asc, desc } = metrics(ctx, font)
    const run = { font, color: cs.color, g: [] }
    for (let i = 0; i < t.length; i++) {
      const ch = t[i]
      if (ch === ' ' || ch === '\n') continue
      range.setStart(node, i)
      range.setEnd(node, i + 1)
      const r = range.getBoundingClientRect()
      if (!r.width) continue
      run.g.push(ch, r.left - box.left, r.top - box.top + (r.height - asc - desc) / 2 + asc)
    }
    runs.push(run)
  }
  glyphCache.set(el, { w: box.width, h: box.height, text, t: now, runs })
  return runs
}

function drawPlainText(ctx, el, alpha, H, box = el.getBoundingClientRect()) {
  ctx.globalAlpha = alpha
  for (const run of glyphsOf(ctx, el, box)) {
    ctx.font = run.font
    ctx.fillStyle = run.color
    const g = run.g
    for (let i = 0; i < g.length; i += 3) {
      const y = box.top + g[i + 2]
      if (y < -40 || y > H + 40) continue
      ctx.fillText(g[i], box.left + g[i + 1], y)
    }
  }
}

function drawTextLayer(ctx, W, H, area) {
  for (const el of document.querySelectorAll('[data-smear]')) {
    const r = el.getBoundingClientRect()
    if (!r.width || r.bottom < area.top || r.top > area.bottom || r.right < area.left || r.left > area.right) continue
    const alpha = opacityChain(el)
    if (!alpha) continue
    if (el.querySelector('[data-wind]')) drawWindLetters(ctx, el, alpha, H)
    else drawPlainText(ctx, el, alpha, H, r)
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

function drawElementLayer(ctx, W, H, skip, now, area) {
  const els = document.querySelectorAll('.deck-card, .btn-primary, .btn-secondary, img, svg, canvas, [role="tab"]')
  for (const el of els) {
    if (skip.has(el)) continue
    const r = el.getBoundingClientRect()
    if (r.width < 6 || r.height < 6 || r.bottom < area.top || r.top > area.bottom || r.right < area.left || r.left > area.right) continue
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
        if (!el.matches('.deck-card')) drawPlainText(ctx, el, alpha, H, r)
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
    // Size a layer to the box (growing in steps, never every frame), clear
    // it, and set it up so drawing code can keep using page coordinates
    const fitLayer = (cv, ctx, a) => {
      const w = Math.ceil((a.right - a.left) * dpr)
      const h = Math.ceil((a.bottom - a.top) * dpr)
      if (cv.width < w || cv.height < h) {
        cv.width = Math.max(cv.width, Math.ceil(w / 256) * 256)
        cv.height = Math.max(cv.height, Math.ceil(h / 256) * 256)
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, Math.min(cv.width, w + 2), Math.min(cv.height, h + 2))
      ctx.setTransform(dpr, 0, 0, dpr, -a.left * dpr, -a.top * dpr)
      return [a.left, a.top, dpr / cv.width, dpr / cv.height]
    }
    let textL = [0, 0, 0, 0]
    let elemL = [0, 0, 0, 0]
    // The layers are only redrawn when the box they cover moves (it snaps to
    // a coarse grid, so that's rare) or the page scrolls, plus a slow refresh
    // for things that move on their own (the title's letters, the tanuki)
    let textKey = ''
    let elemKey = ''
    let sinceText = 0
    let sinceElem = 0
    // Scroll position each layer was drawn at: while the page scrolls the
    // layers are slid along with it instead of being redrawn every frame
    let textS = 0
    let elemS = 0
    let lastSY = window.scrollY
    let still = 0

    let W = 0, H = 0, dpr = 1, fw = 0, fh = 0
    let fA = null, fB = null
    const resize = () => {
      W = window.innerWidth
      H = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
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
      if (ghost.on) {
        // a real hand takes over from the ghost without a jump
        ghost.on = false
        ghost.end = mouse.last
        mouse.px = mouse.x
        mouse.py = mouse.y
      }
      if (!running && isRevealing()) start()
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    /* Idle: after a few still seconds a small portal drifts across the
       title (or whatever text is in view) on its own, then fades. */
    const ghost = { on: false, t0: 0, end: -1e9, x0: 0, x1: 0, y: 0, amp: 0, dur: 0 }
    const beginGhost = (now) => {
      const els = [...document.querySelectorAll('h1[data-smear], h2[data-smear], h3[data-smear], [data-smear]')]
      const el = els.find((e) => { const r = e.getBoundingClientRect(); return r.width > 120 && r.top > 40 && r.bottom < H - 40 })
      if (!el) return
      const r = el.getBoundingClientRect()
      const ltr = Math.random() < 0.5
      ghost.x0 = ltr ? r.left - 60 : r.right + 60
      ghost.x1 = ltr ? r.right + 60 : r.left - 60
      ghost.y = r.top + r.height * (0.35 + Math.random() * 0.3)
      ghost.amp = Math.min(r.height * 0.35, 40)
      ghost.dur = 1600 + Math.random() * 700
      ghost.t0 = now
      ghost.on = true
      mouse.x = mouse.px = ghost.x0
      mouse.y = mouse.py = H - ghost.y
      mouse.moved = true
      if (!running) start()
    }
    const idleTimer = setInterval(() => {
      const now = performance.now()
      if (document.hidden || ghost.on || !isRevealing()) return
      if (now - mouse.last > 5000 && now - ghost.end > 7000) beginGhost(now)
    }, 700)


    let running = false
    let raf = 0
    let quiet = 0
    const trail = []
    let frameNo = 0

    const start = () => {
      running = true
      quiet = 0
      raf = requestAnimationFrame(frame)
    }

    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
      for (const t of [fA, fB]) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb)
        gl.clear(gl.COLOR_BUFFER_BIT)
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT)
      mouse.moved = false
      trail.length = 0
      textKey = ''
      elemKey = ''
    }

    const t0 = performance.now()
    const frame = (now) => {
      if (!running) return
      if (ghost.on) {
        const t = (now - ghost.t0) / ghost.dur
        if (t >= 1) { ghost.on = false; ghost.end = now }
        else {
          const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
          mouse.x = ghost.x0 + (ghost.x1 - ghost.x0) * e
          mouse.y = H - (ghost.y + Math.sin(t * Math.PI * 2) * ghost.amp)
        }
      }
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

      // Everything happens where the cursor went in the last ~1.2 s:
      // a box round that path, and nothing outside it
      trail.push({ x: mouse.x, y: H - mouse.y, t: now, r: 70 + Math.min(speed, 60) * 2.6 })
      while (trail.length && now - trail[0].t > 1200) trail.shift()
      const area = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity }
      for (const p of trail) {
        area.left = Math.min(area.left, p.x - p.r); area.right = Math.max(area.right, p.x + p.r)
        area.top = Math.min(area.top, p.y - p.r); area.bottom = Math.max(area.bottom, p.y + p.r)
      }
      area.left = Math.max(0, Math.floor(area.left)); area.top = Math.max(0, Math.floor(area.top))
      area.right = Math.min(W, Math.ceil(area.right)); area.bottom = Math.min(H, Math.ceil(area.bottom))
      const live = area.right > area.left && area.bottom > area.top
      const G = 160
      const box = {
        left: Math.max(0, Math.floor(area.left / G) * G),
        top: Math.max(0, Math.floor(area.top / G) * G),
        right: Math.min(W, Math.ceil(area.right / G) * G),
        bottom: Math.min(H, Math.ceil(area.bottom / G) * G),
      }
      const sy = window.scrollY
      still = Math.abs(sy - lastSY) > 0.5 ? 0 : still + 1
      lastSY = sy
      const scrolling = still < 4
      const key = `${box.left},${box.top},${box.right},${box.bottom}`
      // a layer drawn at another scroll position is stale once the page rests
      const settledT = !scrolling && Math.abs(sy - textS) > 0.5
      const settledE = !scrolling && Math.abs(sy - elemS) > 0.5

      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
      if (live) {
        sinceText++
        sinceElem++
        if (textKey === '' || (!scrolling && (key !== textKey || sinceText >= 8 || settledT))) {
          textKey = key
          sinceText = 0
          textS = sy
          textL = fitLayer(textCanvas, tctx, box)
          drawTextLayer(tctx, W, H, box)
          gl.bindTexture(gl.TEXTURE_2D, textTex)
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textCanvas)
        }
        // The ink-world copies of the tanuki, covers and icons
        if (elemKey === '' || (!scrolling && (key !== elemKey || sinceElem >= 4 || settledE))) {
          elemKey = key
          sinceElem = 0
          elemS = sy
          elemL = fitLayer(elemCanvas, ectx, box)
          drawElementLayer(ectx, W, H, skip, now, box)
          gl.bindTexture(gl.TEXTURE_2D, elemTex)
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, elemCanvas)
        }
      }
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
      gl.uniform4f(progComp.u.uTL, textL[0], textL[1] - (sy - textS), textL[2], textL[3])
      gl.uniform4f(progComp.u.uEL, elemL[0], elemL[1] - (sy - elemS), elemL[2], elemL[3])
      gl.uniform1f(progComp.u.uTime, (now - t0) / 1000)
      gl.clear(gl.COLOR_BUFFER_BIT)
      if (live) {
        // Only the box gets shaded
        gl.enable(gl.SCISSOR_TEST)
        gl.scissor(Math.floor(area.left * dpr), Math.floor((H - area.bottom) * dpr),
          Math.ceil((area.right - area.left) * dpr), Math.ceil((area.bottom - area.top) * dpr))
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
        gl.disable(gl.SCISSOR_TEST)
      }

      // Hand the page back once the ink has had ~2.5 s to fade out
      quiet = speed > 0.5 || ghost.on ? 0 : quiet + 1
      if (quiet > 70) { stop(); return }
      raf = requestAnimationFrame(frame)
    }

    const onVis = () => { if (document.hidden && running) stop() }
    document.addEventListener('visibilitychange', onVis)

    return () => {
      stop()
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      clearInterval(idleTimer)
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
