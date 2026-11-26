import { createHash } from 'node:crypto'
import { vi } from 'vitest'

/** Vector call recorder. The browser capture proves actual pixels and font rendering. */
export function recordingCanvas() {
  const calls: unknown[][] = []
  const lettering: {text: string; x: number; y: number; width?: number; height: number}[] = []
  let nextCanvas = 0
  class ImageStandIn {
    readonly width = 256
    readonly height = 192
    source = ''
    onload?: () => void
    onerror?: () => void
    set src(src: string) {
      this.source = src
      queueMicrotask(() => src.includes('missing') ? this.onerror?.() : this.onload?.())
    }
  }
  function newCanvas() {
    const canvas = {id: ++nextCanvas, width: 0, height: 0, style: {}, getContext: () => ctx}
    const state: Record<string, unknown> = {canvas, font: '10px fixture'}
    const height = () => Number(/([\d.]+)px/.exec(String(state.font))?.[1] ?? 10)
    const ctx: CanvasRenderingContext2D = new Proxy(state, {
      get(target, key: string) {
        if (key in target) return target[key]
        if (key === 'measureText') return (s: string) => ({
          width: s.length * height() * .55,
          actualBoundingBoxAscent: 0,
          actualBoundingBoxDescent: height() * .8,
        })
        if (key === 'getImageData' || key === 'createImageData') return (...args: number[]) => {
          const [width, height] = args.slice(-2)
          return {width, height, data: new Uint8ClampedArray(width * height * 4)}
        }
        return (...args: unknown[]) => {
          const normalized = args.map(value => {
            if (value instanceof ImageStandIn) return value.source
            if (value && typeof value === 'object') {
              if ('data' in value && value.data instanceof Uint8ClampedArray) return createHash('sha256').update(value.data).digest('hex')
              if ('id' in value) return value.id
            }
            return value
          })
          calls.push([canvas.id, key, ...normalized])
          if (key === 'fillText') {
            const [text,x,y,width] = args as [string,number,number,number?]
            lettering.push({text,x,y,width,height:height()})
          }
        }
      },
      set(target, key: string, value) {
        calls.push([canvas.id, key, value])
        target[key] = value
        return true
      },
    }) as unknown as CanvasRenderingContext2D
    return canvas
  }
  vi.stubGlobal('Image', ImageStandIn)
  vi.stubGlobal('document', {documentElement: {}, fonts: {ready: Promise.resolve()}, createElement: newCanvas})
  vi.stubGlobal('getComputedStyle', () => ({getPropertyValue: () => 'Fixture Sans'}))
  return {
    ctx: newCanvas().getContext(),
    calls,
    lettering,
    digest: () => createHash('sha256').update(JSON.stringify(calls)).digest('hex'),
  }
}
