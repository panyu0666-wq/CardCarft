import { memo, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from 'react'
import Markdown, { type Components } from 'react-markdown'
import gfm from 'remark-gfm'
import highlight from 'rehype-highlight'
import {
  clamp, formats, logicalWidth, minFont, stickerIds, stickerInfo, themes,
  type Design, type Sticker, type StickerId,
} from './themes'

const markdownComponents: Components = {
  img: ({ alt }) => <span className="image-placeholder">▧ {alt || '外部图片'}</span>,
  a: ({ href, children }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>,
}
const Content = memo(function Content({ markdown }: { markdown: string }) {
  return <Markdown remarkPlugins={[gfm]} rehypePlugins={[highlight]} components={markdownComponents} skipHtml>
    {markdown || '# 未命名卡片'}
  </Markdown>
})

function constrainedPosition(sticker: Sticker, height: number) {
  const x = clamp(sticker.x, 0, logicalWidth - sticker.size)
  const y = clamp(sticker.y, 0, height - sticker.size)
  const left = sticker.corner.endsWith('l') ? x : logicalWidth - sticker.size - x
  const top = sticker.corner.startsWith('t') ? y : height - sticker.size - y
  return { left, top }
}

type Layout = { height: number; font: number; overflow: boolean }
export const initialLayout: Layout = { height: 720, font: 18, overflow: false }

export function Card({
  markdown, design, capture, onLayout, onMove,
}: {
  markdown: string
  design: Design
  capture: RefObject<HTMLElement | null>
  onLayout: (layout: Layout) => void
  onMove: (id: StickerId, position: Partial<Sticker>) => void
}) {
  const flow = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: StickerId; pointer: number; dx: number; dy: number } | null>(null)
  const [layout, setLayout] = useState(initialLayout)
  const theme = themes[design.theme]
  const palette = theme.palettes[design.palettes[design.theme]]
  const fixedHeight = formats[design.format].height
  const hasBottomSticker = stickerIds.some((id) => {
    const item = design.stickers[id]
    return item.enabled && item.corner.startsWith('b')
  })
  const bottomReserve = hasBottomSticker ? (fixedHeight ? 69 : 108) : 54

  useLayoutEffect(() => {
    const card = capture.current
    const element = flow.current
    if (!card || !element) return
    let cancelled = false
    function measure() {
      if (cancelled || !card || !element) return
      let font = design.font
      const available = fixedHeight ? fixedHeight - element.offsetTop - bottomReserve : Infinity
      card.style.setProperty('--card-font', font + 'px')
      while (element.offsetHeight > available && font > minFont) {
        font -= 1
        card.style.setProperty('--card-font', font + 'px')
      }
      const height = fixedHeight ?? Math.max(360, element.offsetTop + element.offsetHeight + bottomReserve)
      const overflow = fixedHeight !== null && element.offsetHeight > available
      const next = { height, font, overflow }
      setLayout((previous) => previous.height === height && previous.font === font && previous.overflow === overflow ? previous : next)
      onLayout(next)
    }
    measure()
    void document.fonts.ready.then(measure)
    return () => { cancelled = true }
  }, [markdown, design.font, design.theme, fixedHeight, bottomReserve, capture, onLayout])

  function startDrag(event: PointerEvent<HTMLButtonElement>, id: StickerId) {
    const card = capture.current
    if (!card || event.button !== 0) return
    const rect = card.getBoundingClientRect()
    const scale = rect.width / logicalWidth
    const { left, top } = constrainedPosition(design.stickers[id], layout.height)
    drag.current = { id, pointer: event.pointerId, dx: (event.clientX - rect.left) / scale - left, dy: (event.clientY - rect.top) / scale - top }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const card = capture.current
    const current = drag.current
    if (!card || !current || current.pointer !== event.pointerId) return
    const rect = card.getBoundingClientRect()
    const scale = rect.width / logicalWidth
    const { size } = design.stickers[current.id]
    const x = clamp(Math.round((event.clientX - rect.left) / scale - current.dx), 0, logicalWidth - size)
    const y = clamp(Math.round((event.clientY - rect.top) / scale - current.dy), 0, layout.height - size)
    const left = x + size / 2 <= logicalWidth / 2
    const top = y + size / 2 <= layout.height / 2
    onMove(current.id, {
      corner: top ? left ? 'tl' : 'tr' : left ? 'bl' : 'br',
      x: left ? x : logicalWidth - size - x,
      y: top ? y : layout.height - size - y,
    })
  }

  const style = {
    '--card-bg': palette.bg, '--card-ink': palette.ink, '--card-accent': palette.accent,
    '--card-soft': palette.soft, '--card-line': palette.line, '--card-font': layout.font + 'px',
    width: logicalWidth, height: layout.height,
  } as CSSProperties

  return <article className={`design-card theme-${design.theme}`} style={style} ref={capture} aria-label="知识卡片">
    <div className="card-ornament" aria-hidden="true"><i /><i /><i /></div>
    <div className="card-flow" ref={flow}><Content markdown={markdown} /></div>
    {stickerIds.map((id) => {
      const item = design.stickers[id]
      if (!item.enabled) return null
      const position = constrainedPosition(item, layout.height)
      return <img className="card-sticker" key={id} src={stickerInfo[id].url} alt={stickerInfo[id].name}
        draggable={false} style={{ ...position, width: item.size, height: item.size }} />
    })}
    {stickerIds.map((id) => {
      const item = design.stickers[id]
      if (!item.enabled) return null
      return <button className="sticker-handle" data-preview-only type="button" key={id}
        aria-label={`拖动${stickerInfo[id].name}`} title={`拖动${stickerInfo[id].name}`}
        style={{ ...constrainedPosition(item, layout.height), width: item.size, height: item.size }}
        onPointerDown={(event) => startDrag(event, id)} onPointerMove={moveDrag}
        onLostPointerCapture={() => { drag.current = null }}
        onKeyDown={(event) => {
          const shifts: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
          const shift = shifts[event.key]
          if (!shift) return
          event.preventDefault()
          const pos = constrainedPosition(item, layout.height)
          const x = clamp(pos.left + shift[0] * 4, 0, logicalWidth - item.size)
          const y = clamp(pos.top + shift[1] * 4, 0, layout.height - item.size)
          onMove(id, {
            x: item.corner.endsWith('l') ? x : logicalWidth - item.size - x,
            y: item.corner.startsWith('t') ? y : layout.height - item.size - y,
          })
        }} />
    })}
  </article>
}
