import { expect, test, type Page } from '@playwright/test'
import { fill, start, summary, verdict, withBackground } from './tools'

/** The background alone: results and footer move while a batch runs. */
async function moves(page: Page) {
  await alone(page, true)
  const before = await page.screenshot()
  await page.waitForTimeout(500)
  const after = await page.screenshot()
  await alone(page, false)
  return !before.equals(after)
}

const alone = (page: Page, on: boolean) => page.evaluate((on) => {
  const sheet = new CSSStyleSheet()
  sheet.replaceSync('header, .hero, main, footer { opacity: 0 !important }')
  document.adoptedStyleSheets = on ? [sheet] : []
}, on)

/** Everything the browser complains about, also a file that the page's policy blocks. */
function complaints(page: Page) {
  const seen: string[] = []
  page.on('console', (message) => message.type() === 'error' && seen.push(message.text()))
  page.on('pageerror', (error) => seen.push(error.message))
  return seen
}

const hide = (page: Page, hidden: boolean) =>
  page.evaluate((value) => {
    Object.defineProperty(document, 'hidden', { configurable: true, value })
    document.dispatchEvent(new Event('visibilitychange'))
  }, hidden)

test.describe('background', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('it moves, stands still in a hidden tab and during a batch, and goes on after it', async ({ page }) => {
    await withBackground(page)
    await fill(page, 'name,text\n' + Array.from({ length: 500 }, (_, i) => `n${i},t${i}`).join('\n'))
    await expect.poll(() => moves(page)).toBe(true)

    await hide(page, true)
    expect(await moves(page)).toBe(false)
    await hide(page, false)
    expect(await moves(page)).toBe(true)

    await start(page).click()
    await expect(page.locator('#codes li').first()).toBeAttached()
    expect(await moves(page)).toBe(false)
    await hide(page, true)
    await hide(page, false)
    expect(await moves(page)).toBe(false)
    await page.getByRole('button', { name: 'Stop' }).click()
    await expect(summary(page)).toContainText(/^Stopped after/)
    expect(await moves(page)).toBe(true)
  })

  test('it follows the setting for reduced motion while the page is open', async ({ page }) => {
    await withBackground(page)
    await page.goto('/')
    await expect.poll(() => moves(page)).toBe(true)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    expect(await moves(page)).toBe(false)
    await makesACode(page)
    await hide(page, true)
    await hide(page, false)
    expect(await moves(page)).toBe(false)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    expect(await moves(page)).toBe(true)
  })

  test('with reduced motion it is a still picture, and the button starts it and is remembered', async ({ page }) => {
    await withBackground(page)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const button = page.getByRole('button', { name: 'Motion' })
    await expect(button).toHaveAttribute('aria-pressed', 'false')
    await expect(verdict(page)).toHaveText('The code can be read')
    const drawn = () => page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>('#background')!
      return canvas.width === innerWidth && canvas.style.width !== ''
    })
    await expect.poll(drawn).toBe(true)
    expect(await moves(page)).toBe(false)
    await alone(page, true)
    const still = await page.screenshot()
    const colours = await page.evaluate(async (shot) => {
      const image = await createImageBitmap(new Blob([Uint8Array.from(atob(shot), (char) => char.charCodeAt(0))]))
      const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!
      context.drawImage(image, 0, 0)
      const { data } = context.getImageData(0, 0, image.width, image.height)
      return data.filter((value, at) => at % 4 === 1 && value > 60).length
    }, still.toString('base64'))
    expect(colours).toBeGreaterThan(10_000) // the blocks of the code, the points alone have far fewer
    await alone(page, false)
    await page.getByLabel('Your text').fill('another text')
    await page.getByRole('button', { name: 'Make code' }).click()
    await expect(verdict(page)).toHaveText('The code can be read')
    await alone(page, true)
    await expect.poll(async () => still.equals(await page.screenshot())).toBe(false) // the new code took its place
    await alone(page, false)

    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    expect(await moves(page)).toBe(true)
    await page.reload()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(() => moves(page)).toBe(true)
    await button.click()
    expect(await moves(page)).toBe(false)
  })

  test('the page goes on when the graphics driver stops', async ({ page }) => {
    const seen = complaints(page)
    await withBackground(page)
    await page.goto('/')
    await expect.poll(() => moves(page)).toBe(true)
    await page.evaluate(() => {
      const context = document.querySelector<HTMLCanvasElement>('#background')!.getContext('webgl2')!
      context.getExtension('WEBGL_lose_context')!.loseContext()
    })
    await expect(page.locator('#background')).toBeHidden()
    await makesACode(page)
    expect(seen).toEqual([])
  })

  for (const reason of ['no WebGL', 'WebGL that would run on the processor'])
    test(`it is not even loaded with ${reason}`, async ({ page }) => {
      const seen = complaints(page)
      const files: string[] = []
      page.on('request', (request) => files.push(request.url()))
      await withBackground(page)
      await page.addInitScript((none) => {
          const original = HTMLCanvasElement.prototype.getContext as (type: string, options?: object) => RenderingContext | null
          HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, options?: object) {
            const refused = none || (options as WebGLContextAttributes)?.failIfMajorPerformanceCaveat
            return type.startsWith('webgl') && refused ? null : original.call(this, type, options)
          } as typeof HTMLCanvasElement.prototype.getContext
        }, reason === 'no WebGL')
      await page.goto('/')
      await makesACode(page)
      await page.waitForLoadState('networkidle')
      expect(files.join()).toContain('index-')
      expect(files.join()).not.toContain('background')
      expect(seen).toEqual([])
    })
})

test('the page goes on when the file of the background does not load', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await withBackground(page)
  await page.route('**/background-*.js', (route) => route.abort())
  const [failure] = await Promise.all([page.waitForEvent('requestfailed'), page.goto('/')])
  expect(failure.url()).toContain('background-')
  await makesACode(page)
  expect(errors).toEqual([])
})

test('small text outside the card keeps a contrast of 4.5 when a dot passes behind it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1600 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(verdict(page)).toHaveText('The code can be read')
  // As if the brightest dot (teal, opacity 0.6) were behind everything at once.
  const texts = await page.evaluate(() => {
    document.querySelector<HTMLElement>('#background')!.style.cssText = 'width: 100vw; height: 100vh; background: rgb(0 245 196 / 0.6)'
    const found: { text: string; colour: string; box: number[] }[] = []
    for (const area of document.querySelectorAll('header, .hero p, form, .output, footer')) {
      const walk = document.createTreeWalker(area, NodeFilter.SHOW_TEXT)
      while (walk.nextNode()) {
        const text = walk.currentNode.textContent!.trim()
        const range = document.createRange()
        range.selectNodeContents(walk.currentNode)
        const { x, y, width, height } = range.getBoundingClientRect()
        if (text && width && height) found.push({ text, colour: getComputedStyle(walk.currentNode.parentElement!).color, box: [x, y + scrollY, width, height].map(Math.round) })
      }
    }
    const hidden = new CSSStyleSheet()
    hidden.replaceSync('* { color: transparent !important }')
    document.adoptedStyleSheets = [hidden]
    return found
  })
  expect(texts.length).toBeGreaterThan(8)
  const shot = (await page.screenshot()).toString('base64')
  const weak = await page.evaluate(async ({ shot, texts }) => {
    const image = await createImageBitmap(new Blob([Uint8Array.from(atob(shot), (char) => char.charCodeAt(0))]))
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!
    context.drawImage(image, 0, 0)
    const light = (rgb: ArrayLike<number>) => [0.2126, 0.7152, 0.0722].reduce((sum, share, at) => {
      const part = rgb[at] / 255
      return sum + share * (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4)
    }, 0)
    return texts.map(({ text, colour, box: [x, y, width, height] }) => {
      const { data } = context.getImageData(x, y, width, height)
      const front = light(colour.match(/\d+/g)!.map(Number))
      let lowest = 21
      for (let at = 0; at < data.length; at += 4) {
        const ratio = (front + 0.05) / (light(data.subarray(at, at + 3)) + 0.05)
        lowest = Math.min(lowest, Math.max(ratio, 1 / ratio))
      }
      return { text, lowest }
    }).filter(({ lowest }) => lowest < 4.5)
  }, { shot, texts })
  expect(weak).toEqual([])
})

test('an error that comes during the entrance stays visible', async ({ page }) => {
  await page.goto('/')
  await expect(verdict(page)).toHaveText('The code can be read')
  await page.getByLabel('Your text').fill('')
  await page.goto('/icon.svg')
  await page.goBack()
  const error = page.locator('#text-error')
  await expect(error).toHaveText('Enter a text.')
  await page.waitForTimeout(1500)
  await expect(error).toHaveCSS('opacity', '1')
})

for (const width of [390, 1440, 2560])
  test(`the page uses the whole width at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const way of ['one', 'many']) {
      await page.goto(`/#${way}`)
      for (const part of ['header', '.hero', 'main', 'footer'])
        expect(await page.locator(part).evaluate((element) => element.getBoundingClientRect().width), part).toBe(width)
    }
  })

test('links to other pages open in a new tab, so that a batch is not lost', async ({ page }) => {
  await page.goto('/')
  const links = await page.locator('header > a, footer a').evaluateAll((all) => all.map((link) => [link.getAttribute('target'), link.getAttribute('rel')]))
  expect(links).toEqual(Array(4).fill(['_blank', 'noopener']))
})

async function makesACode(page: Page) {
  await page.getByLabel('Your text').fill('halo')
  await page.getByRole('button', { name: 'Make code' }).click()
  await expect(verdict(page)).toHaveText('The code can be read')
}

test('fonts and pictures come from the page itself, and its policy lets them in', async ({ page, baseURL }) => {
  const seen = complaints(page)
  const files: string[] = []
  page.on('request', (request) => files.push(request.url()))
  await withBackground(page)
  await page.goto('/')
  await expect.poll(() => files.join()).toContain('background')
  await page.evaluate(() => document.fonts.ready)
  const loaded = await page.evaluate(() => [...document.fonts].filter((font) => font.status === 'loaded').map((font) => `${font.family.replaceAll('"', '')} ${font.weight}`))
  expect(loaded.sort()).toEqual(['DM Mono 400', 'Syne 700', 'Syne 800'])
  expect(await page.evaluate(() => ['400 16px "DM Mono"', '700 16px Syne', '800 16px Syne'].every((font) => document.fonts.check(font)))).toBe(true)
  expect(files.filter((url) => !url.startsWith(baseURL!) && !url.startsWith(`blob:${baseURL}`))).toEqual([])
  expect(seen).toEqual([])
})

for (const way of ['One code', 'Many codes'])
  test(`${way}: from the top of the page to a downloaded file with the keyboard only`, async ({ page }) => {
    await page.goto('/')
    await expect(verdict(page)).toHaveText('The code can be read')
    // Tab until the wanted control has the focus. Every stop on the way must show it.
    const tabTo = async (role: 'link' | 'button', name: string) => {
      const goal = page.getByRole(role, { name })
      for (let stop = 0; stop < 30; stop++) {
        await page.keyboard.press('Tab')
        const outline = await page.evaluate(() => {
          const at = document.activeElement!
          const shown = [at, at.closest('label')].filter((element) => element !== null).map((element) => getComputedStyle(element))
          return shown.some((style) => style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2 && style.opacity !== '0')
        })
        expect(outline, `stop ${stop + 1} on the way to ${name}`).toBe(true)
        if (await goal.evaluate((element) => element === document.activeElement)) return
      }
      throw new Error(`${name} cannot be reached`)
    }
    await tabTo('link', way)
    await page.keyboard.press('Enter')
    await tabTo('button', way === 'One code' ? 'Make code' : 'Make and check codes')
    await page.keyboard.press('Enter')
    await expect(way === 'One code' ? verdict(page) : summary(page)).toHaveText(/can be read$/)
    await tabTo('button', way === 'One code' ? 'Download PNG' : 'Download 3 codes (ZIP)')
    const [download] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')])
    expect(download.suggestedFilename()).toBe(way === 'One code' ? 'ghiffqr.png' : 'qr-codes.zip')
  })

for (const width of [390, 1440])
  for (const way of ['one', 'many'])
    test(`${way}: nothing sticks out at ${width} px and every control is 44 px high`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      if (way === 'one') {
        await page.goto('/')
        await page.getByLabel('Your text').fill('a-very-long-text-without-spaces'.repeat(20))
        await page.getByRole('button', { name: 'Make code' }).click()
        await expect(verdict(page)).toHaveText('The code can be read')
      } else {
        await fill(page, `name,text\n${'a-very-long-name-without-spaces'.repeat(3)},halo\nb,\nc,1\nd,2\ne,3\nf,4\ng,5`)
        await start(page).click()
        await expect(summary(page)).toHaveText('6 of 7 codes can be read')
      }
      await page.getByLabel('Transparent background').check()
      await page.getByText('More settings').click()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      const low = await page.evaluate(() =>
        [...document.querySelectorAll('a, button, input, select, textarea, summary')]
          .map((control) => (control.matches('[type="checkbox"], [type="file"]') ? control.closest('label')! : control))
          .filter((control) => control.checkVisibility() && control.getBoundingClientRect().height < 44)
          .map((control) => `${control.textContent?.trim() || control.id}: ${control.getBoundingClientRect().height}`))
      expect(low).toEqual([])
      // An iPhone zooms in when a field with smaller text gets the focus.
      const small = await page.evaluate(() =>
        [...document.querySelectorAll('textarea, select, input[type="number"]')].filter((field) => parseFloat(getComputedStyle(field).fontSize) < 16).map((field) => field.id))
      if (width === 390) expect(small).toEqual([])
    })

test('the results have a heading, and the status is an element of its own', async ({ page }) => {
  await page.goto('/#many')
  await expect(page.getByRole('heading', { name: 'Results' })).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('No codes yet')
  await page.getByRole('link', { name: 'One code' }).click()
  await expect(page.getByRole('heading', { name: 'Preview' })).toBeVisible()
  await expect(verdict(page)).toHaveRole('status')
  await expect(verdict(page)).toHaveText('The code can be read')
})
