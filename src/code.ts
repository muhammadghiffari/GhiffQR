/** From a text to a QR code, and from a code to a picture. The code itself comes from Project Nayuki's library. */

import { qrcodegen } from '../vendor/qrcodegen'

export type Code = qrcodegen.QrCode

export interface Look {
  /** Pixels for one side of a square. */
  scale: number
  dark: string
  /** null: see-through. */
  light: string | null
}

export interface Picture {
  data: Uint8ClampedArray<ArrayBuffer>
  width: number
  height: number
}

export const LEVELS = {
  L: qrcodegen.QrCode.Ecc.LOW,
  M: qrcodegen.QrCode.Ecc.MEDIUM,
  Q: qrcodegen.QrCode.Ecc.QUARTILE,
  H: qrcodegen.QrCode.Ecc.HIGH,
}
export type Level = keyof typeof LEVELS

/** Empty squares around the code. The standard asks for four. */
const BORDER = 4

export function encode(text: string, level: Level, smallest = 1, largest = 40): Code {
  if (smallest > largest) throw new Error('The smallest version is larger than the largest one.')
  if (/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/.test(text))
    throw new Error('The text has a broken character.')
  try {
    return qrcodegen.QrCode.encodeSegments(qrcodegen.QrSegment.makeSegments(text), LEVELS[level], smallest, largest)
  } catch (error) {
    if (!(error instanceof RangeError)) throw error
    // The second encode fails with the message below when no version is large enough.
    if (largest < 40 && encode(text, level, 40, 40)) throw new Error(`The text does not fit into version ${largest}. Allow a larger version.`)
    const bytes = new TextEncoder().encode(text).length
    throw new Error(`The text is too long for a QR code: ${bytes} bytes. Use a shorter text or less error correction.`)
  }
}

export function pixels(code: Code, look: Look): Picture {
  const side = code.size + 2 * BORDER
  const width = side * look.scale
  const data = new Uint8ClampedArray(width * width * 4)
  const whole = new Uint32Array(data.buffer) // one number for each pixel: much faster for millions of them
  const [dark, light] = new Uint32Array(Uint8Array.from([...colour(look.dark), ...colour(look.light)]).buffer)
  for (let y = 0; y < side; y++) {
    const from = y * look.scale * width
    for (let x = 0; x < side; x++)
      whole.fill(code.getModule(x - BORDER, y - BORDER) ? dark : light, from + x * look.scale, from + (x + 1) * look.scale)
    for (let row = 1; row < look.scale; row++) whole.copyWithin(from + row * width, from, from + width)
  }
  return { data, width, height: width }
}

export function svg(code: Code, look: Look): string {
  const side = code.size + 2 * BORDER
  let path = ''
  for (let y = 0; y < code.size; y++)
    for (let x = 0; x < code.size; x++) {
      const start = x
      while (code.getModule(x, y)) x++
      if (x > start) path += `M${start + BORDER} ${y + BORDER}h${x - start}v1h-${x - start}z`
    }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${side * look.scale}" height="${side * look.scale}" ` +
    `viewBox="0 0 ${side} ${side}" shape-rendering="crispEdges">` +
    (look.light === null ? '' : `<path fill="${look.light}" d="M0 0h${side}v${side}H0z"/>`) +
    `<path fill="${look.dark}" d="${path}"/></svg>`
}

function colour(hex: string | null): number[] {
  if (hex === null) return [0, 0, 0, 0]
  return [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).concat(255)
}
