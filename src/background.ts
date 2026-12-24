/** The background: points in three colours, and the last code built out of blocks. Both turn slowly and follow the mouse. */

import { gsap } from 'gsap'
import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, ColorManagement, Group, InstancedMesh, LinearSRGBColorSpace, Matrix4,
  MeshBasicMaterial, PerspectiveCamera, Points, PointsMaterial, Scene, WebGLRenderer,
} from 'three'

const POINTS = 1200
const COLOURS = [[0, 0.96, 0.77], [0.48, 0.36, 1], [1, 0.36, 0.54]]

export function startBackground(canvas: HTMLCanvasElement): { pause(): void; resume(): void; build(dark: boolean[], side: number): void } {
  // Colours reach the screen as they are written here. Otherwise three makes them paler.
  ColorManagement.enabled = false
  const renderer = new WebGLRenderer({ canvas, alpha: true })
  renderer.outputColorSpace = LinearSRGBColorSpace
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))

  const scene = new Scene()
  const camera = new PerspectiveCamera(60, 1, 0.1, 100)
  camera.position.z = 30

  const positions = new Float32Array(POINTS * 3)
  const colours = new Float32Array(POINTS * 3)
  for (let at = 0; at < POINTS * 3; at += 3) {
    positions.set([(Math.random() - 0.5) * 80, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 40], at)
    colours.set(COLOURS[Math.floor(Math.random() * COLOURS.length)], at)
  }
  const field = new BufferGeometry()
  field.setAttribute('position', new BufferAttribute(positions, 3))
  field.setAttribute('color', new BufferAttribute(colours, 3))
  const points = new Points(field, new PointsMaterial({ size: 0.15, vertexColors: true, transparent: true, opacity: 0.6 }))
  scene.add(points)

  // The last code as blocks. Its front is the brightest side, so that the depth can be seen without a lamp.
  const block = new BoxGeometry(0.94, 0.94, 1)
  block.setAttribute('color', new BufferAttribute(Float32Array.from({ length: 72 }, (_, at) => [0.3, 0.15, 0.35, 0.15, 0.45, 0.1][Math.floor(at / 12)]), 3))
  const material = new MeshBasicMaterial({ vertexColors: true })
  const tower = new Group()
  scene.add(tower)
  let blocks: InstancedMesh | undefined
  const rise = { now: 1 }

  /** Builds the code out of its dark squares, from one corner to the other. */
  function build(dark: boolean[], side: number) {
    blocks?.removeFromParent()
    blocks?.dispose()
    const squares = dark.flatMap((is, at) => (is ? [at] : []))
    const mesh = (blocks = new InstancedMesh(block, material, squares.length))
    mesh.frustumCulled = false // three measures the blocks once, before they are in place
    const share = (at: number) => ((at % side) + Math.floor(at / side)) / (2 * side - 2) // 0 in the first corner, 1 in the last
    const [teal, purple, pink] = COLOURS.map(([red, green, blue]) => new Color(red, green, blue))
    squares.forEach((at, index) =>
      mesh.setColorAt(index, share(at) < 0.5 ? teal.clone().lerp(purple, share(at) * 2) : purple.clone().lerp(pink, share(at) * 2 - 1)))
    const place = new Matrix4()
    const put = () => {
      squares.forEach((at, index) => {
        const up = Math.min(1, Math.max(0.001, rise.now * 2 - share(at)))
        place.makeScale(up, up, up).setPosition((at % side) - side / 2 + 0.5, side / 2 - 0.5 - Math.floor(at / side), (1 - up) * -14)
        mesh.setMatrixAt(index, place)
      })
      mesh.instanceMatrix.needsUpdate = true
    }
    mesh.scale.setScalar(1 / side)
    tower.add(mesh)
    gsap.killTweensOf(rise)
    if (frame) gsap.fromTo(rise, { now: 0 }, { now: 1, duration: 1.3, ease: 'power2.out', onUpdate: put })
    else rise.now = 1
    put()
    if (!frame) renderer.render(scene, camera)
  }

  let frame = 0
  let time = 0
  let before = 0
  let mouseX = 0
  let mouseY = 0

  function draw(now: number) {
    frame = requestAnimationFrame(draw)
    time += (now - before) * 0.0003
    before = now
    points.rotation.set(time * 0.04 + mouseY * 0.05, time * 0.08 + mouseX * 0.1, 0)
    tower.rotation.set(-0.75 + mouseY * 0.12, Math.sin(time * 0.9) * 0.45 + mouseX * 0.2, 0.45 + Math.sin(time * 0.6) * 0.12)
    renderer.render(scene, camera)
  }

  function fit() {
    camera.aspect = innerWidth / innerHeight
    const wide = 34.6 * camera.aspect // what the camera sees at the distance of the blocks
    const size = Math.min(wide * 0.42, 22) * (wide < 30 ? 1.3 : 1)
    tower.scale.set(size, size, size * 1.4)
    tower.position.set(wide / 2 - size * 0.62, wide < 30 ? 8 : 17.3 - size * 0.42, 0) // at the top right, partly behind the headline
    if (!frame) tower.rotation.set(-0.75, 0.3, 0.45)
    camera.updateProjectionMatrix()
    renderer.setSize(innerWidth, innerHeight)
    renderer.render(scene, camera) // a new size empties the canvas, also while it stands still
  }

  function pause() {
    if (!frame) return
    cancelAnimationFrame(frame)
    frame = 0
    for (const tween of gsap.getTweensOf(rise)) tween.progress(1) // no half-built code while it stands still
    renderer.render(scene, camera)
  }

  function resume() {
    if (frame || canvas.hidden) return
    before = performance.now()
    frame = requestAnimationFrame(draw)
  }

  addEventListener('mousemove', (event) => {
    mouseX = (event.clientX / innerWidth - 0.5) * 2
    mouseY = (event.clientY / innerHeight - 0.5) * 2
  })
  addEventListener('resize', fit)
  canvas.addEventListener('webglcontextlost', () => {
    pause()
    canvas.hidden = true
  })
  fit()
  return { pause, resume, build }
}
