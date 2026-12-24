import { readTable, type Row } from './batch'
import type { Level, Picture } from './code'
import type { Jobs, Made, Settings } from './worker'
import CheckWorker from './worker?worker&inline'

const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const form = get<HTMLFormElement>('form')
const table = get<HTMLTextAreaElement>('table')
const transparent = get<HTMLInputElement>('transparent')
const start = get<HTMLButtonElement>('start')
const download = get<HTMLButtonElement>('download')
const progress = get<HTMLProgressElement>('progress')
const summary = get('summary')
const news = get('news')
const failed = get('failed')
const codes = get('codes')
const picture = get<HTMLImageElement>('picture')
const [savePng, saveSvg, copy] = document.querySelectorAll<HTMLButtonElement>('.actions button')

const MAX_FILE = 5_000_000
const BROKEN = 'This browser cannot run the check.'

// --- The worker, as functions that return promises ---

// Part of the page and not a file of its own: only then does the page's policy (no connections) hold for it too.
const worker = new CheckWorker()
const waiting = new Map<number, { resolve: (output: never) => void; reject: (error: Error) => void }>()
let last = 0
let broken = !('OffscreenCanvas' in window)

worker.onmessage = ({ data: { id, output, error } }) => {
  const call = waiting.get(id)!
  waiting.delete(id)
  if (error === undefined) call.resolve(output as never)
  else call.reject(new Error(error))
}
worker.onerror = () => {
  broken = true
  for (const call of waiting.values()) call.reject(new Error(BROKEN))
  waiting.clear()
}

function ask<J extends keyof Jobs>(job: J, ...input: Parameters<Jobs[J]>): ReturnType<Jobs[J]> {
  return new Promise((resolve, reject) => {
    if (broken) throw new Error(BROKEN) // it would never answer
    waiting.set(++last, { resolve, reject })
    // The pixels of a check are handed over: a copy blocks the page for large codes, and nothing here reads them again.
    worker.postMessage({ id: last, job, input }, job === 'check' ? [(input[0] as Picture).data.buffer] : [])
  }) as ReturnType<Jobs[J]>
}

// --- One picture, for both ways to work ---

/** Makes the file, opens that file as a picture, and has the picture read. Throws what is wrong. */
async function makeAndCheck(text: string, settings: Settings): Promise<Made> {
  const made = await ask('make', text, settings)
  const image = new Image()
  image.src = URL.createObjectURL(made.blob)
  try {
    await image.decode()
    const problem = await ask('check', pixelsOf(image), text)
    if (problem) throw new Error(problem)
    return made
  } finally {
    URL.revokeObjectURL(image.src)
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

function settings(format: Settings['format']): Settings {
  const value = (id: string) => get<HTMLInputElement>(id).value
  return {
    format,
    level: value('level') as Level,
    smallest: Number(value('smallest')),
    largest: Number(value('largest')),
    scale: Number(value('scale')),
    dark: value('dark'),
    light: transparent.checked ? null : value('light'),
  }
}

function save(blob: Blob, name: string) {
  const address = URL.createObjectURL(blob)
  Object.assign(document.createElement('a'), { href: address, download: name }).click()
  setTimeout(() => URL.revokeObjectURL(address), 60_000)
}

const reason = (error: unknown) => (error instanceof Error ? error.message : String(error))

// --- One code ---

let png: Blob
let svg: Blob
/** Goes up with every change and every try. An answer to an older number is dropped. */
let latest = 0

/** Only a picture that belongs to the form as it is now can be saved or copied. */
function tell(verdict: string, ready: boolean) {
  const line = get('verdict')
  if (line.textContent !== verdict) line.textContent = verdict // a screen reader reads every write aloud
  get('frame').classList.toggle('old', !ready)
  for (const button of [savePng, saveSvg, copy]) button.disabled = !ready
}

async function tryOne() {
  const text = get<HTMLTextAreaElement>('text').value.trim()
  if (!text) throw new Error('Enter a text.')
  const [asPng, asSvg] = await Promise.all([makeAndCheck(text, settings('png')), makeAndCheck(text, settings('svg'))])
  return { text, asPng, asSvg }
}

async function makeOne() {
  const mine = ++latest
  const problem = get('text-error')
  problem.textContent = ''
  tell('Checking the code', false)
  work(1)
  try {
    const { text, asPng, asSvg } = await tryOne()
    if (mine !== latest) return
    png = asPng.blob
    svg = asSvg.blob
    show(asPng, text)
    tell('The code can be read', true)
  } catch (error) {
    if (mine !== latest) return
    show(null)
    tell('No code', false)
    problem.textContent = reason(error)
  } finally {
    work(-1)
  }
}

/** Empties an error line that is no longer true. The same reason with another number stays, and is not read aloud again. */
function forget(line: HTMLElement, now: string) {
  const kind = (text: string) => text.replace(/\d+ (bytes|rows)|contrast [\d.]+/, '')
  if (kind(now) !== kind(line.textContent!)) line.textContent = ''
}

let looking = false

/** After a change: is the reason why there is no code still true? One try at a time, the last one for the form as it is. */
async function lookAgain() {
  const line = get('text-error')
  if (looking) return
  looking = true
  while (line.textContent && form.matches(':valid')) {
    const mine = latest
    const now = await tryOne().then(() => '', reason)
    if (mine !== latest) continue
    forget(line, now)
    break
  }
  looking = false
}

function show(made: Made | null, text = '') {
  URL.revokeObjectURL(picture.src)
  picture.hidden = !made
  const frame = get('frame')
  frame.classList.remove('made')
  const side = made && 17 + 4 * made.version
  const facts = made ? [made.version, `${side}×${side}`, made.level] : ['–', '–', '–']
  document.querySelectorAll('#facts dd').forEach((fact, at) => (fact.textContent = String(facts[at])))
  if (!made) return
  picture.src = URL.createObjectURL(made.blob)
  picture.alt = `QR code: ${text.slice(0, 100)}`
  void frame.offsetWidth // without this the scan line would run only the first time
  frame.classList.add('made')
}

savePng.addEventListener('click', () => save(png, 'ghiffqr.png'))
saveSvg.addEventListener('click', () => save(svg, 'ghiffqr.svg'))
copy.addEventListener('click', async () => {
  const mine = latest
  get('verdict').textContent = '' // otherwise a second "copied" is no change, and is not read aloud
  let result = 'The picture is copied'
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })])
  } catch {
    result = 'This browser did not allow the copy. Download the PNG instead.'
  }
  if (mine === latest) tell(result, true)
})

// --- Many codes ---

let done: { name: string; blob: Blob }[] = []
let state: 'idle' | 'running' | 'stopping' = 'idle'
let stoppedAt = -Infinity
/** How the last batch ended. Empty without one. */
let outcome = ''
/** The table or a setting is not as it was when the last batch started. */
let changed = false

function sumUp() {
  const text = outcome && changed ? `${outcome}. Made before the last change.` : outcome || 'No codes yet'
  if (summary.textContent === text) return
  summary.textContent = text
  if (news.textContent) news.textContent = `Many codes: ${text}`
}

async function run(rows: Row[], settings: Settings) {
  clear()
  changed = false
  state = 'running'
  work(1)
  nameButton()
  summary.textContent = `Checking ${rows.length === 1 ? '1 code' : `${rows.length} codes`}` // read aloud once, not for every code
  progress.value = 0
  progress.max = rows.length
  progress.hidden = false
  let count = 0
  let failures = 0
  for (const row of rows) {
    try {
      if (row.problem) throw new Error(row.problem)
      const { blob } = await makeAndCheck(row.text, settings)
      const name = `${row.name}.${settings.format}`
      done.push({ name, blob })
      showCode(blob, name, row.name)
    } catch (error) {
      failures++
      showFailure(row, reason(error))
    }
    progress.value = ++count
    if (state !== 'running') break
  }
  const stopped = count < rows.length ? `Stopped after ${count} of ${rows.length}. ` : ''
  outcome = failures === 0
    ? `${stopped}${count === 1 ? 'The code' : `All ${count} codes`} can be read`
    : `${stopped}${done.length} of ${count} codes can be read`
  sumUp()
  if (!many()) news.textContent = `Many codes: ${summary.textContent}`
  progress.hidden = true
  download.hidden = done.length === 0
  download.textContent = `Download ${done.length === 1 ? '1 code' : `${done.length} codes`} (ZIP)`
  state = 'idle'
  work(-1)
  nameButton()
}

function clear() {
  for (const link of codes.querySelectorAll('a')) URL.revokeObjectURL(link.href)
  done = []
  outcome = ''
  news.textContent = ''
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

function showCode(blob: Blob, file: string, name: string) {
  const address = URL.createObjectURL(blob)
  const link = Object.assign(document.createElement('a'), { href: address, download: file, title: `Download ${file}` })
  link.append(Object.assign(new Image(), { src: address, alt: '' }), Object.assign(document.createElement('span'), { textContent: name }))
  const item = document.createElement('li')
  item.append(link)
  codes.append(item)
}

function say(error: unknown) {
  get('error').textContent = reason(error)
}

function startOrStop() {
  if (state === 'running') {
    state = 'stopping'
    stoppedAt = performance.now()
    return
  }
  // The second click of a double click on Stop must not start a new run.
  if (state === 'stopping' || performance.now() - stoppedAt < 500) return
  get('error').textContent = ''
  try {
    void run(readTable(table.value), settings(get<HTMLSelectElement>('format').value as Settings['format']))
  } catch (error) {
    clear() // codes of an older table must not look like the answer to this one
    sumUp()
    say(error)
  }
}

get('file').addEventListener('change', async (event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  get('error').textContent = ''
  try {
    if (file.size > MAX_FILE) throw new Error('The file is larger than 5 MB.')
    table.value = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
    table.dispatchEvent(new Event('input', { bubbles: true })) // the same as typing it in
  } catch (error) {
    say(error instanceof TypeError ? 'The file is not in UTF-8. In Excel, save it as “CSV UTF-8”.' : error)
  }
  input.value = ''
})

download.addEventListener('click', async () => {
  download.disabled = true
  try {
    save(await ask('zip', done), 'qr-codes.zip')
  } catch (error) {
    say(error)
  }
  download.disabled = false
})

// --- The form and the two ways to work ---

const many = () => location.hash === '#many'

function nameButton() {
  const running = many() && state !== 'idle'
  start.textContent = running ? 'Stop' : many() ? 'Make and check codes' : 'Make code'
  form.noValidate = running // Stop must work whatever the settings say
}

function openWay() {
  document.body.dataset.way = many() ? 'many' : 'one'
  if (many()) news.textContent = ''
  for (const link of document.querySelectorAll('nav a'))
    link.setAttribute('aria-current', String(link.getAttribute('href') === (many() ? '#many' : '#one')))
  nameButton()
}

function setTransparent() {
  get<HTMLInputElement>('light').disabled = transparent.checked
  get('transparent-help').hidden = !transparent.checked
}

form.addEventListener('submit', (event) => {
  event.preventDefault()
  if (many()) startOrStop()
  else void makeOne()
})

form.addEventListener('keydown', (event) => {
  if (!event.ctrlKey || event.key !== 'Enter' || event.repeat) return
  event.preventDefault()
  if (!many() || state === 'idle') form.requestSubmit()
})

form.addEventListener('input', (event) => {
  const field = event.target as HTMLElement
  if (field.id === 'file') return // the table says when it has changed
  if (!field.closest('.one')) {
    changed = true
    if (state === 'idle') sumUp()
  }
  if (field === table && get('error').textContent) {
    let now = ''
    try {
      readTable(table.value)
    } catch (error) {
      now = reason(error)
    }
    forget(get('error'), now)
  }
  if (field.closest('.many')) return
  latest++
  tell(picture.hidden ? 'No code' : 'This code is old. Make a new one.', false)
  void lookAgain()
})

// The browser cannot point at a wrong number in closed settings.
form.addEventListener('invalid', (event) => {
  const closed = (event.target as HTMLElement).closest('details')
  if (closed) closed.open = true
}, true)

transparent.addEventListener('change', setTransparent)
addEventListener('hashchange', openWay)
openWay()

// --- The background ---

let background: { pause(): void; resume(): void } | undefined
let working = 0
const calm = matchMedia('(prefers-reduced-motion: reduce)')

/** The background stands still while codes are made, while nobody sees it and with reduced motion. */
function work(change: number) {
  working += change
  if (working > 0 || document.hidden || calm.matches) background?.pause()
  else background?.resume()
}

document.addEventListener('visibilitychange', () => work(0))
calm.addEventListener('change', () => work(0))

// After Back a browser fills in the form of the last visit without an event, now and then even after "load".
await new Promise((shown) => addEventListener('pageshow', shown, { once: true }))
setTransparent()
if (form.reportValidity()) await makeOne()
else tell('No code', false)

const canvas = get<HTMLCanvasElement>('background')
// three draws in the context that is asked for here.
const context = { alpha: true, antialias: true, failIfMajorPerformanceCaveat: true }
if (!calm.matches && canvas.getContext('webgl2', context)) {
  try {
    background = (await import('./background')).startBackground(canvas)
    work(0)
  } catch {
    // The background is only decoration: without its file the page is complete.
  }
}
