import { expect, test } from 'vitest'
import { check } from '../src/check'
import { encode, pixels, svg, type Level, type Look, type Picture } from '../src/code'

const look = { level: 'M', scale: 8, dark: '#000000', light: '#ffffff' } as const
const picture = (text: string, change: Partial<Look> & { level?: Level } = {}) => {
  const settings = { ...look, ...change }
  return pixels(encode(text, settings.level), settings)
}

test.each([
  'https://example.com/menu?meja=1&x=%20',
  'Café & warung “Bu Tini” – 50%\nJl. Melati',
  '08123456789',
  'HTTP://EXAMPLE.COM/1',
  ' 😀 漢字 ',
  'x'.repeat(2000),
])('a normal code reads as its own text: %s', (text) => {
  expect(check(picture(text), text)).toBeNull()
})

test('the smallest allowed square still works', () => {
  expect(check(picture('https://example.com', { scale: 2 }), 'https://example.com')).toBeNull()
})

test('colours that are too alike are reported', () => {
  expect(check(picture('halo', { dark: '#c8c8c8' }), 'halo')).toMatch(/too alike/)
  expect(check(picture('halo', { dark: '#ffe000' }), 'halo')).toMatch(/too alike/)
  expect(check(picture('halo', { dark: '#ffffff' }), 'halo')).toMatch(/too alike/)
})

test('a very small picture is reported', () => {
  for (const text of ['halo', 'https://example.com/a/longer/address?with=more', 'x'.repeat(400)])
    expect(check(picture(text, { scale: 1 }), text)).toMatch(/too small/)
})

test('a light code on a dark background is reported', () => {
  expect(check(picture('halo', { dark: '#ffffff', light: '#000000' }), 'halo')).toMatch(/lighter than/)
})

test('a code with another text is reported with what it says', () => {
  expect(check(picture('halo'), 'hola')).toMatch(/reads as “halo”/)
})

test('a damaged picture is reported', () => {
  const broken = picture('halo')
  broken.data.fill(255, 0, broken.data.length / 2)
  expect(check(broken, 'halo')).toMatch(/found no code/)
})

test('a text that does not fit says how long it is', () => {
  expect(() => encode('x'.repeat(2332), 'M')).toThrow('2332 bytes')
  expect(() => encode('é'.repeat(1500), 'M')).toThrow('3000 bytes')
  expect(() => encode('\ud800', 'M')).toThrow('broken character')
})

test('the error correction stays at least at the chosen level', () => {
  expect(encode('x'.repeat(100), 'H').size).toBeGreaterThan(encode('x'.repeat(100), 'L').size)
})

test('the SVG has the same squares as the picture', () => {
  const code = encode('halo', 'M')
  const text = svg(code, { ...look, dark: '#112233' })
  const drawn = new Set<string>()
  for (const [, x, y, length] of text.matchAll(/M(\d+) (\d+)h(\d+)/g))
    for (let i = 0; i < +length; i++) drawn.add(`${+x + i - 4},${+y - 4}`)
  for (let y = 0; y < code.size; y++)
    for (let x = 0; x < code.size; x++) expect(drawn.has(`${x},${y}`)).toBe(code.getModule(x, y))
  const side = (code.size + 8) * 8
  expect(text).toContain(`width="${side}" height="${side}"`)
  expect(text).toContain('#112233')
})

/** What the page does before the check: a see-through square shows the white behind it. */
function onWhite(picture: Picture) {
  for (let at = 0; at < picture.data.length; at += 4) if (picture.data[at + 3] === 0) picture.data.fill(255, at, at + 4)
  return picture
}

test('without a background colour only the dark squares are painted', () => {
  const code = encode('halo', 'M')
  const { data, width } = pixels(code, { ...look, light: null })
  const alpha = (square: number) => data[(square * look.scale * width + square * look.scale) * 4 + 3]
  expect(alpha(0)).toBe(0) // the empty border
  expect(alpha(4)).toBe(255) // the corner of a finder pattern
  expect(svg(code, { ...look, light: null }).match(/<path/g)).toHaveLength(1)
})

test('a see-through code is judged as it looks on white', () => {
  expect(check(onWhite(picture('halo', { light: null })), 'halo')).toBeNull()
  expect(check(onWhite(picture('halo', { light: null, dark: '#ffff00' })), 'halo')).toMatch(/too alike/)
})

test('the version stays between the smallest and the largest', () => {
  expect(encode('hi', 'M', 5, 40).version).toBe(5)
  expect(() => encode('hi', 'M', 10, 5)).toThrow('The smallest version is larger than the largest one.')
  expect(() => encode('x'.repeat(100), 'M', 1, 2)).toThrow('The text does not fit into version 2. Allow a larger version.')
  expect(() => encode('x'.repeat(3000), 'M', 1, 2)).toThrow('The text is too long for a QR code: 3000 bytes.')
  expect(() => encode('x'.repeat(2332), 'M', 1, 40)).toThrow('The text is too long for a QR code: 2332 bytes.')
})

const huge = 'x'.repeat(2900) // version 40: 3,700 pixels wide at 20 for each square

test('the largest picture is checked quickly', { timeout: 60_000 }, () => {
  const big = picture(huge, { level: 'L', scale: 20 })
  const begin = performance.now()
  expect(check(big, huge)).toBeNull()
  expect(performance.now() - begin).toBeLessThan(2000)
})

test('a large picture still fails for another text, weak contrast and damage', { timeout: 60_000 }, () => {
  const big = picture(huge, { level: 'L', scale: 20 })
  expect(check(big, 'hola')).toMatch(/reads as “xxx/)
  expect(check(picture(huge, { level: 'L', scale: 20, dark: '#c8c8c8' }), huge)).toMatch(/too alike/)
  big.data.fill(255, 0, big.data.length / 2)
  expect(check(big, huge)).toMatch(/found no code/)
})

test('the largest picture is made quickly', { timeout: 60_000 }, () => {
  const code = encode(huge, 'L')
  const begin = performance.now()
  pixels(code, { ...look, scale: 20 })
  expect(performance.now() - begin).toBeLessThan(1000)
})

test.each([
  { scale: 1, dark: '#000000', light: '#ffffff' },
  { scale: 3, dark: '#123456', light: '#fedcba' },
  { scale: 7, dark: '#a1b2c3', light: null },
])('every pixel has the colour of its square, also in the empty border: %o', (look) => {
  const code = encode('halo', 'M')
  const width = (code.size + 8) * look.scale
  const rgba = (hex: string | null) => (hex === null ? [0, 0, 0, 0] : [...[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)), 255])
  const expected: number[] = []
  for (let y = 0; y < width; y++)
    for (let x = 0; x < width; x++)
      expected.push(...rgba(code.getModule(Math.floor(x / look.scale) - 4, Math.floor(y / look.scale) - 4) ? look.dark : look.light))
  const made = pixels(code, look)
  expect([made.width, made.height]).toEqual([width, width])
  expect(made.data.length).toBe(expected.length)
  expect(made.data.findIndex((value, at) => value !== expected[at])).toBe(-1)
})

/** A code in the middle of a wide white picture, where a smaller copy loses its squares. */
function inWhite(small: Picture, side: number): Picture {
  const data = new Uint8ClampedArray(side * side * 4).fill(255)
  const corner = (side - small.width) >> 1
  for (let y = 0; y < small.height; y++)
    data.set(small.data.subarray(y * small.width * 4, (y + 1) * small.width * 4), ((corner + y) * side + corner) * 4)
  return { data, width: side, height: side }
}

test('a code that a smaller copy loses is read from the whole picture', { timeout: 60_000 }, () => {
  expect(check(inWhite(picture('halo', { scale: 4 }), 5200), 'halo')).toBeNull()
})

test('the size of a square is counted in the whole picture, not in the smaller copy', { timeout: 60_000 }, () => {
  expect(check(inWhite(picture('halo', { scale: 4 }), 3900), 'halo')).toBeNull()
})
