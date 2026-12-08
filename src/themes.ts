export const themes = {
  apple: {
    name: '苹果极简白',
    palettes: [
      { name: '鼠尾草绿', bg: '#f8faf7', ink: '#183428', accent: '#356b51', soft: '#e8f1e9', line: '#d6e4d9' },
      { name: '石墨灰', bg: '#fcfcfb', ink: '#252729', accent: '#535d62', soft: '#eeeff0', line: '#dce0e1' },
      { name: '雾蓝', bg: '#f7fbff', ink: '#21344b', accent: '#3b628c', soft: '#e6eff9', line: '#d8e4f1' },
    ],
  },
  terminal: {
    name: '极客终端黑',
    palettes: [
      { name: '磷光绿', bg: '#111b17', ink: '#e2f3e9', accent: '#8fe5a8', soft: '#1c3026', line: '#355143' },
      { name: '冰川蓝', bg: '#101a25', ink: '#edf5ff', accent: '#89ceff', soft: '#1e3145', line: '#334d68' },
      { name: '琥珀橙', bg: '#231b15', ink: '#f8eddf', accent: '#ffbc77', soft: '#38291d', line: '#5e4632' },
    ],
  },
  paper: {
    name: '复古纸张笔记',
    palettes: [
      { name: '拿铁棕', bg: '#fbefd9', ink: '#4d382a', accent: '#884f2f', soft: '#f0dfc2', line: '#dfcba7' },
      { name: '橄榄绿', bg: '#f4f0da', ink: '#3c4228', accent: '#566438', soft: '#e7e6ca', line: '#d4d8b2' },
      { name: '酒红', bg: '#fbebdf', ink: '#4e2930', accent: '#8b4555', soft: '#f4dcd1', line: '#e8c9c0' },
    ],
  },
  board: {
    name: '手绘白板卡片',
    palettes: [
      { name: '柠檬黄', bg: '#fffdf0', ink: '#35301d', accent: '#77601c', soft: '#fff0aa', line: '#d7bf63' },
      { name: '珊瑚粉', bg: '#fff7f5', ink: '#482d33', accent: '#974e5d', soft: '#ffdedf', line: '#e4adb6' },
      { name: '湖水蓝', bg: '#f4fdff', ink: '#233b44', accent: '#307184', soft: '#cceff4', line: '#93cbd6' },
    ],
  },
} as const

export type ThemeId = keyof typeof themes
export const themeIds = Object.keys(themes) as ThemeId[]
export const formats = {
  portrait: { ratio: '3:4', label: '小红书', height: 720 },
  square: { ratio: '1:1', label: '朋友圈', height: 540 },
  long: { ratio: '自适应', label: '长图', height: null },
} as const
export type FormatId = keyof typeof formats
export const formatIds = Object.keys(formats) as FormatId[]
export const logicalWidth = 540
export const minFont = 15
export const maxFont = 25

export const corners = ['tl', 'tr', 'bl', 'br'] as const
export type Corner = typeof corners[number]
export const stickerIds = ['coffee', 'panda'] as const
export type StickerId = typeof stickerIds[number]
export type Sticker = { enabled: boolean; corner: Corner; size: number; x: number; y: number }
export const stickerInfo = {
  coffee: { name: '极客咖啡', url: new URL('./assets/coffee.png', import.meta.url).href },
  panda: { name: '小熊猫程序员', url: new URL('./assets/panda-chibi.png', import.meta.url).href },
}
export type Design = {
  theme: ThemeId
  palettes: Record<ThemeId, number>
  format: FormatId
  font: number
  stickers: Record<StickerId, Sticker>
}

export const defaultDesign: Design = {
  theme: 'apple',
  palettes: { apple: 0, terminal: 0, paper: 0, board: 0 },
  format: 'portrait',
  font: 18,
  stickers: {
    coffee: { enabled: false, corner: 'bl', size: 90, x: 18, y: 18 },
    panda: { enabled: true, corner: 'br', size: 132, x: 26, y: 23 },
  },
}

export function clamp(value: number, low: number, high: number) {
  return Math.min(high, Math.max(low, value))
}

export function restoreDesign(value?: Partial<Design>): Design {
  const validNumber = (val: number | undefined, fallback: number, min: number, max: number) =>
    typeof val === 'number' && Number.isFinite(val) ? clamp(val, min, max) : fallback
  const palettes = { ...defaultDesign.palettes }
  const stickers = { ...defaultDesign.stickers }
  for (const theme of themeIds) {
    palettes[theme] = Math.round(validNumber(value?.palettes?.[theme], 0, 0, themes[theme].palettes.length - 1))
  }
  for (const id of stickerIds) {
    const input = value?.stickers?.[id]
    const defaults = defaultDesign.stickers[id]
    stickers[id] = {
      enabled: typeof input?.enabled === 'boolean' ? input.enabled : defaults.enabled,
      corner: input?.corner && corners.includes(input.corner) ? input.corner : defaults.corner,
      size: validNumber(input?.size, defaults.size, 36, 180),
      x: validNumber(input?.x, defaults.x, 0, logicalWidth),
      y: validNumber(input?.y, defaults.y, 0, 16000),
    }
  }
  return {
    theme: value?.theme && themeIds.includes(value.theme) ? value.theme : defaultDesign.theme,
    palettes,
    format: value?.format && formatIds.includes(value.format) ? value.format : defaultDesign.format,
    font: validNumber(value?.font, defaultDesign.font, minFont, maxFont),
    stickers,
  }
}
