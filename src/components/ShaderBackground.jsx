import { useRef, useMemo, useEffect, Suspense } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

const getIsIOS = () => {
  if (typeof navigator === 'undefined') return false
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
}

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = `
  uniform float uTime;
  uniform float uScroll;
  uniform vec3 uAccent;
  uniform vec2 uRes;
  uniform float uIsIOS;
  uniform float uViewportH;
  uniform float uDpr;
  varying vec2 vUv;

  vec4 permute(vec4 x){ return mod(((x*34.0)+1.0)*x, 289.0); }
  vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v){
    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod(i, 289.0);
    vec4 p = permute(permute(permute(
               i.z + vec4(0.0, i1.z, i2.z, 1.0))
             + i.y + vec4(0.0, i1.y, i2.y, 1.0))
             + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 1.0/7.0;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0)*2.0 + 1.0;
    vec4 s1 = floor(b1)*2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }

  void main() {
    vec2 uv = vUv;
    float t = uTime * 0.018;
    float s = uScroll;

    // ── 2 octaves of background haze ──
    float n1 = snoise(vec3(uv * 1.2, t));
    float n2 = snoise(vec3(uv * 2.4 + 7.0, t * 0.8));
    float noise = (n1 * 0.65 + n2 * 0.35) * 0.5 + 0.5;

    // ── Section zones (gaussian blobs along scroll) ──
    float zProjects  = exp(-pow((s - 0.34) * 4.5, 2.0));
    float zKeyboards = exp(-pow((s - 0.64) * 5.0, 2.0));
    float zContact   = exp(-pow((s - 0.88) * 5.0, 2.0));

    // Contrast: 0 = flat, 1 = more tonal separation
    float contrast = 0.0;
    contrast += zProjects  * 0.7;
    contrast += zKeyboards * 0.3;
    contrast += zContact   * 0.2;
    contrast = clamp(contrast, 0.0, 1.0);

    // ── Kinako paper: warm, light, barely moving fibres ──
    vec3 paperLo = vec3(0.905, 0.835, 0.735);
    vec3 paperHi = vec3(0.935, 0.865, 0.770);
    vec3 base = mix(paperLo, paperHi, noise);
    base = mix(base, base * vec3(1.0, 0.985, 0.97), contrast * 0.5);

    // Fine grain so it reads as paper, not a flat fill
    float grain = snoise(vec3(gl_FragCoord.xy * 0.9, 3.1)) * 0.5 + 0.5;
    base += (grain - 0.5) * 0.018;

    // ── iOS Safari chrome blending ──
    if (uIsIOS > 0.5) {
      vec3 chromeColor = vec3(0.925, 0.851, 0.749);
      float cssY = gl_FragCoord.y / uDpr;
      float fromBottom = cssY;
      float fromTop = uViewportH - cssY;
      float bottomFade = smoothstep(0.0, 120.0, fromBottom);
      float topFade = smoothstep(0.0, 80.0, fromTop);
      base = mix(chromeColor, base, bottomFade * topFade);
    }

    gl_FragColor = vec4(base, 1.0);
  }
`

function Scene() {
  const meshRef = useRef()
  const scrollRef = useRef(0)
  const isIOS = useMemo(() => getIsIOS(), [])
  const dprSynced = useRef(false)

  useEffect(() => {
    let maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    const updateMax = () => {
      maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    }
    const onScroll = () => {
      scrollRef.current = Math.min(1, Math.max(0, window.scrollY / maxScroll))
    }
    const ro = new ResizeObserver(updateMax)
    ro.observe(document.documentElement)
    window.addEventListener('resize', updateMax, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', updateMax)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uScroll: { value: 0 },
    uAccent: { value: new THREE.Color('#B7372E') },
    uRes: { value: new THREE.Vector2(1, 1) },
    uIsIOS: { value: isIOS ? 1.0 : 0.0 },
    uViewportH: { value: window.innerHeight },
    uDpr: { value: Math.min(Math.max(window.devicePixelRatio, 1), 1.5) },
  }), [isIOS])

  useEffect(() => {
    if (!isIOS) return
    const update = () => {
      if (!meshRef.current) return
      meshRef.current.material.uniforms.uViewportH.value = window.innerHeight
    }
    window.addEventListener('resize', update, { passive: true })
    window.addEventListener('orientationchange', update, { passive: true })
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', update, { passive: true })
    }
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('orientationchange', update)
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', update)
      }
    }
  }, [isIOS])

  useFrame((state) => {
    if (!meshRef.current) return
    const u = meshRef.current.material.uniforms
    u.uTime.value = state.clock.elapsedTime
    u.uScroll.value = scrollRef.current
    u.uRes.value.set(state.size.width * state.gl.getPixelRatio(), state.size.height * state.gl.getPixelRatio())
    if (!dprSynced.current) {
      u.uDpr.value = state.gl.getPixelRatio()
      dprSynced.current = true
    }
    state.camera.position.z = 5.0
    state.camera.lookAt(0, 0, 0)
  })

  return (
    <mesh ref={meshRef}>
      <planeGeometry args={[20, 20]} />
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
      />
    </mesh>
  )
}

/* Haze moves slowly — 24fps is indistinguishable and cuts GPU time */
function Throttle({ fps = 24 }) {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    let id = null
    let last = 0
    const interval = 1000 / fps - 2
    const loop = (now) => {
      id = requestAnimationFrame(loop)
      if (now - last < interval) return
      last = now
      invalidate()
    }
    const onVis = () => {
      if (document.hidden) {
        if (id) { cancelAnimationFrame(id); id = null }
      } else if (!id) {
        last = 0
        id = requestAnimationFrame(loop)
      }
    }
    if (!document.hidden) id = requestAnimationFrame(loop)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      if (id) cancelAnimationFrame(id)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [invalidate, fps])
  return null
}

export default function ShaderBackground() {

  return (
    <div className="fixed inset-0 z-0 pointer-events-none">
      <Canvas
        camera={{ position: [0, 0, 5], fov: 45 }}
        gl={{ alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }}
        dpr={0.75}
        frameloop="demand"
      >
        <Suspense fallback={null}>
          <Scene />
          <Throttle />
        </Suspense>
      </Canvas>
    </div>
  )
}
