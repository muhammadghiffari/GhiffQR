import { readTable, type Row } from './batch'
import type { Level, Picture } from './code'
import type { Jobs, Settings } from './worker'
import CheckWorker from './worker?worker&inline'

const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const table = get<HTMLTextAreaElement>('table')
const start = get<HTMLButtonElement>('start')
const download = get<HTMLButtonElement>('download')
const progress = get<HTMLProgressElement>('progress')
const summary = get('summary')
const failed = get('failed')
const codes = get('codes')

const MAX_FILE = 5_000_000

// --- The worker, as functions that return promises ---

// Part of the page and not a file of its own: only then does the page's policy (no connections) hold for it too.
const worker = new CheckWorker()
const waiting = new Map<number, { resolve: (output: never) => void; reject: (error: Error) => void }>()
let last = 0

worker.onmessage = ({ data: { id, output, error } }) => {
  const call = waiting.get(id)!
  waiting.delete(id)
  if (error === undefined) call.resolve(output as never)
  else call.reject(new Error(error))
}
worker.onerror = () => {
  for (const call of waiting.values()) call.reject(new Error('This browser cannot run the check.'))
  waiting.clear()
}

function ask<J extends keyof Jobs>(job: J, ...input: Parameters<Jobs[J]>): ReturnType<Jobs[J]> {
  return new Promise((resolve, reject) => {
    waiting.set(++last, { resolve, reject })
    worker.postMessage({ id: last, job, input })
  }) as ReturnType<Jobs[J]>
}

// --- One run ---

interface Done {
  name: string
  blob: Blob
}

let done: Done[] = []
let addresses: string[] = []
let state: 'idle' | 'running' | 'stopping' = 'idle'
let stoppedAt = -Infinity

async function run(rows: Row[], settings: Settings) {
  clear()
  state = 'running'
  start.textContent = 'Stop'
  start.formNoValidate = true // Stop must work whatever the settings say
  summary.textContent = `Checking ${rows.length === 1 ? '1 code' : `${rows.length} codes`}` // read aloud once, not for every code
  progress.value = 0
  progress.max = rows.length
  progress.hidden = false
  let count = 0
  let failures = 0
  for (const row of rows) {
    const problem = row.problem ?? (await makeAndCheck(row, settings))
    if (problem) {
      failures++
      showFailure(row, problem)
    }
    progress.value = ++count
    if (state !== 'running') break
  }
  const stopped = count < rows.length ? `Stopped after ${count} of ${rows.length}. ` : ''
  summary.textContent = failures === 0
    ? `${stopped}${count === 1 ? 'The code' : `All ${count} codes`} can be read`
    : `${stopped}${done.length} of ${count} codes can be read`
  progress.hidden = true
  download.hidden = done.length === 0
  download.textContent = `Download ${done.length === 1 ? '1 code' : `${done.length} codes`} (ZIP)`
  state = 'idle'
  start.textContent = 'Make and check codes'
  start.formNoValidate = false
}

/** Makes the file, opens that file as a picture, and has the picture read. Returns what is wrong, or null. */
async function makeAndCheck(row: Row, settings: Settings): Promise<string | null> {
  try {
    const blob = await ask('make', row.text, settings)
    const address = URL.createObjectURL(blob)
    addresses.push(address)
    const image = new Image()
    image.src = address
    await image.decode()
    const problem = await ask('check', pixelsOf(image), row.text)
    if (problem) return problem
    const name = `${row.name}.${settings.format}`
    done.push({ name, blob })
    showCode(image, name, row.name)
    return null
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}

function pixelsOf(image: HTMLImageElement): Picture {
  const { naturalWidth: width, naturalHeight: height } = image
  const context = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })!
  context.fillStyle = '#ffffff' // a see-through code is read as it looks on white
  context.fillRect(0, 0, width, height)
  context.drawImage(image, 0, 0)
  return { data: context.getImageData(0, 0, width, height).data as Picture['data'], width, height }
}

function clear() {
  for (const address of addresses) URL.revokeObjectURL(address)
  addresses = []
  done = []
  codes.replaceChildren()
  failed.hidden = true
  failed.querySelector('tbody')!.replaceChildren()
  download.hidden = true
  get('hint').hidden = true
}

function showFailure(row: Row, problem: string) {
  const line = document.createElement('tr')
  for (const text of [String(row.row), row.name, problem]) line.append(Object.assign(document.createElement('td'), { textContent: text }))
  failed.querySelector('tbody')!.append(line)
  failed.hidden = false
}

function showCode(image: HTMLImageElement, file: string, name: string) {
  image.alt = ''
  const link = Object.assign(document.createElement('a'), { href: image.src, download: file, title: `Download ${file}` })
  link.append(image, Object.assign(document.createElement('span'), { textContent: name }))
  const item = document.createElement('li')
  item.append(link)
  codes.append(item)
}

function say(error: unknown) {
  get('error').textContent = error instanceof Error ? error.message : String(error)
}

// --- What the person does ---

get('form').addEventListener('submit', (event) => {
  event.preventDefault()
  if (state === 'running') {
    state = 'stopping'
    stoppedAt = performance.now()
    return
  }
  // The second click of a double click on Stop must not start a new run.
  if (state === 'stopping' || performance.now() - stoppedAt < 500) return
  get('error').textContent = ''
  const value = (id: string) => get<HTMLInputElement>(id).value
  try {
    void run(readTable(table.value), {
      format: value('format') as Settings['format'],
      level: value('level') as Level,
      smallest: 1,
      largest: 40,
      scale: Number(value('scale')),
      dark: value('dark'),
      light: value('light'),
    })
  } catch (error) {
    clear() // codes of an older table must not look like the answer to this one
    summary.textContent = 'No codes yet'
    say(error)
  }
})

get('file').addEventListener('change', async (event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  get('error').textContent = ''
  try {
    if (file.size > MAX_FILE) throw new Error('The file is larger than 5 MB.')
    table.value = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
  } catch (error) {
    say(error instanceof TypeError ? 'The file is not in UTF-8. In Excel, save it as “CSV UTF-8”.' : error)
  }
  input.value = ''
})

download.addEventListener('click', async () => {
  download.disabled = true
  try {
    const address = URL.createObjectURL(await ask('zip', done))
    Object.assign(document.createElement('a'), { href: address, download: 'qr-codes.zip' }).click()
    setTimeout(() => URL.revokeObjectURL(address), 60_000)
  } catch (error) {
    say(error)
  }
  download.disabled = false
})
