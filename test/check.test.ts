import { expect, test } from 'vitest'
import { check } from '../src/check'
import { encode, pixels, svg } from '../src/code'

const look = { level: 'M', scale: 8, dark: '#000000', light: '#ffffff' } as const
const picture = (text: string, change = {}) => {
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
