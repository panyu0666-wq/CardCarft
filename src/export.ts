import { toCanvas } from 'html-to-image'
import { embedCardFonts } from './exportFonts'
import { logicalWidth } from './themes'

export async function renderPng(card: HTMLElement): Promise<Blob> {
  const stickers = Array.from(card.querySelectorAll<HTMLImageElement>('.card-sticker'))
  await Promise.all([document.fonts.ready, ...stickers.map((image) => image.decode())])
  const height = card.offsetHeight
  if (height * 2 > 16000) {
    throw new Error('长图超出 2 倍导出尺寸，请缩短内容后重试。')
  }
  const canvas = await toCanvas(card, {
    width: logicalWidth,
    height,
    pixelRatio: 2,
    skipAutoScale: true,
    fontEmbedCSS: await embedCardFonts(card),
    filter: (node) => !(node instanceof HTMLElement && node.matches('[data-preview-only], .card-sticker')),
    style: { margin: '0', transform: 'none' },
  })
  // WebKit can omit images inside SVG foreignObject. Composite local PNGs onto the rasterized card.
  const context = canvas.getContext('2d')
  if (!context) throw new Error('当前浏览器未能生成 PNG，请重试。')
  context.save()
  context.scale(2, 2)
  const style = getComputedStyle(card)
  const corners = [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius]
  context.beginPath()
  context.roundRect(0, 0, logicalWidth, height, corners.map((radius) => parseFloat(radius) || 0))
  context.clip()
  for (const image of stickers) {
    context.drawImage(image, image.offsetLeft + card.clientLeft, image.offsetTop + card.clientTop, image.width, image.height)
  }
  context.restore()
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('当前浏览器未能生成 PNG，请重试。')), 'image/png')
  })
}

export function downloadPng(blob: Blob, markdown: string) {
  const title = markdown.match(/^#\s+(.+)$/m)?.[1]?.trim().replace(/[<>:"/\\|?*\u0000-\u001f]/g, '') || 'CardCarft'
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = title.slice(0, 80) + '.png'
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 30000)
}
