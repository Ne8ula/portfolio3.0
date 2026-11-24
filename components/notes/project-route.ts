/** Match the stage's desktop/WebGL gate without importing its renderer. */
export function canPlayRecords() {
  if (typeof window === 'undefined' || innerWidth < 768) return false
  try {
    const context = document.createElement('canvas').getContext('webgl2')
    if (!context) return false
    context.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch { return false }
}

export function projectHref(slug: string) {
  return canPlayRecords() ? `/?record=${slug}` : `/projects/${slug}`
}
