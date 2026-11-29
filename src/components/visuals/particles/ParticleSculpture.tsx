import { Camera, Geometry, Mesh, Program, Renderer, Transform } from 'ogl'
import { useEffect, useRef, useState } from 'react'
import { Logo } from '@/components/brand/Logo'
import type { LogoName } from '@/components/brand/paths'
import { random, sampleShape, scatterCloud, SHAPE_SIZE } from './sample'
import { dustFragment, dustVertex, sculptureFragment, sculptureVertex } from './shaders'

/*
 * A logo built from thousands of shaded particles. Loose patches keep breaking off and
 * drifting before they settle back, and the pointer pushes particles apart. A change of
 * shape cuts the logo along a 45 degree line: it cracks open from the cut, each half is
 * thrown aside, and the particles gather again into the next logo.
 */

const FOV = 32
const CAM_Z = 7
const SPREAD = 0.9
const MORPH_SECONDS = 3.2
const INTRO_SECONDS = 3.2

interface Props {
  shapes: LogoName[]
  index: number
  day: boolean
  /** Changing this number splits and rebuilds the current logo. */
  pulse?: number
  className?: string
}

interface Engine {
  morph: (index: number, force?: boolean) => void
  setDay: (day: boolean) => void
  destroy: () => void
}

const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)

function createEngine(host: HTMLDivElement, shapes: LogoName[], start: number, startDay: boolean): Engine | null {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75)

  let renderer: Renderer
  try {
    renderer = new Renderer({ dpr, alpha: true, premultipliedAlpha: true, antialias: false, webgl: 2, powerPreference: 'high-performance' })
  } catch {
    return null
  }
  const gl = renderer.gl
  if (typeof WebGL2RenderingContext === 'undefined' || !(gl instanceof WebGL2RenderingContext)) return null
  gl.clearColor(0, 0, 0, 0)
  const canvas = gl.canvas as HTMLCanvasElement
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:absolute;inset:0;display:block;'
  host.appendChild(canvas)

  // Fine grain: tens of thousands of small particles, fewer on small or modest devices.
  const area = host.clientWidth * host.clientHeight
  const cores = navigator.hardwareConcurrency || 4
  const count = Math.round(Math.min(Math.max(area / 11, 14000), 42000) * (cores <= 4 ? 0.55 : 1))

  const targets = shapes.map((s, i) => sampleShape(s, count, 11 + i * 7))
  const rand = random(5)
  const jitter = new Float32Array(count)
  const randoms = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) {
    jitter[i] = rand()
    randoms[i * 4] = Math.min(1, (i / count) * 0.78 + jitter[i]! * 0.22)
    randoms[i * 4 + 1] = rand()
    randoms[i * 4 + 2] = rand()
    randoms[i * 4 + 3] = rand()
  }

  const scene = new Transform()
  const camera = new Camera(gl, { fov: FOV, near: 0.1, far: 50 })
  camera.position.z = CAM_Z
  const group = new Transform()
  group.setParent(scene)

  const geometry = new Geometry(gl, {
    position: { size: 3, data: targets[start]!.slice() },
    aFrom: { size: 3, data: reduce ? targets[start]!.slice() : scatterCloud(count, 3) },
    aRand: { size: 4, data: randoms },
  })
  const program = new Program(gl, {
    vertex: sculptureVertex,
    fragment: sculptureFragment,
    uniforms: {
      uTime: { value: 0 },
      uMorph: { value: reduce ? 1 : 0 },
      uSpread: { value: SPREAD },
      uErode: { value: 1 },
      uPixel: { value: 1 },
      uPointer: { value: [0, 0, 0] },
      uWind: { value: [-0.55, -0.4] },
      uSplit: { value: [0.7071, -0.7071] },
      uDrag: { value: [0, 0] },
      uDay: { value: startDay ? 1 : 0 },
    },
  })
  new Mesh(gl, { mode: gl.POINTS, geometry, program, frustumCulled: false }).setParent(group)

  // Fine dust floating through the stage.
  const dustCount = 520
  const dustPos = new Float32Array(dustCount * 3)
  const dustInfo = new Float32Array(dustCount * 2)
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (rand() * 2 - 1) * 7
    dustPos[i * 3 + 1] = (rand() * 2 - 1) * 3.5
    dustPos[i * 3 + 2] = -5 + rand() * 7
    dustInfo[i * 2] = 0.6 + rand() * 1.6
    dustInfo[i * 2 + 1] = rand()
  }
  const dustProgram = new Program(gl, {
    vertex: dustVertex,
    fragment: dustFragment,
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uPixel: { value: 1 }, uDrift: { value: reduce ? 0 : 1 }, uAlpha: { value: 0.32 }, uDay: { value: startDay ? 1 : 0 } },
  })
  dustProgram.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  new Mesh(gl, {
    mode: gl.POINTS,
    geometry: new Geometry(gl, { position: { size: 3, data: dustPos }, aInfo: { size: 2, data: dustInfo } }),
    program: dustProgram,
    frustumCulled: false,
  }).setParent(scene)

  let current = start
  let morphStart = reduce ? -Infinity : performance.now()
  let morphLength = INTRO_SECONDS
  let splits = 0
  let day = startDay ? 1 : 0
  let dayTarget = day
  let time = 0
  let raf = 0
  let last = performance.now()
  let visible = true
  let scale = 1
  const pointer = { x: 0, y: 0, strength: 0, target: 0, rx: 0, ry: 0, trx: 0, try: 0, moved: 0 }
  const drag = { x: 0, y: 0, px: 0, py: 0 }

  const layout = () => {
    const w = host.clientWidth
    const h = host.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h)
    camera.perspective({ aspect: w / h })
    const vh = 2 * CAM_Z * Math.tan((FOV * Math.PI) / 360)
    const vw = vh * (w / h)
    const wide = w / h > 1.25
    scale = (wide ? 0.5 : 0.74) * (vh / SHAPE_SIZE)
    scale = Math.min(scale, ((wide ? 0.34 : 0.84) * vw) / SHAPE_SIZE)
    group.scale.set(scale)
    group.position.set(wide ? vw * 0.22 : 0, wide ? 0 : vh * 0.03, 0)
    // Beside text, loose particles drift away from it; on their own, down and to the left.
    program.uniforms.uWind.value = wide ? [0.5, -0.45] : [-0.55, -0.4]

    // Size particles so the surface reads as packed beads at any size.
    const objectPx = ((SHAPE_SIZE * scale) / vh) * h
    const diameter = Math.min(4, Math.max(1.35, Math.sqrt((objectPx * objectPx * 0.42) / (count * 0.45)) * 1.35))
    program.uniforms.uPixel.value = diameter * dpr * CAM_Z
    dustProgram.uniforms.uPixel.value = 2.2 * dpr * CAM_Z
    if (!raf) draw()
  }

  const morphValue = (now: number) => Math.min(1, (now - morphStart) / 1000 / morphLength)

  function draw() {
    renderer.render({ scene, camera })
  }

  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    time += dt
    program.uniforms.uTime.value = time
    dustProgram.uniforms.uTime.value = time
    const m = morphValue(now)
    program.uniforms.uMorph.value = m
    program.uniforms.uErode.value = 0.35 + 0.65 * smoother(Math.min(1, Math.abs(m * 2 - 1)))

    day += (dayTarget - day) * (1 - Math.exp(-dt * 2.2))
    program.uniforms.uDay.value = day
    dustProgram.uniforms.uDay.value = day

    const k = 1 - Math.exp(-dt * 4)
    if (now - pointer.moved > 1600) pointer.target = 0
    pointer.strength += (pointer.target - pointer.strength) * (1 - Math.exp(-dt * 3))
    pointer.rx += (pointer.trx - pointer.rx) * k
    pointer.ry += (pointer.try - pointer.ry) * k
    group.rotation.y = Math.sin(time * 0.22) * 0.32 + pointer.rx * 0.35
    group.rotation.x = Math.sin(time * 0.17) * 0.05 - pointer.ry * 0.12

    // Pointer position on the sculpture's plane, in the sculpture's own units.
    const cos = Math.max(0.4, Math.cos(group.rotation.y))
    const px = (pointer.x - group.position.x) / scale / cos
    const py = (pointer.y - group.position.y) / scale
    // Pointer velocity in the sculpture's units, smoothed, fading when it stops.
    if (dt > 0) {
      const g = 1 - Math.exp(-dt * 10)
      drag.x += ((px - drag.px) / dt * 0.09 - drag.x) * g
      drag.y += ((py - drag.py) / dt * 0.09 - drag.y) * g
    }
    drag.px = px
    drag.py = py
    program.uniforms.uDrag.value = [drag.x, drag.y]
    program.uniforms.uPointer.value = [px, py, pointer.strength]
    draw()
    raf = requestAnimationFrame(frame)
  }

  const run = () => {
    if (reduce || raf || !visible || document.hidden) return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }
  const stop = () => {
    cancelAnimationFrame(raf)
    raf = 0
  }

  const onPointer = (e: PointerEvent) => {
    const r = host.getBoundingClientRect()
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1
    const ny = -(((e.clientY - r.top) / r.height) * 2 - 1)
    const vh = 2 * CAM_Z * Math.tan((FOV * Math.PI) / 360)
    pointer.x = (nx * vh * (r.width / r.height)) / 2
    pointer.y = (ny * vh) / 2
    pointer.trx = inside ? nx : 0
    pointer.try = inside ? ny : 0
    pointer.target = inside ? 1 : 0
    pointer.moved = performance.now()
  }
  const onVisibility = () => (document.hidden ? stop() : run())

  const resizeObserver = new ResizeObserver(layout)
  resizeObserver.observe(host)
  const io = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting
    if (visible) run()
    else stop()
  })
  io.observe(host)
  if (!reduce) window.addEventListener('pointermove', onPointer, { passive: true })
  document.addEventListener('visibilitychange', onVisibility)
  layout()
  run()

  return {
    morph(next: number, force = false) {
      if ((next === current && !force) || !targets[next]) return
      const fromAttr = geometry.attributes.aFrom!
      const toAttr = geometry.attributes.position!
      const randAttr = geometry.attributes.aRand!
      const now = performance.now()
      const m = morphValue(now)
      const a = fromAttr.data as Float32Array
      const b = toAttr.data as Float32Array

      // Start from wherever each particle is now, so a change can interrupt another.
      for (let i = 0; i < count; i++) {
        const t = smoother(Math.min(1, Math.max(0, m * (1 + SPREAD) - randoms[i * 4]! * SPREAD)))
        for (let c = 0; c < 3; c++) a[i * 3 + c] = a[i * 3 + c]! + (b[i * 3 + c]! - a[i * 3 + c]!) * t
      }

      // A new cut at 45 degrees, alternating direction, through the middle of the shape.
      splits++
      const nx = 0.7071
      const ny = splits % 2 ? -0.7071 : 0.7071
      program.uniforms.uSplit.value = [nx, ny]
      let far = 0.001
      for (let i = 0; i < count; i++) far = Math.max(far, Math.abs(a[i * 3]! * nx + a[i * 3 + 1]! * ny))
      for (let i = 0; i < count; i++) {
        const d = Math.abs(a[i * 3]! * nx + a[i * 3 + 1]! * ny) / far
        randoms[i * 4] = Math.min(1, d * 0.82 + jitter[i]! * 0.18)
      }

      b.set(targets[next]!)
      fromAttr.needsUpdate = true
      toAttr.needsUpdate = true
      randAttr.needsUpdate = true
      current = next
      morphLength = MORPH_SECONDS
      if (reduce) {
        a.set(targets[next]!)
        program.uniforms.uMorph.value = 1
        draw()
      } else {
        morphStart = now
      }
    },
    setDay(next: boolean) {
      dayTarget = next ? 1 : 0
      if (reduce || !raf) {
        day = dayTarget
        program.uniforms.uDay.value = day
        dustProgram.uniforms.uDay.value = day
        draw()
      }
    },
    destroy() {
      stop()
      resizeObserver.disconnect()
      io.disconnect()
      window.removeEventListener('pointermove', onPointer)
      document.removeEventListener('visibilitychange', onVisibility)
      canvas.remove()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}

export default function ParticleSculpture({ shapes, index, day, pulse = 0, className }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const engine = useRef<Engine | null>(null)
  const initial = useRef({ index, day })
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const el = host.current
    if (!el) return
    const e = createEngine(el, shapes, initial.current.index, initial.current.day)
    if (!e) {
      setFailed(true)
      return
    }
    engine.current = e
    return () => {
      e.destroy()
      engine.current = null
    }
    // The shape list is fixed for the life of the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    engine.current?.morph(index)
  }, [index])

  useEffect(() => {
    engine.current?.setDay(day)
  }, [day])

  useEffect(() => {
    if (pulse) engine.current?.morph(index, true)
    // Only a new pulse should split the logo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulse])

  return (
    <div ref={host} className={className} aria-hidden="true">
      {failed && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Logo name={shapes[index]!} className="h-1/2 w-auto text-foreground/90" />
        </div>
      )}
    </div>
  )
}
