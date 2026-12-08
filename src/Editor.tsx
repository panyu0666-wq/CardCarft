import { useEffect, useRef, type ReactNode } from 'react'
import { EditorView, basicSetup } from 'codemirror'
import { EditorSelection, EditorState } from '@codemirror/state'
import { markdown } from '@codemirror/lang-markdown'
import { languages } from '@codemirror/language-data'
import { Bold, Code2, Heading, List, Quote } from 'lucide-react'

const editorTheme = EditorView.theme({
  '&': { height: '100%', backgroundColor: '#fdfcfb', color: '#30363a', fontSize: '13px' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'var(--mono)', lineHeight: '1.85', overflow: 'auto' },
  '.cm-content': { padding: '15px 14px 22px 0', caretColor: '#28604a' },
  '.cm-gutters': { border: 'none', backgroundColor: '#fdfcfb', color: '#8b918c', padding: '0 6px 0 4px' },
  '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: '#eef2eb' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': { background: '#dcece1 !important' },
})

type FormatAction = { label: string; icon: ReactNode; prefix: string; suffix?: string; sample?: string; block?: boolean }
const actions: FormatAction[] = [
  { label: '标题', icon: <Heading />, prefix: '## ', block: true, sample: '标题' },
  { label: '粗体', icon: <Bold />, prefix: '**', suffix: '**', sample: '重点' },
  { label: '引用', icon: <Quote />, prefix: '> ', block: true, sample: '引用' },
  { label: '列表', icon: <List />, prefix: '- ', block: true, sample: '列表项' },
  { label: '代码块', icon: <Code2 />, prefix: '```\n', suffix: '\n```', sample: '代码', block: true },
]

export function Editor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const savedHandler = useRef(onChange)
  savedHandler.current = onChange
  const initial = useRef(value)

  useEffect(() => {
    if (!host.current) return
    const instance = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: initial.current,
        extensions: [
          basicSetup,
          EditorView.lineWrapping,
          markdown({ codeLanguages: languages }),
          EditorView.contentAttributes.of({ 'aria-label': 'Markdown 源码', spellcheck: 'false', 'data-gramm': 'false' }),
          editorTheme,
          EditorView.updateListener.of((event) => {
            if (event.docChanged) savedHandler.current(event.state.doc.toString())
          }),
        ],
      }),
    })
    view.current = instance
    return () => {
      view.current = null
      instance.destroy()
    }
  }, [])

  useEffect(() => {
    const active = view.current
    if (!active || active.state.doc.toString() === value) return
    active.dispatch({ changes: { from: 0, to: active.state.doc.length, insert: value }, selection: { anchor: 0 } })
  }, [value])

  function apply(action: FormatAction) {
    const active = view.current
    if (!active) return
    const changes = active.state.changeByRange((range) => {
      const from = action.block ? active.state.doc.lineAt(range.from).from : range.from
      const to = range.to
      const raw = active.state.sliceDoc(from, to)
      const value = raw || action.sample || ''
      const wrapped = action.prefix + value + (action.suffix ?? '')
      return {
        changes: { from, to, insert: wrapped },
        range: EditorSelection.range(from + action.prefix.length, from + action.prefix.length + value.length),
      }
    })
    active.dispatch(changes)
    active.focus()
  }

  return <>
    <div className="editor-actions" role="toolbar" aria-label="Markdown 格式">
      {actions.map((action) => <button
        type="button" key={action.label} className="icon-button" aria-label={action.label} title={action.label}
        onMouseDown={(event) => event.preventDefault()} onClick={() => apply(action)}
      >{action.icon}</button>)}
      <span className="editor-format">.md</span>
    </div>
    <div className="editor-host" ref={host} />
  </>
}
