/** The moving background: points in three colours and a wire knot that turn slowly and follow the mouse. */

import {
  BufferAttribute, BufferGeometry, ColorManagement, LinearSRGBColorSpace, Mesh, MeshBasicMaterial, PerspectiveCamera,
  Points, PointsMaterial, Scene, TorusKnotGeometry, WebGLRenderer,
} from 'three'

const POINTS = 1200
const COLOURS = [[0, 0.96, 0.77], [0.48, 0.36, 1], [1, 0.36, 0.54]]

export function startBackground(canvas: HTMLCanvasElement): { pause(): void; resume(): void } {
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
  const knot = new Mesh(
    new TorusKnotGeometry(8, 2.2, 100, 16),
    new MeshBasicMaterial({ color: 0x00f5c4, wireframe: true, transparent: true, opacity: 0.025 }),
  )
  scene.add(points, knot)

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
    knot.rotation.set(time * 0.3, time * 0.5, 0)
    renderer.render(scene, camera)
  }

  function fit() {
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    renderer.setSize(innerWidth, innerHeight)
    renderer.render(scene, camera) // a new size empties the canvas, also while it stands still
  }

  function pause() {
    cancelAnimationFrame(frame)
    frame = 0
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
  return { pause, resume }
}
