export const siteHref = (href: string) => href

/** Match the stage's desktop/WebGL gate without importing its renderer. */
export function canPlayRecords() {
  if (typeof window === 'undefined' || innerWidth < 768) return false
  // The list must not allocate GL; its chosen record's stage owns the actual probe.
  if (window.location?.pathname === '/projects') return true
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
