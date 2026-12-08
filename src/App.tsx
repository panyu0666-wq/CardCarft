import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowDownToLine, Check, ChevronDown, Copy, Eye, FileCode2, Layers2, LayoutTemplate,
  Palette, Ratio, Sticker as StickerIcon, Type, X, PanelTop, Coffee, ScanFace,
} from 'lucide-react'
import { Editor } from './Editor'
import { Card, initialLayout } from './Card'
import { downloadPng, renderPng } from './export'
import { presets } from './presets'
import {
  corners, formatIds, formats, logicalWidth, maxFont, minFont, restoreDesign,
  stickerIds, stickerInfo, themeIds, themes, type Corner, type Design, type Sticker, type StickerId,
} from './themes'

const storageKey = 'cardcarft-draft-v1'
const mobileQuery = '(max-width: 600px)'
const cornerNames: Record<Corner, string> = { tl: '左上', tr: '右上', bl: '左下', br: '右下' }
const presetIcons = [Layers2, Type, LayoutTemplate, FileCode2]
type Draft = { markdown: string; design: Design }
type Notice = { kind: 'ok' | 'error'; text: string; fallback?: { blob: Blob; markdown: string } }

function loadDraft(): Draft {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as Partial<Draft> | null
    return {
      markdown: typeof value?.markdown === 'string' ? value.markdown : presets[0].markdown,
      design: restoreDesign(value?.design),
    }
  } catch {
    return { markdown: presets[0].markdown, design: restoreDesign() }
  }
}

function PresetPicker({ markdown, onSelect }: { markdown: string; onSelect: (markdown: string) => void }) {
  const active = presets.find((preset) => preset.markdown === markdown)
  const [open, setOpen] = useState(false)
  const wrapper = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    function dismiss(event: PointerEvent) {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false)
    }
    function close(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
      trigger.current?.focus()
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  return <div className="preset-picker" ref={wrapper}>
    <button type="button" className="preset-trigger" ref={trigger} aria-expanded={open} aria-controls="presets"
      onClick={() => setOpen(!open)} aria-label={`内容预设 · ${active?.name ?? '自定义 Markdown'}`}>
      <span className="preset-icon"><Layers2 size={17} /></span>
      <span className="preset-text"><small>内容预设</small><strong>{active?.name ?? '自定义 Markdown'}</strong></span>
      <ChevronDown size={15} className={open ? 'rotate-180' : ''} />
    </button>
    {open && <div className="preset-options" id="presets" aria-label="可用预设">
      {presets.map((preset, index) => {
        const Icon = presetIcons[index]
        return <button type="button" key={preset.id} className="preset-option"
          onClick={() => { onSelect(preset.markdown); setOpen(false); trigger.current?.focus() }}>
          <Icon size={17} />
          <span><strong>{preset.name}</strong><small>{preset.category}</small></span>
          {preset.id === active?.id && <Check size={15} />}
        </button>
      })}
    </div>}
  </div>
}

function Settings({ design, onChange, onSticker, showAssets }: {
  design: Design
  onChange: (value: Partial<Design>) => void
  onSticker: (id: StickerId, value: Partial<Sticker>) => void
  showAssets: boolean
}) {
  const [selectedSticker, setSelectedSticker] = useState<StickerId>('panda')
  const sticker = design.stickers[selectedSticker]
  const palette = themes[design.theme].palettes

  return <aside className="settings panel" aria-label="卡片样式">
    <div className="panel-title"><Palette size={17} /><h2>卡片样式</h2></div>
    <div className="settings-body">
      <fieldset className="settings-group">
        <legend><LayoutTemplate size={14} />风格模板</legend>
        <div className="template-grid">
          {themeIds.map((theme) => <button type="button" key={theme}
            aria-pressed={theme === design.theme} className={`template-button template-${theme}`}
            onClick={() => onChange({ theme })}>
            <span className="template-demo" aria-hidden="true"><i /><i /><i /></span>
            <span>{themes[theme].name}</span>
            {theme === design.theme && <span className="template-selected"><Check size={10} strokeWidth={3} /></span>}
          </button>)}
        </div>
      </fieldset>
      <fieldset className="settings-group palette-group">
        <legend><Palette size={14} />专属配色</legend>
        <div className="palette-buttons">
          {palette.map((item, index) => <button key={item.name} type="button" title={item.name}
            aria-label={item.name} aria-pressed={design.palettes[design.theme] === index} className="swatch"
            onClick={() => onChange({ palettes: { ...design.palettes, [design.theme]: index } })}>
            <span style={{ background: `linear-gradient(135deg, ${item.accent} 0 50%, ${item.soft} 50% 100%)` }} />
          </button>)}
          <span className="palette-name">{palette[design.palettes[design.theme]].name}</span>
        </div>
      </fieldset>
      <fieldset className="settings-group">
        <legend><Ratio size={14} />画幅</legend>
        <div className="format-buttons">
          {formatIds.map((id) => <button type="button" key={id} aria-pressed={design.format === id}
            className="format-button" onClick={() => onChange({ format: id })}>
            <strong>{formats[id].ratio}</strong><small>{formats[id].label}</small>
          </button>)}
        </div>
      </fieldset>
      <fieldset className="settings-group">
        <legend><Type size={14} />正文字号</legend>
        <div className="range-row">
          <input type="range" min={minFont} max={maxFont} value={design.font} aria-label="正文字号"
            onChange={(event) => onChange({ font: event.target.valueAsNumber })} />
          <output>{design.font} px</output>
        </div>
      </fieldset>
      <fieldset className="settings-group sticker-group" disabled={!showAssets}>
        <legend><StickerIcon size={14} />卡通贴纸</legend>
        {showAssets ? <>
          <div className="sticker-choices">
            {stickerIds.map((id) => <button type="button" key={id} className="sticker-choice"
              aria-pressed={id === selectedSticker} aria-label={stickerInfo[id].name} onClick={() => setSelectedSticker(id)}>
              <img src={stickerInfo[id].url} alt="" />
              <span>{id === 'coffee' ? '极客咖啡' : '小熊猫'}</span>
              {design.stickers[id].enabled && <span className="enabled-dot" title="已启用" />}
            </button>)}
          </div>
          <div className="toggle-row">
            <span>显示{stickerInfo[selectedSticker].name}</span>
            <button type="button" role="switch" className="switch" aria-checked={sticker.enabled}
              aria-label={`显示${stickerInfo[selectedSticker].name}`}
              onClick={() => onSticker(selectedSticker, { enabled: !sticker.enabled })}><span /></button>
          </div>
          {sticker.enabled && <>
            <div className="range-row sticker-size">
              <label htmlFor="sticker-size">大小</label>
              <input id="sticker-size" type="range" min="36" max="180" value={sticker.size}
                onChange={(event) => onSticker(selectedSticker, { size: event.target.valueAsNumber })} />
              <output>{sticker.size}</output>
            </div>
            <div className="corner-buttons" aria-label="贴纸位置">
              {corners.map((corner) => <button type="button" key={corner} aria-pressed={sticker.corner === corner}
                onClick={() => onSticker(selectedSticker, { corner, x: 18, y: 18 })}>{cornerNames[corner]}</button>)}
            </div>
          </>}
        </> : <p className="asset-error"><Coffee size={15} /><ScanFace size={15} /> 贴纸资源加载失败</p>}
      </fieldset>
    </div>
  </aside>
}

export function App() {
  const [draft, setDraft] = useState(loadDraft)
  const [mobileTab, setMobileTab] = useState<'editor' | 'preview'>('editor')
  const [narrow, setNarrow] = useState(() => matchMedia(mobileQuery).matches)
  const [layout, setLayout] = useState(initialLayout)
  const [scale, setScale] = useState(0.75)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [busy, setBusy] = useState<'copy' | 'download' | null>(null)
  const [showAssets, setShowAssets] = useState(true)
  const [saveFailed, setSaveFailed] = useState(false)
  const capture = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const working = useRef(false)
  const { markdown, design } = draft

  useEffect(() => {
    const query = matchMedia(mobileQuery)
    const change = (event: MediaQueryListEvent) => setNarrow(event.matches)
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(draft))
      setSaveFailed(false)
    } catch { setSaveFailed(true) }
  }, [draft])

  useEffect(() => {
    const preview = stage.current
    if (!preview) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setScale(Math.max(0.1, Math.min(0.88, (entry.contentRect.width - 38) / logicalWidth)))
    })
    observer.observe(preview)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    let alive = true
    const load = stickerIds.map(async (id) => {
      const asset = new Image()
      asset.src = stickerInfo[id].url
      await asset.decode()
    })
    Promise.all(load).catch(() => { if (alive) setShowAssets(false) })
    return () => { alive = false }
  }, [])

  useEffect(() => {
    if (notice?.kind !== 'ok') return
    const timeout = window.setTimeout(() => setNotice(null), 3600)
    return () => window.clearTimeout(timeout)
  }, [notice])

  const setMarkdown = useCallback((value: string) => setDraft((previous) => ({ ...previous, markdown: value })), [])
  const updateDesign = useCallback((value: Partial<Design>) => {
    setDraft((previous) => ({ ...previous, design: { ...previous.design, ...value } }))
  }, [])
  const updateSticker = useCallback((id: StickerId, value: Partial<Sticker>) => {
    setDraft((previous) => ({
      ...previous,
      design: { ...previous.design, stickers: { ...previous.design.stickers, [id]: { ...previous.design.stickers[id], ...value } } },
    }))
  }, [])

  async function exportImage(mode: 'copy' | 'download') {
    const target = capture.current
    if (!target || layout.overflow || working.current) return
    working.current = true
    setBusy(mode)
    setNotice(null)
    const pending = renderPng(target)
    try {
      if (mode === 'download') {
        downloadPng(await pending, markdown)
        setNotice({ kind: 'ok', text: 'PNG 已生成' })
        return
      }
      try {
        if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') throw new Error('剪贴板不可用')
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': pending })])
        setNotice({ kind: 'ok', text: '图片已复制，可直接粘贴' })
      } catch {
        setNotice({ kind: 'error', text: '浏览器未允许复制图片', fallback: { blob: await pending, markdown } })
      }
    } catch (error) {
      setNotice({ kind: 'error', text: error instanceof Error ? error.message : '图片生成失败，请重试。' })
    } finally {
      setBusy(null)
      working.current = false
    }
  }

  const designForCard = showAssets ? design : {
    ...design,
    stickers: {
      coffee: { ...design.stickers.coffee, enabled: false },
      panda: { ...design.stickers.panda, enabled: false },
    },
  }
  const count = Array.from(markdown.replace(/\s/g, '')).length

  return <>
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand"><span className="brand-mark"><Layers2 size={22} strokeWidth={2.2} /></span>CardCarft<span className="brand-dot">.</span></div>
        <div className="export-actions">
          <button type="button" className="secondary-button" disabled={busy !== null || layout.overflow}
            onClick={() => void exportImage('copy')}><Copy size={16} />{busy === 'copy' ? '正在复制…' : '复制图片'}</button>
          <button type="button" className="primary-button" disabled={busy !== null || layout.overflow}
            onClick={() => void exportImage('download')}><ArrowDownToLine size={17} />{busy === 'download' ? '正在生成…' : '导出 PNG'}</button>
        </div>
      </div>
    </header>

    <main className="shell">
      <div className="workspace-heading">
        <div><h1>知识卡片工坊</h1><p>写下你的 Markdown，做成一张值得收藏的卡片。</p></div>
        <div className="local-status"><span />{saveFailed ? '本地草稿保存失败' : '草稿保存在本机'}</div>
      </div>
      <div className="mobile-tabs" aria-label="切换工作区">
        <button type="button" aria-pressed={mobileTab === 'editor'} onClick={() => setMobileTab('editor')}><FileCode2 size={16} />编辑</button>
        <button type="button" aria-pressed={mobileTab === 'preview'} onClick={() => setMobileTab('preview')}><Eye size={16} />预览与样式</button>
      </div>

      <div className={`workspace mobile-${mobileTab}`} inert={busy !== null}>
        <section className="editor-panel panel" aria-label="Markdown 编辑器">
          <div className="panel-title"><FileCode2 size={17} /><h2>Markdown 编辑器</h2></div>
          <div className="preset-area"><PresetPicker markdown={markdown} onSelect={setMarkdown} /></div>
          <Editor value={markdown} onChange={setMarkdown} />
          <div className="editor-footer"><span>Markdown</span><span>{count} 字符</span></div>
        </section>

        <section className="preview-panel panel" aria-label="实时预览" inert={narrow && mobileTab === 'editor'}>
          <div className="panel-title"><Eye size={17} /><h2>实时预览</h2>
            <span className="preview-size"><PanelTop size={13} />{formats[design.format].ratio}</span>
          </div>
          {layout.overflow && <div className="overflow-message" role="status">
            <span>内容超出画幅，请精简正文或切换长图。</span>
            <button type="button" onClick={() => updateDesign({ format: 'long' })}>切换长图</button>
          </div>}
          <div className="preview-stage" ref={stage}>
            <div className="preview-frame" style={{ width: logicalWidth * scale, height: layout.height * scale }}>
              <div className="preview-scale" style={{ transform: `scale(${scale})` }}>
                <Card markdown={markdown} design={designForCard} capture={capture} onLayout={setLayout} onMove={updateSticker} />
              </div>
            </div>
          </div>
          <div className="preview-footer">
            <span>{logicalWidth * 2} × {layout.height * 2} px</span>
            {layout.font < design.font && !layout.overflow && <span>适配至 {layout.font} px</span>}
            <span className="resolution-tag">2× PNG</span>
          </div>
        </section>

        <Settings design={design} onChange={updateDesign} onSticker={updateSticker} showAssets={showAssets} />
      </div>
    </main>

    {notice && <div className={`toast toast-${notice.kind}`} role="status">
      {notice.kind === 'ok' && <Check size={17} />}
      <span>{notice.text}</span>
      {notice.fallback && <button type="button" className="toast-download" onClick={() => {
        if (notice.fallback) downloadPng(notice.fallback.blob, notice.fallback.markdown)
        setNotice({ kind: 'ok', text: 'PNG 已生成' })
      }}>下载 PNG</button>}
      <button type="button" className="icon-button" aria-label="关闭提示" onClick={() => setNotice(null)}><X size={16} /></button>
    </div>}
  </>
}
