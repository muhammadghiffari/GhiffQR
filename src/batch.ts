/** Reads a table with the columns name and text, and gives every row a file name of its own. */

export const MAX_ROWS = 500

export interface Row {
  /** The number of the row as a spreadsheet shows it. */
  row: number
  name: string
  text: string
  problem?: string
}

export function readTable(csv: string): Row[] {
  const table = csv.replace(/^\uFEFF/, '')
  const firstLine = table.trimStart().slice(0, 100).split(/[\r\n]/, 1)[0]
  const separator = /^"?name"? *([,;\t]) *"?text"? *$/i.exec(firstLine)?.[1]
  if (!separator) throw new Error('The first line must be name,text.')
  const filled = split(table, separator)
    .map((cells, index) => ({ cells, row: index + 1 }))
    .filter(({ cells }) => cells.length > 1 || cells[0].trim() !== '')
    .slice(1) // name,text
  if (filled.length === 0) throw new Error('There are no rows under the first line.')
  if (filled.length > MAX_ROWS) throw new Error(`The table has ${filled.length} rows. At most ${MAX_ROWS} are possible.`)

  const used = new Set<string>()
  return filled.map(({ cells, row }) => {
    const name = unique(fileName(cells[0]) || `row-${row}`, used)
    if (cells.length !== 2) {
      const count = cells.length === 1 ? '1 column' : `${cells.length} columns`
      return { row, name, text: '', problem: `The row has ${count}, not 2. Put a text with a comma between "quotes".` }
    }
    const text = cells[1]
    return text.trim() === '' ? { row, name, text: '', problem: 'The row has no text.' } : { row, name, text }
  })
}

/**
 * Cells of each row. A cell between quotes may hold separators, line breaks and doubled quotes. Spaces around a cell do not count.
 * With tabs (pasted from a spreadsheet) quotes are part of the text, unless the cell holds something that needs them.
 */
function split(table: string, separator: string): string[][] {
  const rows: string[][] = [[]]
  const tabs = separator === '\t'
  const plain = `${tabs ? '' : '(?! *")'}([^${separator}\\r\\n]*)`
  const cell = new RegExp(`(?: *"((?:[^"]|"")*)" *|${plain})(${separator}|\\r?\\n|\\r|$)`, 'y')
  while (true) {
    const found = cell.exec(table)
    if (!found) throw new Error(`The quotes in row ${rows.length} are not right. A quote inside a text is written twice: "".`)
    const quoted = found[1] !== undefined && (!tabs || /[\r\n\t,;]|""/.test(found[1]))
    const asItIs = () => found[0].slice(0, found[0].length - found[3].length).trim()
    rows[rows.length - 1].push(quoted ? found[1].replaceAll('""', '"') : asItIs())
    if (cell.lastIndex === table.length && found[3] !== separator) return rows
    if (found[3] !== separator) rows.push([])
  }
}

/** Without the characters that Windows, macOS or Linux refuse in a file name. */
function fileName(name: string): string {
  let short = ''
  // 255 bytes is the most a file name may have; this leaves room for " (500).png".
  for (const char of [...name.replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, '-').replace(/^[\s.]+/, '')].slice(0, 100)) {
    if (new TextEncoder().encode(short + char).length > 200) break
    short += char
  }
  // Windows refuses these names with any ending too.
  return short.replace(/[\s.]+$/, '').replace(/^(con|prn|aux|nul|com[\d¹²³]|lpt[\d¹²³]|conin\$|conout\$) *(?=\.|$)/i, '$1-')
}

/** Windows and macOS see "Menu" and "menu" as the same file. */
function unique(name: string, used: Set<string>): string {
  let free = name
  for (let number = 2; used.has(free.toLowerCase()); number++) free = `${name} (${number})`
  used.add(free.toLowerCase())
  return free
}
