import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { strFromU8, unzipSync } from 'fflate'
import { encode, pixels } from '../src/code'
import { fill, open, start, summary, verdict, withBackground } from './tools'

async function zip(page: Page) {
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /^Download/ }).click()])
  return unzipSync(readFileSync(await download.path()))
}

test('the example gives a ZIP with a PNG for each row', async ({ page }) => {
  await page.goto('/#many')
  await start(page).click()
  await expect(summary(page)).toHaveText('All 3 codes can be read')
  const files = await zip(page)
  expect(Object.keys(files)).toEqual(['menu.png', 'table 1.png', 'wifi.png'])
  for (const file of Object.values(files)) expect([...file.slice(1, 4)]).toEqual([80, 78, 71])
})

test('SVG files are read back too', async ({ page }) => {
  await fill(page, 'name,text\nkopi,"Kopi & teh – 50%, Jum’at 😀"')
  await page.getByLabel('Format').selectOption('svg')
  await start(page).click()
  await expect(summary(page)).toHaveText('The code can be read')
  expect(strFromU8((await zip(page))['kopi.svg'])).toMatch(/^<svg /)
})

test('codes that fail are listed with the reason and stay out of the ZIP', async ({ page }) => {
  await fill(page, `name,text\ngood,halo\nempty,\nlong,${'x'.repeat(3000)}\ncomma,a,b`)
  await start(page).click()
  await expect(summary(page)).toHaveText('1 of 4 codes can be read')
  await expect(page.locator('#failed tbody tr')).toHaveText([/3empty.*no text/, /4long.*too long.*3000 bytes/, /5comma.*3 columns/])
  expect(Object.keys(await zip(page))).toEqual(['good.png'])
})

test('weak colours make every code fail', async ({ page }) => {
  await fill(page, 'name,text\na,halo')
  await page.getByLabel('Code colour').fill('#dddddd')
  await start(page).click()
  await expect(page.locator('#failed')).toContainText('too alike')
  await expect(page.getByRole('button', { name: /^Download/ })).toBeHidden()
})

test('a CSV file from Excel can be opened, a wrong one is explained', async ({ page }) => {
  await page.goto('/#many')
  const file = page.getByLabel('Open a CSV file')
  await file.setInputFiles({ name: 'a.csv', mimeType: 'text/csv', buffer: Buffer.from('\uFEFFname;text\r\nmeja;Café, 1\r\n') })
  await start(page).click()
  await expect(summary(page)).toHaveText('The code can be read')
  await file.setInputFiles({ name: 'b.csv', mimeType: 'text/csv', buffer: Buffer.from('name,text\na,Caf\xe9', 'latin1') })
  await expect(page.getByRole('alert')).toContainText('CSV UTF-8')
  await page.getByLabel('Your table').fill('a,b')
  await start(page).click()
  await expect(page.getByRole('alert')).toHaveText('The first line must be name,text.')
})

test('500 codes: the page stays responsive, nothing leaves it, all of them arrive', async ({ page, baseURL }) => {
  test.setTimeout(240_000) // a slow GitHub computer must not fail this
  await withBackground(page)
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  const rows = Array.from({ length: 500 }, (_, i) => `code ${i + 1},https://example.com/table/${i + 1}?from=print`)
  await fill(page, ['name,text', ...rows].join('\n'))
  await expect.poll(() => requests.join()).toContain('/background-')
  await page.evaluate(() => {
    const seen = ((window as unknown as { longest: number[] }).longest = [0])
    new PerformanceObserver((list) => list.getEntries().forEach((entry) => seen.push(entry.duration))).observe({ entryTypes: ['longtask'] })
  })
  await start(page).click()
  await expect(summary(page)).toHaveText('All 500 codes can be read', { timeout: 200_000 })
  const longest = await page.evaluate(() => Math.max(...(window as unknown as { longest: number[] }).longest))
  expect(longest).toBeLessThan(process.env.CI ? 2000 : 200) // shared computers without a graphics card: up to 753 ms measured on a quiet one
  expect(Object.keys(await zip(page))).toHaveLength(500)
  expect(requests.filter((url) => !url.startsWith(baseURL!) && !url.startsWith(`blob:${baseURL}`))).toEqual([])
  expect(requests.join()).not.toContain('from=print')
})

test('a long run can be stopped and what is ready can be downloaded', async ({ page }) => {
  await fill(page, 'name,text\n' + Array.from({ length: 300 }, (_, i) => `n${i},t${i}`).join('\n'))
  await start(page).click()
  await expect(page.locator('#codes li').nth(4)).toBeAttached()
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(summary(page)).toContainText(/^Stopped after \d+ of 300/)
  await expect(start(page)).toBeVisible()
  expect(Object.keys(await zip(page)).length).toBeGreaterThanOrEqual(5)
})

test('every file in the ZIP says what its row says, with the chosen settings', async ({ page }) => {
  const rows = { satu: 'https://example.com/1', dua: 'Kopi dua', tiga: '3' }
  await fill(page, ['name,text', ...Object.entries(rows).map((row) => row.join())].join('\n'))
  await page.getByLabel('Pixels per square').fill('5')
  await page.getByLabel('Error correction').selectOption('H')
  await page.getByLabel('Code colour').fill('#003366')
  await page.getByLabel('Background colour').fill('#ffeecc')
  await start(page).click()
  await expect(summary(page)).toHaveText('All 3 codes can be read')
  const files = await zip(page)
  for (const [name, text] of Object.entries(rows)) {
    const { data, width, reads } = await open(page, files[`${name}.png`], 'image/png')
    expect(reads).toBe(text)
    expect(data.slice(0, 3)).toEqual([0xff, 0xee, 0xcc])
    expect(width).toBe(pixels(encode(text, 'H'), { scale: 5, dark: '#003366', light: '#ffeecc' }).width)
  }
})

test('a double click on Stop does not start a second run', async ({ page }) => {
  await fill(page, 'name,text\n' + Array.from({ length: 60 }, (_, i) => `n${i},t${i}`).join('\n'))
  await start(page).click()
  await expect(page.locator('#codes li').nth(4)).toBeAttached()
  await page.getByRole('button', { name: 'Stop' }).dblclick()
  await expect(summary(page)).toContainText(/^Stopped after \d+ of 60/)
  await page.waitForTimeout(700)
  const count = Number(/after (\d+) of/.exec((await summary(page).textContent())!)![1])
  expect(count).toBeLessThan(60)
  await expect(page.locator('#codes li')).toHaveCount(count)
  await expect(page.getByRole('button', { name: `Download ${count} codes (ZIP)` })).toBeVisible()
})

test('Stop also works while a setting is not valid', async ({ page }) => {
  await fill(page, 'name,text\n' + Array.from({ length: 200 }, (_, i) => `n${i},t${i}`).join('\n'))
  await start(page).click()
  await page.getByLabel('Pixels per square').fill('1')
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(summary(page)).toContainText(/^Stopped after \d+ of 200/)
})

test('neither the page nor its worker can open a connection', async ({ page, baseURL }) => {
  await page.goto('/')
  const reach = (url: string) => fetch(url).then(() => 'connected', () => 'blocked')
  expect(await page.evaluate(reach, baseURL!)).toBe('blocked')
  expect(await page.workers()[0].evaluate(reach, baseURL!)).toBe('blocked')
})

test('codes of the last table are gone when a new table is refused', async ({ page }) => {
  await fill(page, 'name,text\na,1')
  await start(page).click()
  await expect(summary(page)).toHaveText('The code can be read')
  await page.getByLabel('Your table').fill('wrong')
  await start(page).click()
  await expect(page.getByRole('alert')).toHaveText('The first line must be name,text.')
  await expect(page.getByRole('button', { name: /^Download/ })).toBeHidden()
  await expect(page.locator('#codes li')).toHaveCount(0)
  await expect(summary(page)).toHaveText('No codes yet')
})

const make = (page: Page) => page.getByRole('button', { name: 'Make code' })
const save = (page: Page, format: string) => page.getByRole('button', { name: `Download ${format}` })
const copy = (page: Page) => page.getByRole('button', { name: 'Copy' })

async function saved(page: Page, format: 'PNG' | 'SVG') {
  const [download] = await Promise.all([page.waitForEvent('download'), save(page, format).click()])
  expect(download.suggestedFilename()).toBe(`ghiffqr.${format.toLowerCase()}`)
  return open(page, readFileSync(await download.path()), format === 'PNG' ? 'image/png' : 'image/svg+xml')
}

test('one code: the page opens with a checked code, and Ctrl+Enter makes a new one', async ({ page }) => {
  await page.goto('/')
  await expect(verdict(page)).toHaveText('The code can be read')
  expect((await saved(page, 'PNG')).reads).toBe('https://github.com/muhammadghiffari')
  await page.getByLabel('Your text').fill('Kopi & teh – 50%, Jum’at 😀')
  await page.keyboard.press('Control+Enter')
  await expect(verdict(page)).toHaveText('The code can be read')
  expect((await saved(page, 'PNG')).reads).toBe('Kopi & teh – 50%, Jum’at 😀')
  expect((await saved(page, 'SVG')).reads).toBe('Kopi & teh – 50%, Jum’at 😀')
})

test('one code: version, size and error correction are those of the finished code', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Your text').fill('halo')
  await page.getByLabel('Error correction').selectOption('L')
  await page.getByText('More settings').click()
  await page.getByLabel('Smallest version').fill('3')
  await make(page).click()
  // Version 3 has so much room for four letters that the library raises the correction to H.
  await expect(page.locator('#facts dd')).toHaveText(['3', '29×29', 'H'])
})

test('one code: a changed form marks the picture as old, and it cannot be saved or copied', async ({ page }) => {
  await page.goto('/')
  const change = [
    () => page.getByLabel('Your text').fill('new'),
    () => page.getByLabel('Pixels per square').fill('5'),
    () => page.getByLabel('Code colour').fill('#003366'),
    () => page.getByLabel('Transparent background').check(),
  ]
  for (const step of change) {
    await expect(verdict(page)).toHaveText('The code can be read')
    await step()
    await expect(verdict(page)).toHaveText('This code is old. Make a new one.')
    for (const button of [save(page, 'PNG'), save(page, 'SVG'), copy(page)]) await expect(button).toBeDisabled()
    await make(page).click()
  }
  await expect(verdict(page)).toHaveText('The code can be read')
  await expect(copy(page)).toBeEnabled()
})

test('one code: no text, wrong versions and a text that is too long give a reason and no picture', async ({ page }) => {
  await page.goto('/')
  await expect(verdict(page)).toHaveText('The code can be read')
  const refused = async (reason: string) => {
    await make(page).click()
    await expect(page.getByRole('alert')).toHaveText(reason)
    await expect(page.locator('#picture')).toBeHidden()
    await expect(save(page, 'PNG')).toBeDisabled()
  }
  await page.getByLabel('Your text').fill('  ')
  await refused('Enter a text.')
  await page.getByLabel('Your text').fill('x'.repeat(3000))
  await refused('The text is too long for a QR code: 3000 bytes. Use a shorter text or less error correction.')
  await page.getByLabel('Your text').fill('halo')
  await page.getByText('More settings').click()
  await page.getByLabel('Smallest version').fill('10')
  await page.getByLabel('Largest version').fill('5')
  await refused('The smallest version is larger than the largest one.')
  await page.getByLabel('Largest version').fill('12')
  await make(page).click()
  await expect(verdict(page)).toHaveText('The code can be read')
  await expect(page.getByRole('alert')).toBeHidden()
})

test('versions outside 1 to 40 are refused, also when their settings are closed', async ({ page }) => {
  await page.goto('/')
  await expect(verdict(page)).toHaveText('The code can be read')
  const more = page.getByText('More settings')
  for (const wrong of ['0', '41', '2.5', '']) {
    await more.click()
    await page.getByLabel('Largest version').fill(wrong)
    await more.click()
    await expect(page.getByLabel('Largest version')).toBeHidden()
    await make(page).click()
    await expect(page.getByLabel('Largest version')).toBeFocused()
    await expect(save(page, 'PNG')).toBeDisabled()
    await more.click()
  }
})

test('Copy puts a picture on the clipboard that reads as the text', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/')
  await copy(page).click()
  await expect(verdict(page)).toHaveText('The picture is copied')
  // A screen reader reads what is written: the second press must write again.
  await page.evaluate(() => {
    const seen = ((window as unknown as { written: string[] }).written = [] as string[])
    new MutationObserver((list) => list.forEach((change) => change.addedNodes.forEach((node) => seen.push(node.textContent!))))
      .observe(document.querySelector('#verdict')!, { childList: true })
  })
  await copy(page).click()
  await expect.poll(() => page.evaluate(() => (window as unknown as { written: string[] }).written)).toEqual(['The picture is copied'])
  const bytes = await page.evaluate(async () => {
    const [item] = await navigator.clipboard.read()
    return [...new Uint8Array(await (await item.getType('image/png')).arrayBuffer())]
  })
  expect((await open(page, new Uint8Array(bytes), 'image/png')).reads).toBe('https://github.com/muhammadghiffari')
})

test('a clipboard that is refused or missing is explained, and the download still works', async ({ page }) => {
  await page.goto('/')
  for (const clipboard of ['refused', 'missing']) {
    await page.evaluate((kind) => {
      const write = () => Promise.reject(new DOMException('no', 'NotAllowedError'))
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: kind === 'refused' ? { write } : undefined })
    }, clipboard)
    await copy(page).click()
    await expect(verdict(page)).toHaveText('This browser did not allow the copy. Download the PNG instead.')
    expect((await saved(page, 'PNG')).reads).toBe('https://github.com/muhammadghiffari')
    await make(page).click()
    await expect(verdict(page)).toHaveText('The code can be read')
  }
})

test('transparent: one code and a batch pass the check and have no background', async ({ page }) => {
  await page.goto('/')
  const transparent = page.getByLabel('Transparent background')
  const warning = page.getByText('It cannot be read on a dark background')
  await expect(warning).toBeHidden()
  await transparent.check()
  await expect(warning).toBeVisible()
  await expect(transparent).toHaveAccessibleDescription(/cannot be read on a dark background/)
  await expect(page.getByLabel('Background colour')).toBeDisabled()
  await make(page).click()
  await expect(verdict(page)).toHaveText('The code can be read')
  for (const format of ['PNG', 'SVG'] as const) {
    const { data, reads } = await saved(page, format)
    expect(data[3]).toBe(0)
    expect(reads).toBe('https://github.com/muhammadghiffari')
  }

  await page.getByRole('link', { name: 'Many codes' }).click()
  for (const format of ['png', 'svg']) {
    await page.getByLabel('Format').selectOption(format)
    await start(page).click()
    await expect(summary(page)).toHaveText('All 3 codes can be read')
    const { data, reads } = await open(page, (await zip(page))[`menu.${format}`], format === 'png' ? 'image/png' : 'image/svg+xml')
    expect(data[3]).toBe(0)
    expect(reads).toBe('https://example.com/menu')
  }

  await transparent.uncheck()
  await expect(warning).toBeHidden()
  await expect(page.getByLabel('Background colour')).toBeEnabled()
})

test('transparent: a light code fails, because it is read on white', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Transparent background').check()
  await page.getByLabel('Code colour').fill('#dddddd')
  await make(page).click()
  await expect(page.getByRole('alert')).toContainText('too alike')
})

test('Ctrl+Enter starts a batch but does not stop it', async ({ page }) => {
  await fill(page, 'name,text\n' + Array.from({ length: 100 }, (_, i) => `n${i},t${i}`).join('\n'))
  await page.keyboard.press('Control+Enter')
  await expect(page.locator('#codes li').nth(2)).toBeAttached()
  await page.keyboard.press('Control+Enter')
  await expect(summary(page)).toHaveText('All 100 codes can be read', { timeout: 60_000 })
})

test('one code can be made while a batch runs', async ({ page }) => {
  await fill(page, 'name,text\n' + Array.from({ length: 150 }, (_, i) => `n${i},t${i}`).join('\n'))
  await start(page).click()
  await page.getByRole('link', { name: 'One code' }).click()
  await page.getByLabel('Your text').fill('halo')
  await make(page).click()
  await expect(verdict(page)).toHaveText('The code can be read')
  expect((await saved(page, 'PNG')).reads).toBe('halo')
  await page.getByRole('link', { name: 'Many codes' }).click()
  await expect(summary(page)).toHaveText('All 150 codes can be read', { timeout: 60_000 })
})

test('Back: picture, facts, warning and files belong to the form that the browser brings back', async ({ page }) => {
  await page.goto('/')
  await expect(verdict(page)).toHaveText('The code can be read')
  await page.getByLabel('Your text').fill('my own text')
  await page.getByLabel('Transparent background').check()
  await page.getByText('More settings').click()
  await page.getByLabel('Smallest version').fill('5')
  await page.goto('/licenses.txt')
  await page.goBack()
  await expect(page.getByLabel('Your text')).toHaveValue('my own text')
  await expect(page.getByLabel('Smallest version')).toHaveValue('5')
  await expect(page.locator('#facts dd').first()).toHaveText('5')
  await expect(page.locator('#picture')).toHaveAttribute('alt', 'QR code: my own text')
  await expect(page.getByText('It cannot be read on a dark background')).toBeVisible()
  await expect(page.getByLabel('Background colour')).toBeDisabled()
  for (const format of ['PNG', 'SVG'] as const) {
    const { data, reads } = await saved(page, format)
    expect(reads).toBe('my own text')
    expect(data[3]).toBe(0)
  }
})

test('Back: the form may come back as late as between load and pageshow', async ({ page }) => {
  // Edge does this in about one of three tries. Here it happens every time.
  await page.addInitScript(() => addEventListener('pageshow', () => {
    document.querySelector<HTMLTextAreaElement>('#text')!.value = 'came back late'
  }))
  await page.goto('/')
  await expect(page.locator('#picture')).toHaveAttribute('alt', 'QR code: came back late')
})

test('Back: a wrong number that comes back gives no code, and a batch does not start by itself', async ({ page }) => {
  await page.goto('/')
  await expect(verdict(page)).toHaveText('The code can be read')
  await page.getByText('More settings').click()
  await page.getByLabel('Largest version').fill('41')
  await page.goto('/licenses.txt')
  await page.goBack()
  await expect(page.getByLabel('Largest version')).toBeFocused()
  await expect(page.getByLabel('Largest version')).toHaveValue('41')
  await expect(verdict(page)).toHaveText('No code')
  await expect(page.locator('#facts dd')).toHaveText(['–', '–', '–'])
  await expect(save(page, 'PNG')).toBeDisabled()

  await fill(page, 'name,text\na,1')
  await page.getByLabel('Largest version').fill('40')
  await page.goto('/licenses.txt')
  await page.goBack()
  await expect(page.locator('#picture')).toHaveAttribute('alt', /^QR code/)
  await expect(summary(page)).toHaveText('No codes yet')
})

test('typing changes the status once, not with every letter', async ({ page }) => {
  await page.goto('/')
  await expect(verdict(page)).toHaveText('The code can be read')
  await page.evaluate(() => {
    const count = window as unknown as { writes: number }
    count.writes = 0
    new MutationObserver((list) => (count.writes += list.length)).observe(document.querySelector('#verdict')!, { childList: true, characterData: true, subtree: true })
  })
  await page.getByLabel('Your text').pressSequentially('twenty letters again')
  await expect(verdict(page)).toHaveText('This code is old. Make a new one.')
  expect(await page.evaluate(() => (window as unknown as { writes: number }).writes)).toBe(1)
})

test('an answer that comes after a change is dropped, a good one and a bad one', async ({ page }) => {
  await page.goto('/')
  await expect(verdict(page)).toHaveText('The code can be read')
  for (const text of ['late', 'x'.repeat(3000)]) {
    await page.getByLabel('Your text').fill(text)
    await page.evaluate(() => {
      document.querySelector<HTMLButtonElement>('#start')!.click()
      document.querySelector('#text')!.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await page.waitForTimeout(1000)
    await expect(verdict(page)).toHaveText('This code is old. Make a new one.')
    await expect(page.locator('#picture')).toHaveAttribute('alt', 'QR code: https://github.com/muhammadghiffari')
    await expect(page.getByRole('alert')).toBeHidden()
    await expect(save(page, 'PNG')).toBeDisabled()
  }
})

test('a worker that cannot start is explained at every try', async ({ page }) => {
  await page.addInitScript(() => {
    const Original = Worker
    window.Worker = class extends Original {
      constructor() {
        super('/blocked.js')
      }
    }
  })
  await page.goto('/')
  for (let attempt = 0; attempt < 2; attempt++) {
    await expect(page.getByRole('alert')).toHaveText('This browser cannot run the check.')
    await expect(verdict(page)).toHaveText('No code')
    await make(page).click()
  }
})

test('a browser without OffscreenCanvas is told so', async ({ page }) => {
  await page.addInitScript(() => Reflect.deleteProperty(window, 'OffscreenCanvas'))
  await page.goto('/')
  await expect(page.getByRole('alert')).toHaveText('This browser cannot run the check.')
  await expect(verdict(page)).toHaveText('No code')
})

test('codes from before a change stay, and the status says so', async ({ page }) => {
  await fill(page, 'name,text\na,1\nb,')
  await start(page).click()
  await expect(summary(page)).toHaveText('1 of 2 codes can be read')
  const old = '1 of 2 codes can be read. Made before the last change.'
  const change = [
    () => page.getByLabel('Your table').fill('name,text\na,1\nc,'),
    () => page.getByLabel('Format').selectOption('svg'),
    () => page.getByLabel('Code colour').fill('#003366'),
    () => page.getByLabel('Open a CSV file').setInputFiles({ name: 'a.csv', mimeType: 'text/csv', buffer: Buffer.from('name,text\na,1\nd,') }),
  ]
  for (const step of change) {
    await step()
    await expect(summary(page)).toHaveText(old)
    expect(Object.keys(await zip(page))).toHaveLength(1)
    await start(page).click()
    await expect(summary(page)).toHaveText('1 of 2 codes can be read')
  }
  // The text for one code has nothing to do with the table.
  await page.getByRole('link', { name: 'One code' }).click()
  await page.getByLabel('Your text').fill('other')
  await page.getByRole('link', { name: 'Many codes' }).click()
  await expect(summary(page)).toHaveText('1 of 2 codes can be read')
})

test('a change while a batch runs is mentioned when it ends', async ({ page }) => {
  await fill(page, 'name,text\n' + Array.from({ length: 60 }, (_, i) => `n${i},t${i}`).join('\n'))
  await start(page).click()
  await page.getByLabel('Pixels per square').fill('5')
  await expect(summary(page)).toHaveText('All 60 codes can be read. Made before the last change.', { timeout: 60_000 })
})

test('a change is also mentioned where one code is open', async ({ page }) => {
  await fill(page, 'name,text\n' + Array.from({ length: 60 }, (_, i) => `n${i},t${i}`).join('\n'))
  const news = page.locator('#news')
  for (const when of ['after the run', 'during the run']) {
    await start(page).click()
    await page.getByRole('link', { name: 'One code' }).click()
    if (when === 'after the run') await expect(news).toHaveText('Many codes: All 60 codes can be read', { timeout: 60_000 })
    await page.getByLabel('Code colour').fill(when === 'after the run' ? '#003366' : '#000000')
    await expect(news).toHaveText('Many codes: All 60 codes can be read. Made before the last change.', { timeout: 60_000 })
    await page.getByRole('link', { name: 'Many codes' }).click()
  }
})

test('a batch that ends while one code is open is announced there', async ({ page }) => {
  await fill(page, 'name,text\n' + Array.from({ length: 60 }, (_, i) => `n${i},t${i}`).join('\n'))
  await start(page).click()
  await page.getByRole('link', { name: 'One code' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Many codes: All 60 codes can be read' })).toBeVisible({ timeout: 60_000 })
  await page.getByRole('link', { name: 'Many codes' }).click()
  await expect(page.getByRole('status')).toHaveCount(1) // the page changes a moment after the click
  await expect(page.getByRole('status')).toHaveText('All 60 codes can be read')
  await page.getByRole('link', { name: 'One code' }).click()
  await expect(page.getByText('Many codes: All')).toBeHidden()
})

test('pixels are handed over to the worker, not copied: one code, transparent, a stopped batch and the next one', async ({ page }) => {
  await page.addInitScript(() => {
    const left = ((window as unknown as { left: number[] }).left = [] as number[])
    const original = Worker.prototype.postMessage
    Worker.prototype.postMessage = function (this: Worker, ...sent: unknown[]) {
      original.apply(this, sent as Parameters<typeof original>)
      const { job, input } = sent[0] as { job: string; input: [{ data: Uint8ClampedArray }] }
      if (job === 'check') left.push(input[0].data.length)
    }
  })
  const left = () => page.evaluate(() => (window as unknown as { left: number[] }).left.splice(0))
  await page.goto('/')
  await expect(verdict(page)).toHaveText('The code can be read')
  expect(await left()).toEqual([0, 0]) // PNG and SVG
  await page.getByLabel('Transparent background').check()
  await make(page).click()
  await expect(verdict(page)).toHaveText('The code can be read')
  expect(await left()).toEqual([0, 0])

  await page.getByRole('link', { name: 'Many codes' }).click()
  await page.getByLabel('Your table').fill('name,text\n' + Array.from({ length: 200 }, (_, i) => `n${i},t${i}`).join('\n'))
  await start(page).click()
  await expect(page.locator('#codes li').nth(4)).toBeAttached()
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(summary(page)).toContainText(/^Stopped after/)
  const count = await page.locator('#codes li').count()
  expect(Object.keys(await zip(page))).toHaveLength(count)
  expect(await left()).toEqual(Array(count).fill(0))
  await page.waitForTimeout(500) // after Stop, clicks do not count for so long
  await page.getByLabel('Your table').fill('name,text\na,1\nb,2')
  await start(page).click()
  await expect(summary(page)).toHaveText('All 2 codes can be read')
  expect(await left()).toEqual([0, 0])
  expect(Object.keys(await zip(page))).toEqual(['a.png', 'b.png'])
})

test('one code: the reason goes away when it is corrected, and stays while it is true', async ({ page }) => {
  await page.goto('/')
  await expect(verdict(page)).toHaveText('The code can be read')
  const text = page.getByLabel('Your text')
  const reason = page.locator('#text-error')
  const stays = async (expected: string) => {
    await page.waitForTimeout(500)
    await expect(reason).toHaveText(expected)
  }

  await text.fill('')
  await make(page).click()
  await expect(reason).toHaveText('Enter a text.')
  await page.getByLabel('Pixels per square').fill('5')
  await text.fill('  ')
  await stays('Enter a text.')
  await text.fill('halo')
  await expect(reason).toHaveText('')
  await expect(verdict(page)).toHaveText('No code') // it is not made before the button is pressed

  await page.getByLabel('Code colour').fill('#dddddd')
  await make(page).click()
  await expect(reason).toContainText('too alike')
  const alike = (await reason.textContent())!
  await text.fill('other')
  await page.getByLabel('Code colour').fill('#cccccc')
  await stays(alike)
  await page.getByLabel('Code colour').fill('#000000')
  await expect(reason).toHaveText('')

  await text.fill('x'.repeat(3000))
  await make(page).click()
  await expect(reason).toContainText('3000 bytes')
  await text.press('Backspace')
  await stays('The text is too long for a QR code: 3000 bytes. Use a shorter text or less error correction.')
  await text.fill('halo')
  await expect(reason).toHaveText('')
})

test('many codes: the reason goes away when the table is corrected, and stays while it is true', async ({ page }) => {
  await fill(page, 'a,1')
  await start(page).click()
  const reason = page.getByRole('alert')
  await expect(reason).toHaveText('The first line must be name,text.')
  await page.getByLabel('Code colour').fill('#003366')
  await page.getByLabel('Your table').fill('a,1\nb,2')
  await expect(reason).toHaveText('The first line must be name,text.')
  await page.getByLabel('Your table').fill('name,text\na,1')
  await expect(page.locator('#error')).toHaveText('')
})

test('what the README says about a text: ends are trimmed and Windows line breaks become plain ones', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Your text').fill('\n  two  spaces \n')
  await make(page).click()
  await expect(page.locator('#picture')).toHaveAttribute('alt', 'QR code: two  spaces')
  expect((await saved(page, 'PNG')).reads).toBe('two  spaces')
  await page.getByRole('link', { name: 'Many codes' }).click()
  await page.getByLabel('Open a CSV file').setInputFiles({ name: 'a.csv', mimeType: 'text/csv', buffer: Buffer.from('name,text\r\na,"one\r\ntwo "\r\n') })
  await expect(page.getByLabel('Your table')).toHaveValue(/one/)
  await start(page).click()
  await expect(summary(page)).toHaveText('The code can be read')
  expect((await open(page, (await zip(page))['a.png'], 'image/png')).reads).toBe('one\ntwo ')
})
