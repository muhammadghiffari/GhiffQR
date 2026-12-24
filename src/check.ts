/** Reads a finished picture back. It knows nothing about how the picture was made. */

import jsQR from 'jsqr'
import type { Picture } from './code'

/** A camera needs more difference than jsQR does. 3 is also what WCAG asks for in graphics. */
const MIN_CONTRAST = 3
const MIN_SQUARE = 2
const TOO_SMALL = `The picture is too small: a square needs at least ${MIN_SQUARE} pixels.`

/** What is wrong with the picture, or null if it reads as this text. */
export function check(picture: Picture, text: string): string | null {
  const { data, width, height } = picture
  let darkest = 1
  let lightest = 0
  for (let at = 0; at < data.length; at += 4) {
    const light = luminance(data, at)
    if (light < darkest) darkest = light
    if (light > lightest) lightest = light
  }
  const contrast = (lightest + 0.05) / (darkest + 0.05)
  if (contrast < MIN_CONTRAST)
    return `The colours are too alike: contrast ${contrast.toFixed(1)}, at least ${MIN_CONTRAST} is needed.`
  if (luminance(data, 0) < (darkest + lightest) / 2)
    return 'The code is lighter than its background. Many cameras cannot read that.'

  const found = read(data, width, height, { inversionAttempts: 'dontInvert' })
  if (!found) return readsWhenLarger(picture) ? TOO_SMALL : 'The reader found no code in the picture.'
  if (found.data !== text) return `The code reads as “${found.data.slice(0, 80)}”, not as the text in the table.`

  const { topLeftCorner: a, topRightCorner: b } = found.location
  const square = Math.hypot(a.x - b.x, a.y - b.y) / (17 + 4 * found.version)
  return square < MIN_SQUARE - 0.5 ? TOO_SMALL : null
}

function readsWhenLarger({ data, width, height }: Picture): boolean {
  if (width > 200) return false
  const times = 4
  const larger = new Uint8ClampedArray(data.length * times * times)
  for (let y = 0, at = 0; y < height * times; y++)
    for (let x = 0; x < width * times; x++, at += 4) {
      const from = (Math.floor(y / times) * width + Math.floor(x / times)) * 4
      larger.set(data.subarray(from, from + 4), at)
    }
  return read(larger, width * times, height * times, { inversionAttempts: 'dontInvert' }) !== null
}

// jsQR is an old kind of package: some tools put the function under "default".
const read = (jsQR as unknown as { default?: typeof jsQR }).default ?? jsQR

function luminance(data: Uint8ClampedArray, at: number): number {
  return 0.2126 * LINEAR[data[at]] + 0.7152 * LINEAR[data[at + 1]] + 0.0722 * LINEAR[data[at + 2]]
}

const LINEAR = Array.from({ length: 256 }, (_, value) => {
  const part = value / 255
  return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
})
