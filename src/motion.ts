/** Movement: one entrance, and small answers to what a person does. With motion switched off nothing moves. */

import { gsap } from 'gsap'

const calm = matchMedia('(prefers-reduced-motion: reduce)')
const frame = document.getElementById('frame')!
let chosen: string | null = null
try {
  chosen = localStorage.getItem('ghiffqr-motion')
} catch {
  // A browser that blocks storage: the choice then holds until the page is closed.
}

/** The button decides. Until it is used, the setting of the computer does. */
export const moving = () => (chosen ? chosen === 'on' : !calm.matches)

/** Keeps the button, the style sheet and running movements in step. Calls `changed` after every change. */
export function watchMotion(button: HTMLButtonElement, changed: () => void) {
  const apply = () => {
    document.documentElement.classList.toggle('moving', moving())
    button.setAttribute('aria-pressed', String(moving()))
    if (!moving()) {
      for (const tween of gsap.globalTimeline.getChildren()) tween.progress(1)
      gsap.set(frame, { rotationX: 0, rotationY: 0 })
    }
    changed()
  }
  button.addEventListener('click', () => {
    chosen = moving() ? 'off' : 'on'
    try {
      localStorage.setItem('ghiffqr-motion', chosen)
    } catch {
      // See above.
    }
    apply()
  })
  calm.addEventListener('change', apply)
  apply()
}

export function enter() {
  if (!moving()) return
  gsap.timeline({ defaults: { ease: 'power3.out', clearProps: 'transform,opacity' } })
    .from('h1', { yPercent: 45, opacity: 0, duration: 0.8 })
    .from('form > :not(.primary, .error), .output > :not(#frame, #summary)', { y: 28, opacity: 0, duration: 0.5, stagger: 0.03 }, 0.15)
}

/** The other way to work slides in from its own side. */
export function changeWay(many: boolean) {
  if (moving()) gsap.from('form, .output', { x: many ? 36 : -36, opacity: 0, duration: 0.35, ease: 'power3.out', clearProps: 'transform,opacity', overwrite: true })
}

export function pop(what: gsap.TweenTarget) {
  if (moving()) gsap.fromTo(what, { scale: 0.7 }, { scale: 1, duration: 0.6, stagger: 0.07, ease: 'back.out(3)', clearProps: 'transform', overwrite: true })
}

export function shake(what: gsap.TweenTarget) {
  if (moving()) gsap.fromTo(what, { x: -9 }, { x: 0, duration: 0.6, ease: 'elastic.out(1.2, 0.25)', clearProps: 'transform', overwrite: true })
}

// The code leans towards the mouse.
gsap.set(frame, { transformPerspective: 900 })
const leanX = gsap.quickTo(frame, 'rotationX', { duration: 0.5, ease: 'power3' })
const leanY = gsap.quickTo(frame, 'rotationY', { duration: 0.5, ease: 'power3' })
frame.addEventListener('pointermove', (event) => {
  if (!moving() || event.pointerType !== 'mouse') return
  const { left, top, width, height } = frame.getBoundingClientRect()
  leanX((0.5 - (event.clientY - top) / height) * 14)
  leanY(((event.clientX - left) / width - 0.5) * 14)
})
frame.addEventListener('pointerleave', () => {
  if (!moving()) return
  leanX(0)
  leanY(0)
})
