import { useEffect, useRef, useState } from 'react'
import { Send, Sparkles, Trash2, AlertTriangle, ExternalLink, RotateCcw } from 'lucide-react'
import { useApp } from '../lib/store'
import { usePreg } from '../lib/hooks'
import { ask, mk, aiIsLive } from '../lib/ai'
import { Page, Notice } from '../components/ui'
import { clsx, fmtTime, go } from '../lib/util'

const SUGGEST = ['Explain what happens during my current pregnancy week.', 'What are some general pregnancy nutrition guidelines?', 'Help me prepare questions for my next appointment.', 'Explain why hydration matters.', 'Summarize my recent monitoring data.', 'Help me organize my daily wellness routine.']

export default function PregaAI() {
  const { s, up, readings } = useApp(); const preg = usePreg()
  const [text, setText] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [last, setLast] = useState('')
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [s.chat.length, busy])
  const send = async (q: string) => {
    q = q.trim(); if (!q || busy) return
    setText(''); setErr(''); setLast(q); setBusy(true)
    const user = mk('user', q); up(p => ({ chat: [...p.chat, user] }))
    try {
      const r = await ask(q, s.chat, { week: preg?.week ?? null, readings, simulated: s.dataMode === 'demo' })
      up(p => ({ chat: [...p.chat, mk('assistant', r.text, r)] }))
    } catch (e: any) { setErr(`The assistant couldn’t respond (${e.message || 'network error'}).`) }
    setBusy(false)
  }
  return (
    <Page title="PregaAI" sub="Warm, general pregnancy education" right={s.chat.length > 0 && <button className="btn-ghost !px-3" onClick={() => confirm('Clear this conversation?') && up({ chat: [] })}><Trash2 size={16} /><span className="hidden sm:inline">Clear chat</span></button>}>
      <Notice tone={aiIsLive ? 'info' : 'warn'}>{aiIsLive ? 'Answers come from your configured education backend. General education only.' : <><b>Demonstration mode.</b> This is not a live language model; replies are scripted from a small educational set. The current FastAPI service provides the maternal risk-classifier endpoint, not a live language model.</>}</Notice>
      <div className="flex min-h-[50vh] flex-col rounded-card border border-black/5 bg-white shadow-soft">
        <div className="flex-1 space-y-4 p-4 md:p-6" aria-live="polite">
          <Bubble role="assistant" text={`Hi${s.profile.name ? ' ' + s.profile.name : ''}! I can share general pregnancy information, help you prepare for appointments and summarise your recorded data. I can’t diagnose or give medical advice, and for anything worrying your care team comes first.`} />
          {s.chat.length === 0 && <div className="flex flex-wrap gap-2 pt-1">{SUGGEST.map(x => <button key={x} onClick={() => send(x)} className="rounded-full border border-forest/20 bg-ivory px-3.5 py-2 text-left text-xs text-forest hover:bg-sage/25">{x}</button>)}</div>}
          {s.chat.map(m => <Bubble key={m.id} role={m.role} text={m.text} m={m} />)}
          {busy && <div className="flex gap-1.5 rounded-2xl rounded-bl-md bg-ivory px-4 py-3.5 w-fit" aria-label="PregaAI is typing">{[0, 1, 2].map(i => <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-sage" style={{ animationDelay: `${i * 0.15}s` }} />)}</div>}
          {err && <Notice tone="urgent">{err} <button onClick={() => send(last)} className="ml-1 inline-flex items-center gap-1 underline"><RotateCcw size={12} />Retry</button></Notice>}
          <div ref={end} />
        </div>
        <form onSubmit={e => { e.preventDefault(); send(text) }} className="sticky bottom-16 flex gap-2 border-t border-black/5 bg-white p-3 md:bottom-0 md:rounded-b-card">
          <input className="input" value={text} onChange={e => setText(e.target.value)} placeholder="Ask a pregnancy question…" aria-label="Message" maxLength={500} />
          <button className="btn-primary !px-4" disabled={busy || !text.trim()} aria-label="Send"><Send size={16} /></button>
        </form>
      </div>
      {s.chat.length > 0 && <div className="flex flex-wrap gap-2">{SUGGEST.slice(0, 3).map(x => <button key={x} onClick={() => send(x)} className="rounded-full bg-white px-3 py-1.5 text-xs text-mute border border-black/5">{x}</button>)}</div>}
      <p className="text-center text-[11px] text-mute">Conversation history is kept on this device. Never rely on PregaAI in an emergency.</p>
    </Page>
  )
}
function Bubble({ role, text, m }: { role: 'user' | 'assistant'; text: string; m?: import('../lib/types').ChatMsg }) {
  const u = role === 'user'
  return (
    <div className={clsx('flex', u && 'justify-end')}>
      <div className={clsx('max-w-[88%] space-y-2 rounded-2xl px-4 py-3 text-sm leading-relaxed', u ? 'rounded-br-md bg-forest text-white' : 'rounded-bl-md bg-ivory text-ink', m?.mode === 'safety' && '!bg-sos/10 border border-sos/30')}>
        {m?.mode === 'safety' && <div className="flex items-center gap-1.5 font-medium text-sos"><AlertTriangle size={15} />Please seek help now</div>}
        <p className="whitespace-pre-wrap">{text}</p>
        {m?.mode === 'safety' && <button onClick={() => go('/sos')} className="btn-sos !py-1.5 text-xs">Emergency help</button>}
        {m?.sources && m.sources.length > 0 && <div className="flex flex-wrap gap-1.5 pt-1">{m.sources.map(x => <a key={x.url} href={x.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] text-forest border border-black/5"><ExternalLink size={10} />{x.label}</a>)}</div>}
        {m && <div className="text-[10px] opacity-60">{fmtTime(m.ts)}{m.mode === 'demo' && ' · demo mode'}</div>}
      </div>
    </div>
  )
}
