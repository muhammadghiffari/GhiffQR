import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { strFromU8, unzipSync } from 'fflate'

const start = (page: Page) => page.getByRole('button', { name: 'Make and check codes' })
const summary = (page: Page) => page.locator('#summary')

async function fill(page: Page, table: string) {
  await page.goto('/')
  await page.getByLabel('Your table').fill(table)
}

async function zip(page: Page) {
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /^Download/ }).click()])
  return unzipSync(readFileSync(await download.path()))
}

test('the example gives a ZIP with a PNG for each row', async ({ page }) => {
  await page.goto('/')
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
  await page.getByLabel('Code', { exact: true }).fill('#dddddd')
  await start(page).click()
  await expect(page.locator('#failed')).toContainText('too alike')
  await expect(page.getByRole('button', { name: /^Download/ })).toBeHidden()
})

test('a CSV file from Excel can be opened, a wrong one is explained', async ({ page }) => {
  await page.goto('/')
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
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  const rows = Array.from({ length: 500 }, (_, i) => `code ${i + 1},https://example.com/table/${i + 1}?from=print`)
  await fill(page, ['name,text', ...rows].join('\n'))
  await page.evaluate(() => {
    const seen = ((window as unknown as { longest: number[] }).longest = [0])
    new PerformanceObserver((list) => list.getEntries().forEach((entry) => seen.push(entry.duration))).observe({ entryTypes: ['longtask'] })
  })
  await start(page).click()
  await expect(summary(page)).toHaveText('All 500 codes can be read', { timeout: 80_000 })
  const longest = await page.evaluate(() => Math.max(...(window as unknown as { longest: number[] }).longest))
  console.log(`longest block of the page: ${Math.round(longest)} ms`)
  expect(longest).toBeLessThan(200)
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

for (const width of [390, 1440])
  test(`nothing sticks out at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await fill(page, `name,text\n${'a-very-long-name-without-spaces'.repeat(3)},halo\nb,\nc,1\nd,2\ne,3\nf,4\ng,5`)
    await start(page).click()
    await expect(summary(page)).toHaveText('6 of 7 codes can be read')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/qr-${width}.png`, fullPage: true })
  })
