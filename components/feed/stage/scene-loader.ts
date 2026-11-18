// Lazy boundary to A's scene (the only path by which three.js reaches the home page).
// If the module is missing or throws while loading, the stage still works on the placeholder.
import type { CreateFeedScene, PaintCover } from '@/components/feed/contract'

import { createPlaceholderScene } from './placeholder-scene'

export type LoadedScene = { createFeedScene: CreateFeedScene; paintCover: PaintCover; placeholder: boolean }

export async function loadScene(): Promise<LoadedScene> {
  // B's painter, prepared (artwork + fonts); it still paints if artwork fails to load.
  const covers = await import('@/components/print/covers')
  await covers.prepareCovers().catch((error) => console.warn('[feed] cover artwork unavailable', error))
  const paintCover: PaintCover = covers.paintCover
  try {
    const sceneModule = await import('@/components/feed/scene/feed-scene')
    return { createFeedScene: sceneModule.createFeedScene, paintCover, placeholder: false }
  } catch (error) {
    console.warn('[feed] scene module unavailable; using the placeholder plate', error)
    return { createFeedScene: createPlaceholderScene, paintCover, placeholder: true }
  }
}
