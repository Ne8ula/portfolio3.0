// Lazy boundary to A's scene (the only path by which three.js reaches the home page).
// If the module is missing or throws while loading, the stage still works on the placeholder.
import type { CreateFeedScene } from '@/components/feed/contract'

import { createPlaceholderScene } from './placeholder-scene'
import { setCoverPainter } from './tape'

export type LoadedScene = { createFeedScene: CreateFeedScene; placeholder: boolean }

export async function loadScene(): Promise<LoadedScene> {
  // B's painter, prepared (artwork + fonts); it still paints if artwork fails to load.
  const covers = await import('@/components/print/covers')
  await covers.prepareCovers().catch((error) => console.warn('[feed] cover artwork unavailable', error))
  setCoverPainter(covers.paintCover)
  // the two faces the tape is painted in, in case nothing on the page has asked for them yet
  const root = getComputedStyle(document.documentElement)
  await Promise.all([
    document.fonts.load(`900 100px ${root.getPropertyValue('--font-sans')}`),
    document.fonts.load(`500 20px ${root.getPropertyValue('--font-mono')}`),
  ]).catch(() => {})
  try {
    const sceneModule = await import('@/components/feed/scene/feed-scene')
    return { createFeedScene: sceneModule.createFeedScene, placeholder: false }
  } catch (error) {
    console.warn('[feed] scene module unavailable; using the placeholder plate', error)
    return { createFeedScene: createPlaceholderScene, placeholder: true }
  }
}
