import { PROFILE } from '@/lib/portfolio/profile'

export const ABOUT_PARAGRAPHS = PROFILE.about ?? [PROFILE.summary]
export const ABOUT_WORDS = ABOUT_PARAGRAPHS.join(' ').trim().split(/\s+/).length
export const ABOUT_OVER_BUDGET = ABOUT_WORDS > 90 || ABOUT_PARAGRAPHS.join(' ').length > 530 || ABOUT_PARAGRAPHS.length > 3

/** Greedy, ordered, whole-paragraph pages; heights include the paragraph gap. */
export function packAbout(heights: readonly number[], room: number) {
  const pages: number[][] = [[]]
  let used = 0
  heights.forEach((height, index) => {
    if (used && used + height > room + .5) { pages.push([]); used = 0 }
    pages[pages.length - 1].push(index)
    used += height
  })
  return pages
}

// shortcut: conservative server line estimate; remeasure when the approved copy or font changes.
export const ABOUT_STATIC_PAGES = packAbout(ABOUT_PARAGRAPHS.map(text => Math.ceil(text.length / 60) * 26 + 14), 294)

if (process.env.NODE_ENV === 'development' && ABOUT_OVER_BUDGET) {
  console.warn(`about: ${ABOUT_WORDS} words, ${ABOUT_STATIC_PAGES.length + 1} pages, over the one-page budget`)
}
