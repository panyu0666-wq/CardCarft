const localFamilies = new Set(['Geist Variable', 'Noto Sans SC Variable', 'IBM Plex Mono'])
const embedded = new Map<string, Promise<string>>()

function includesCharacter(range: string, codePoints: Set<number>) {
  if (!range) return true
  return range.split(',').some((part) => {
    const [start, end = start] = part.trim().slice(2).split('-')
    const low = parseInt(start.replaceAll('?', '0'), 16)
    const high = parseInt(end.replaceAll('?', 'f'), 16)
    return [...codePoints].some((code) => code >= low && code <= high)
  })
}

function embed(url: string) {
  if (url.startsWith('data:')) return Promise.resolve(url)
  const existing = embedded.get(url)
  if (existing) return existing
  const request = (async () => {
    const response = await fetch(url)
    if (!response.ok) throw new Error('本地字体加载失败，请刷新后重试。')
    const font = await response.blob()
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(new Error('本地字体读取失败。'))
      reader.readAsDataURL(font)
    })
  })().catch((error: unknown) => {
    embedded.delete(url)
    throw error
  })
  embedded.set(url, request)
  return request
}

export async function embedCardFonts(card: HTMLElement) {
  const codePoints = new Set(Array.from(card.textContent + '0•').map((character) => character.codePointAt(0)!))
  const fonts: Promise<string>[] = []
  for (const sheet of Array.from(document.styleSheets)) {
    for (const rule of Array.from(sheet.cssRules)) {
      if (!(rule instanceof CSSFontFaceRule)) continue
      const family = rule.style.getPropertyValue('font-family').replace(/["']/g, '')
      const range = rule.style.getPropertyValue('unicode-range')
      if (!localFamilies.has(family) || !includesCharacter(range, codePoints)) continue
      const src = rule.style.getPropertyValue('src').match(/url\(["']?([^"')]+)["']?\)/)?.[1]
      if (!src) continue
      const url = new URL(src, sheet.href ?? document.baseURI)
      if (url.origin !== location.origin && url.protocol !== 'data:') continue
      const weight = rule.style.getPropertyValue('font-weight') || '400'
      const style = rule.style.getPropertyValue('font-style') || 'normal'
      fonts.push(embed(url.href).then((data) =>
        `@font-face{font-family:"${family}";font-weight:${weight};font-style:${style};src:url("${data}")${range ? ';unicode-range:' + range : ''}}`))
    }
  }
  return (await Promise.all(fonts)).join('\n')
}
