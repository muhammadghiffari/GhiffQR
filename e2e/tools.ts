import type { Page } from '@playwright/test'
import jsQR from 'jsqr'

export const start = (page: Page) => page.getByRole('button', { name: 'Make and check codes' })
export const summary = (page: Page) => page.locator('#summary')
export const verdict = (page: Page) => page.locator('#verdict')

export async function fill(page: Page, table: string) {
  await page.goto('/#many')
  await page.getByLabel('Your table').fill(table)
}

/** Headless browsers draw on the processor, where the page leaves its background out. This lets it draw there too. */
export function withBackground(page: Page) {
  return page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext as (type: string, options?: object) => RenderingContext | null
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, options?: object) {
      return original.call(this, type, { ...options, failIfMajorPerformanceCaveat: false })
    } as typeof HTMLCanvasElement.prototype.getContext
  })
}

/** Opens a finished file as a picture, and reads it as it looks on white. */
export async function open(page: Page, bytes: Uint8Array, type: string) {
  const picture = await page.evaluate(async ([bytes, type]) => {
    const image = new Image()
    image.src = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type }))
    await image.decode()
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!
    context.drawImage(image, 0, 0)
    return { data: [...context.getImageData(0, 0, image.width, image.height).data], width: image.width, height: image.height }
  }, [[...bytes], type] as [number[], string])
  const { data, width, height } = picture
  const onWhite = data.map((value, at) => (at % 4 === 3 ? 255 : value + ((255 - value) * (255 - data[at - (at % 4) + 3])) / 255))
  return { ...picture, reads: jsQR(new Uint8ClampedArray(onWhite), width, height)?.data }
}
