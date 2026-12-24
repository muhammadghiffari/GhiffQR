/** The slow work, away from the page so that it stays responsive. */

import { zipSync } from 'fflate'
import { check } from './check'
import { encode, LEVELS, pixels, svg, type Level, type Look, type Picture } from './code'

export interface Settings extends Look {
  format: 'png' | 'svg'
  level: Level
  smallest: number
  largest: number
}

export interface Made {
  blob: Blob
  version: number
  /** Can be higher than the one asked for: the library uses the room that is left. */
  level: Level
}

const jobs = {
  async make(text: string, settings: Settings): Promise<Made> {
    const code = encode(text, settings.level, settings.smallest, settings.largest)
    const level = (Object.keys(LEVELS) as Level[]).find((key) => LEVELS[key] === code.errorCorrectionLevel)!
    const facts = { version: code.version, level }
    if (settings.format === 'svg') return { ...facts, blob: new Blob([svg(code, settings)], { type: 'image/svg+xml' }) }
    const { data, width, height } = pixels(code, settings)
    const canvas = new OffscreenCanvas(width, height)
    canvas.getContext('2d')!.putImageData(new ImageData(data, width, height), 0, 0)
    return { ...facts, blob: await canvas.convertToBlob({ type: 'image/png' }) }
  },

  async check(picture: Picture, text: string): Promise<string | null> {
    return check(picture, text)
  },

  async zip(files: { name: string; blob: Blob }[]): Promise<Blob> {
    const contents: Record<string, Uint8Array> = {}
    for (const { name, blob } of files) contents[name] = new Uint8Array(await blob.arrayBuffer())
    return new Blob([zipSync(contents)], { type: 'application/zip' })
  },
}
export type Jobs = typeof jobs

self.onmessage = async ({ data: { id, job, input } }) => {
  try {
    self.postMessage({ id, output: await (jobs[job as keyof Jobs] as (...input: unknown[]) => unknown)(...input) })
  } catch (error) {
    self.postMessage({ id, error: error instanceof Error ? error.message : String(error) })
  }
}
