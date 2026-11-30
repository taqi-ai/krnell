import { Camera, Geometry, Mesh, Program, Renderer, RenderTarget, Texture, Transform, Triangle } from 'ogl'
import { useEffect, useRef, useState } from 'react'
import { Logo } from '@/components/brand/Logo'
import type { LogoName } from '@/components/brand/paths'
import { random, sampleShape, scatterCloud, SHAPE_SIZE } from './sample'
import { dustFragment, dustVertex } from './shaders'
import { positionPass, renderFragment, renderVertex, velocityPass } from './sim'
import { tuning, type Tuning } from './tuning'

// Simulation settings sent to the shaders as uniforms, named uHoverRadius and so on.
const tuned = (Object.keys(tuning) as (keyof Tuning)[]).filter((k) => k !== 'size' && k !== 'sway')
const uniformName = (k: string) => 'u' + k[0]!.toUpperCase() + k.slice(1)

/*
 * A logo made of tens of thousands of particles, simulated on the GPU in the spirit of
 * Igloo Inc's swirling particle models. Each particle has a position and a velocity
 * that persist from frame to frame, and a "heat": hot particles come loose and are
 * carried by a swirling flow, and as they cool they are drawn back into the logo.
 *
 * The pointer heats what it passes over, gradually, and drags loose particles along.
 * Changing logo cuts the current one along a 45 degree line; the cut travels outward,
 * everything it passes comes loose, swirls, and gathers slowly into the next logo.
 */

const FOV = 32
const CAM_Z = 7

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

function floatTexture(gl: Renderer['gl'], size: number, data: Float32Array) {
  return new Texture(gl, {
    image: data,
    width: size,
    height: size,
    type: gl.FLOAT,
    format: gl.RGBA,
    internalFormat: (gl as WebGL2RenderingContext).RGBA32F,
    minFilter: gl.NEAREST,
    magFilter: gl.NEAREST,
    generateMipmaps: false,
    flipY: false,
  })
}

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
  // The simulation needs float textures it can render into.
  if (typeof WebGL2RenderingContext === 'undefined' || !(gl instanceof WebGL2RenderingContext) || !gl.getExtension('EXT_color_buffer_float')) {
    return null
  }
  gl.clearColor(0, 0, 0, 0)
  const canvas = gl.canvas as HTMLCanvasElement
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:absolute;inset:0;display:block;'
  host.appendChild(canvas)

  // One particle per texel. Fewer on small screens and modest devices.
  const area = host.clientWidth * host.clientHeight
  const cores = navigator.hardwareConcurrency || 4
  const wanted = Math.min(Math.max(area / 26, 9000), 30000) * (cores <= 4 ? 0.55 : 1)
  const size = Math.ceil(Math.sqrt(wanted))
  const count = size * size

  // Targets for every logo, packed as textures; w holds a per-particle random value.
  const rand = random(5)
  const seeds = Float32Array.from({ length: count }, () => rand())
  const targets = shapes.map((s, i) => {
    const pts = sampleShape(s, count, 11 + i * 7)
    const data = new Float32Array(count * 4)
    for (let k = 0; k < count; k++) {
      data[k * 4] = pts[k * 3]!
      data[k * 4 + 1] = pts[k * 3 + 1]!
      data[k * 4 + 2] = pts[k * 3 + 2]!
      data[k * 4 + 3] = seeds[k]!
    }
    return floatTexture(gl, size, data)
  })

  // Start scattered and hot, so the logo gathers itself when the page opens.
  const startPos = new Float32Array(count * 4)
  const cloud = reduce ? null : scatterCloud(count, 3)
  const home = sampleShape(shapes[start]!, count, 11 + start * 7)
  for (let k = 0; k < count; k++) {
    const src = cloud ?? home
    startPos[k * 4] = src[k * 3]!
    startPos[k * 4 + 1] = src[k * 3 + 1]!
    startPos[k * 4 + 2] = src[k * 3 + 2]!
    startPos[k * 4 + 3] = reduce ? 0 : 1.1
  }
  const rtOptions = {
    width: size,
    height: size,
    type: gl.FLOAT,
    format: gl.RGBA,
    internalFormat: gl.RGBA32F,
    minFilter: gl.NEAREST,
    magFilter: gl.NEAREST,
    depth: false,
  }
  const pos = { read: new RenderTarget(gl, rtOptions), write: new RenderTarget(gl, rtOptions) }
  const vel = { read: new RenderTarget(gl, rtOptions), write: new RenderTarget(gl, rtOptions) }
  let posTex: Texture = floatTexture(gl, size, startPos)
  let velTex: Texture = floatTexture(gl, size, new Float32Array(count * 4))

  const quad = new Triangle(gl)
  const shared = {
    uDt: { value: 0 },
    uTime: { value: 0 },
    uWind: { value: [-0.55, -0.4] },
    uMouse: { value: [0, 0] },
    uMouseVel: { value: [0, 0] },
    uMouseOn: { value: 0 },
    ...Object.fromEntries(tuned.map((k) => [uniformName(k), { value: tuning[k] }])),
  } as Record<string, { value: unknown }>
  const velProgram = new Program(gl, {
    vertex: velocityPass.vertex,
    fragment: velocityPass.fragment,
    depthTest: false,
    depthWrite: false,
    uniforms: { ...shared, tPos: { value: posTex }, tVel: { value: velTex }, tTarget: { value: targets[start] } },
  })
  const posProgram = new Program(gl, {
    vertex: positionPass.vertex,
    fragment: positionPass.fragment,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      ...shared,
      tPos: { value: posTex },
      tVel: { value: velTex },
      tTarget: { value: targets[start] },
      uSplit: { value: [0.7071, -0.7071] },
      uSplitAge: { value: -1 },
      uSplitReach: { value: 1.2 },
    },
  })
  const velMesh = new Mesh(gl, { geometry: quad, program: velProgram })
  const posMesh = new Mesh(gl, { geometry: quad, program: posProgram })

  const step = (dt: number) => {
    shared.uDt!.value = dt
    for (const k of tuned) shared[uniformName(k)]!.value = tuning[k]
    velProgram.uniforms.tPos.value = posTex
    velProgram.uniforms.tVel.value = velTex
    renderer.render({ scene: velMesh, target: vel.write, clear: false })
    ;[vel.read, vel.write] = [vel.write, vel.read]
    velTex = vel.read.texture

    posProgram.uniforms.tPos.value = posTex
    posProgram.uniforms.tVel.value = velTex
    renderer.render({ scene: posMesh, target: pos.write, clear: false })
    ;[pos.read, pos.write] = [pos.write, pos.read]
    posTex = pos.read.texture
  }

  // The drawn particles: each vertex only says which texel it reads.
  const ids = new Float32Array(count * 3)
  for (let k = 0; k < count; k++) {
    ids[k * 3] = k % size
    ids[k * 3 + 1] = Math.floor(k / size)
    ids[k * 3 + 2] = seeds[k]!
  }
  const scene = new Transform()
  const camera = new Camera(gl, { fov: FOV, near: 0.1, far: 50 })
  camera.position.z = CAM_Z
  const group = new Transform()
  group.setParent(scene)
  const drawProgram = new Program(gl, {
    vertex: renderVertex,
    fragment: renderFragment,
    uniforms: { tPos: { value: posTex }, tVel: { value: velTex }, uPixel: { value: 1 }, uDay: { value: startDay ? 1 : 0 } },
  })
  new Mesh(gl, { mode: gl.POINTS, geometry: new Geometry(gl, { position: { size: 3, data: ids } }), program: drawProgram, frustumCulled: false }).setParent(group)

  // Fine dust floating through the stage.
  const dustCount = 480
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
    uniforms: { uTime: { value: 0 }, uPixel: { value: 1 }, uDrift: { value: reduce ? 0 : 1 }, uAlpha: { value: 0.3 }, uDay: { value: startDay ? 1 : 0 } },
  })
  dustProgram.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  new Mesh(gl, {
    mode: gl.POINTS,
    geometry: new Geometry(gl, { position: { size: 3, data: dustPos }, aInfo: { size: 2, data: dustInfo } }),
    program: dustProgram,
    frustumCulled: false,
  }).setParent(scene)

  let current = start
  let splits = 0
  let splitStart = -Infinity
  let day = startDay ? 1 : 0
  let dayTarget = day
  let time = 0
  let raf = 0
  let last = performance.now()
  let visible = true
  let scale = 1
  let pixel = 1
  const pointer = { x: 0, y: 0, inside: 0, rx: 0, ry: 0, trx: 0, try: 0, moved: 0 }
  const mouse = { x: 0, y: 0, vx: 0, vy: 0, has: false }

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
    shared.uWind!.value = wide ? [0.5, -0.45] : [-0.55, -0.4]
    const objectPx = ((SHAPE_SIZE * scale) / vh) * h
    const diameter = Math.min(4.2, Math.max(1.5, Math.sqrt((objectPx * objectPx * 0.42) / (count * 0.45)) * 1.35))
    pixel = diameter * dpr * CAM_Z
    dustProgram.uniforms.uPixel.value = 2.2 * dpr * CAM_Z
    if (!raf) draw()
  }

  function draw() {
    drawProgram.uniforms.uPixel.value = pixel * tuning.size
    drawProgram.uniforms.tPos.value = posTex
    drawProgram.uniforms.tVel.value = velTex
    renderer.render({ scene, camera })
  }

  const frame = (now: number) => {
    const dt = Math.min(1 / 30, (now - last) / 1000)
    last = now
    time += dt
    shared.uTime!.value = time
    dustProgram.uniforms.uTime.value = time

    day += (dayTarget - day) * (1 - Math.exp(-dt * 2.2))
    drawProgram.uniforms.uDay.value = day
    dustProgram.uniforms.uDay.value = day

    const k = 1 - Math.exp(-dt * 4)
    if (now - pointer.moved > 1600) pointer.inside = 0
    pointer.rx += (pointer.trx - pointer.rx) * k
    pointer.ry += (pointer.try - pointer.ry) * k
    group.rotation.y = Math.sin(time * 0.22) * tuning.sway + pointer.rx * tuning.sway
    group.rotation.x = Math.sin(time * 0.17) * 0.05 - pointer.ry * 0.1

    // The pointer in the sculpture's own units, and how fast it is moving there.
    const cos = Math.max(0.4, Math.cos(group.rotation.y))
    const mx = (pointer.x - group.position.x) / scale / cos
    const my = (pointer.y - group.position.y) / scale
    const live = pointer.inside > 0 && now - pointer.moved < 160
    if (mouse.has && dt > 0) {
      const g = 1 - Math.exp(-dt * 12)
      mouse.vx += (((mx - mouse.x) / dt) * (live ? 1 : 0) - mouse.vx) * g
      mouse.vy += (((my - mouse.y) / dt) * (live ? 1 : 0) - mouse.vy) * g
    }
    mouse.x = mx
    mouse.y = my
    mouse.has = true
    shared.uMouse!.value = [mx, my]
    shared.uMouseVel!.value = [mouse.vx, mouse.vy]
    shared.uMouseOn!.value = pointer.inside

    posProgram.uniforms.uSplitAge.value = now - splitStart < 4000 ? (now - splitStart) / 1000 : -1
    step(dt)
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
    pointer.inside = inside ? 1 : 0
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

  // With reduced motion the logo is placed once, already formed.
  if (reduce) step(0)
  layout()
  run()

  return {
    morph(next: number, force = false) {
      if ((next === current && !force) || !targets[next]) return
      current = next
      splits++
      const ny = splits % 2 ? -0.7071 : 0.7071
      posProgram.uniforms.uSplit.value = [0.7071, ny]
      velProgram.uniforms.tTarget.value = targets[next]
      posProgram.uniforms.tTarget.value = targets[next]
      if (reduce) {
        // Snap straight to the new logo.
        const pts = sampleShape(shapes[next]!, count, 11 + next * 7)
        const data = new Float32Array(count * 4)
        for (let k = 0; k < count; k++) {
          data[k * 4] = pts[k * 3]!
          data[k * 4 + 1] = pts[k * 3 + 1]!
          data[k * 4 + 2] = pts[k * 3 + 2]!
        }
        posTex = floatTexture(gl, size, data)
        draw()
        return
      }
      splitStart = performance.now()
    },
    setDay(next: boolean) {
      dayTarget = next ? 1 : 0
      if (reduce || !raf) {
        day = dayTarget
        drawProgram.uniforms.uDay.value = day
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
