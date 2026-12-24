import { expect, test } from 'vitest'
import { readTable } from '../src/batch'

const names = (csv: string) => readTable(csv).map((row) => row.name)

test('reads a name and a text from each row', () => {
  expect(readTable('name,text\nmenu,https://example.com/menu\nwifi,halo')).toEqual([
    { row: 2, name: 'menu', text: 'https://example.com/menu' },
    { row: 3, name: 'wifi', text: 'halo' },
  ])
})

test('keeps Indonesian text with symbols, commas, quotes and line breaks', () => {
  const [row] = readTable('name,text\r\nwarung,"Warung ""Bu Tini"" – diskon 50%, tiap Jum’at\nJl. Melati & Mawar"\r\n')
  expect(row.text).toBe('Warung "Bu Tini" – diskon 50%, tiap Jum’at\nJl. Melati & Mawar')
})

test('reads what Excel makes: a mark at the start, semicolons, or tabs when pasted', () => {
  expect(readTable('\uFEFFName;Text\na;b,c')).toEqual([{ row: 2, name: 'a', text: 'b,c' }])
  expect(readTable('name\ttext\na\tb;c')).toEqual([{ row: 2, name: 'a', text: 'b;c' }])
})

test('two rows with the same name get two file names', () => {
  expect(names('name,text\nmeja,1\nMeja,2\nmeja (2),3\nmeja,4')).toEqual(['meja', 'Meja (2)', 'meja (2) (2)', 'meja (3)'])
})

test('names that a Mac sees as one file get two file names, and stay as typed', () => {
  expect(names('name,text\nCaf\u00e9,1\ncafe\u0301,2\nJ\u030c,3\n\u01f0,4')).toEqual(['Caf\u00e9', 'cafe\u0301 (2)', 'J\u030c', '\u01f0 (2)'])
})

test('a name becomes a file name that every computer accepts', () => {
  expect(names('name,text\n../a/b:c?,1\ncon,2\n,3\n" x. ",4\n...,5')).toEqual(['-a-b-c-', 'con-', 'row-4', 'x', 'row-6'])
  expect(names(`name,text\n${'n'.repeat(300)},1`)[0]).toHaveLength(100)
})

test('an empty line is skipped, a row without a text is reported', () => {
  expect(readTable('name,text\n\na,1\n,\nb,\n')).toEqual([
    { row: 3, name: 'a', text: '1' },
    { row: 4, name: 'row-4', text: '', problem: 'The row has no text.' },
    { row: 5, name: 'b', text: '', problem: 'The row has no text.' },
  ])
})

test('a row with a comma outside quotes is reported, not cut off', () => {
  expect(readTable('name,text\na,Halo, dunia')[0].problem).toMatch(/3 columns/)
  expect(readTable('name,text\nonly')[0].problem).toBe('The row has 1 column, not 2.')
})

test.each([[',', 'comma'], [';', 'semicolon'], ['\t', 'tab']])('the advice for too many columns names the separator of the table: %j', (separator, name) => {
  expect(readTable(['name', 'text\na', 'b', 'c'].join(separator))[0].problem)
    .toBe(`The row has 3 columns, not 2. Put a text with a ${name} between "quotes".`)
})

test('500 rows are fine, 501 rows are refused', () => {
  const rows = (n: number) => 'name,text\n' + Array.from({ length: n }, (_, i) => `n${i},t${i}`).join('\n')
  expect(readTable(rows(500))).toHaveLength(500)
  expect(() => readTable(rows(501))).toThrow('501 rows')
})

test('a file that is not such a table says what is wrong', () => {
  expect(() => readTable('')).toThrow('name,text')
  expect(() => readTable('nama,isi\na,b')).toThrow('name,text')
  expect(() => readTable('name,text')).toThrow('no rows')
  expect(() => readTable('name,text\na,"b\nc,d')).toThrow('row 2')
})

test('empty lines above the first line do not turn it into a code', () => {
  expect(readTable('\n \nname,text\na,1')).toEqual([{ row: 4, name: 'a', text: '1' }])
})

test('spaces around a cell are not part of the code, spaces between quotes are', () => {
  expect(readTable('name, text\nmenu, https://example.com \nhi, "Halo"\nkeep," a "').map((row) => row.text))
    .toEqual(['https://example.com', 'Halo', ' a '])
})

test('a strange first line does not freeze the reader', () => {
  const begin = performance.now()
  expect(() => readTable('name' + '\t'.repeat(60_000) + 'x')).toThrow('name,text')
  expect(performance.now() - begin).toBeLessThan(500)
})

test('a table pasted from a spreadsheet keeps the quotes that are part of a text', () => {
  const text = (cell: string) => readTable(`name\ttext\na\t${cell}`)[0].text
  expect(text('"Kopi" enak')).toBe('"Kopi" enak')
  expect(text('"Kopi"')).toBe('"Kopi"')
  expect(text('"Kopi')).toBe('"Kopi')
  for (const inside of ['a\nb', 'a\tb', 'a,b', 'a;b']) expect(text(`"${inside}"`)).toBe(inside)
  expect(text('"a ""b"""')).toBe('a "b"')
})

test('a row that a stray quote joins with the next one is reported, in the text and in the name', () => {
  const joined = /tab and a line break.*If the cell is right, save the table as CSV/
  expect(readTable('name\ttext\na\t"Kopi\nb\tTeh"\nc\tSusu')).toEqual([
    { row: 2, name: 'a', text: '', problem: expect.stringMatching(joined) },
    { row: 3, name: 'c', text: 'Susu' },
  ])
  expect(readTable('name\ttext\n"a\tKopi\r\nb"\tTeh')[0].problem).toMatch(joined)
  expect(readTable('name,text\na,"one\ttwo\nthree"')[0].text).toBe('one\ttwo\nthree') // the way out that the message names
  // A comma and a line break are normal in one text of a CSV file.
  expect(readTable('name,text\na,"Jl. Melati, 1\nJakarta"')[0].text).toBe('Jl. Melati, 1\nJakarta')
})

test.each([',', ';', '\t'])('a stray quote in the first line does not swallow the first row: %j', (separator) => {
  for (const table of ['"name,text\na,1"\nb,2', 'name,"text\na,1"\nb,2'])
    expect(() => readTable(table.replaceAll(',', separator))).toThrow('The first line must be name,text.')
  expect(readTable('"name","text"\na,1'.replaceAll(',', separator))).toHaveLength(1)
})

test('a long name of wide characters fits in a file name, with no character cut in half', () => {
  const [name] = names(`name,text\n${'😀'.repeat(100)},1`)
  expect(name).toBe('😀'.repeat(50))
  expect(new TextEncoder().encode(`${name} (500).png`).length).toBeLessThanOrEqual(255)
})

test('a reserved name is changed even with an ending', () => {
  expect(names('name,text\ncon.txt,1\nCOM1.a.b,2\nconsole,3\nicon.con,4')).toEqual(['con-.txt', 'COM1-.a.b', 'console', 'icon.con'])
})

test('the rare reserved names of Windows are changed too', () => {
  expect(names('name,text\nCOM¹,1\nlpt².txt,2\ncom³,3\nCONIN$,4\nconout$.a,5\nCOM⁴,6\nconin,7'))
    .toEqual(['COM¹-', 'lpt²-.txt', 'com³-', 'CONIN$-', 'conout$-.a', 'COM⁴', 'conin'])
})
