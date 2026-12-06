import { ReactNode, useEffect, useId } from 'react'
import { Heart, X, Info, ChevronLeft } from 'lucide-react'
import { Area, AreaChart, ResponsiveContainer } from 'recharts'
import { clsx } from '../lib/util'
import type { Source } from '../lib/types'

export function Logo({ size = 36, text = true }: { size?: number; text?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid place-items-center rounded-2xl bg-forest" style={{ width: size, height: size }}><Heart size={size * 0.5} className="text-blush" fill="#F3DDE3" /></div>
      {text && <span className="font-display text-xl font-semibold text-forest">PregaCare <span className="text-rose">AI</span></span>}
    </div>
  )
}
const SRC: Record<Source, { l: string; c: string }> = {
  simulated: { l: 'Simulated', c: 'bg-amber/20 text-[#8a5a10]' },
  measured: { l: 'Measured', c: 'bg-sage/30 text-forest' },
  manual: { l: 'Self-reported', c: 'bg-lav text-[#5b4a86]' },
  ai: { l: 'AI-generated', c: 'bg-blush text-[#8a4a5f]' },
}
export const SourceBadge = ({ s }: { s: Source }) => <span className={clsx('chip', SRC[s].c)}>{SRC[s].l}</span>

export function Page({ title, sub, back, right, children }: { title: string; sub?: string; back?: () => void; right?: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2 min-w-0">
          {back && <button aria-label="Back" onClick={back} className="mt-1 -ml-2 rounded-full p-1.5 hover:bg-black/5"><ChevronLeft size={22} /></button>}
          <div className="min-w-0"><h1 className="font-display text-2xl md:text-3xl font-semibold text-forest">{title}</h1>{sub && <p className="text-sm text-mute mt-1">{sub}</p>}</div>
        </div>
        {right}
      </header>
      {children}
    </div>
  )
}
export const Section = ({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) => (
  <section className="space-y-3"><div className="flex items-center justify-between"><h2 className="text-base font-semibold">{title}</h2>{action}</div>{children}</section>
)
export const Notice = ({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' | 'urgent' }) => (
  <div role="note" className={clsx('flex gap-2.5 rounded-2xl p-3.5 text-[13px] leading-relaxed', tone === 'info' && 'bg-lav/70 text-[#463a6b]', tone === 'warn' && 'bg-amber/15 text-[#7a4f0c]', tone === 'urgent' && 'bg-sos/10 text-sos')}>
    <Info size={16} className="mt-0.5 shrink-0" /><div>{children}</div>
  </div>
)
export const Empty = ({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action?: ReactNode }) => (
  <div className="rounded-card border border-dashed border-black/10 bg-white/60 p-8 text-center"><div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-full bg-sage/25 text-forest">{icon}</div><div className="font-medium">{title}</div><p className="mx-auto mt-1 max-w-sm text-sm text-mute">{body}</p>{action && <div className="mt-4">{action}</div>}</div>
)
export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const id = useId()
  useEffect(() => { if (!open) return; const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f) }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 md:items-center md:p-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby={id} onClick={e => e.stopPropagation()} className="max-h-[92vh] w-full overflow-y-auto rounded-t-[28px] bg-ivory p-5 md:max-w-md md:rounded-[28px] safe-bottom">
        <div className="mb-4 flex items-center justify-between"><h2 id={id} className="font-display text-xl font-semibold text-forest">{title}</h2><button aria-label="Close" onClick={onClose} className="rounded-full p-1.5 hover:bg-black/5"><X size={20} /></button></div>
        {children}
      </div>
    </div>
  )
}
export const Field = ({ label, error, children, hint }: { label: string; error?: string; hint?: string; children: ReactNode }) => (
  <label className="block"><span className="label">{label}</span>{children}{hint && !error && <span className="mt-1 block text-[11px] text-mute">{hint}</span>}{error && <span role="alert" className="mt-1 block text-xs text-sos">{error}</span>}</label>
)
export function Spark({ data, color = '#40594A' }: { data: number[]; color?: string }) {
  const id = useId().replace(/:/g, '')
  if (data.length < 4) return <div className="h-9 text-[11px] text-mute">No history</div>
  return (
    <ResponsiveContainer width="100%" height={36}>
      <AreaChart data={data.map((v, i) => ({ i, v }))} margin={{ top: 2, bottom: 2, left: 0, right: 0 }}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity={0.25} /><stop offset="1" stopColor={color} stopOpacity={0} /></linearGradient></defs>
        <Area type="monotone" dataKey="v" stroke={color} strokeWidth={1.6} fill={`url(#${id})`} isAnimationActive={false} dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  )
}
export function Ring({ value, size = 120, children }: { value: number; size?: number; children?: ReactNode }) {
  const r = size / 2 - 8, c = 2 * Math.PI * r
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90"><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="8" /><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#40594A" strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value)} /></svg>
      <div className="absolute text-center">{children}</div>
    </div>
  )
}
export const Tabs = <T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { v: T; l: string }[] }) => (
  <div role="tablist" className="inline-flex rounded-full bg-black/5 p-1">{items.map(i => <button key={i.v} role="tab" aria-selected={value === i.v} onClick={() => onChange(i.v)} className={clsx('rounded-full px-3.5 py-1.5 text-xs font-medium transition', value === i.v ? 'bg-white text-forest shadow-sm' : 'text-mute')}>{i.l}</button>)}</div>
)
export const Toggle = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={clsx('relative h-6 w-11 shrink-0 rounded-full transition', on ? 'bg-forest' : 'bg-black/15')}><span className={clsx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', on ? 'left-[22px]' : 'left-0.5')} /></button>
)
export const DISCLAIMER = 'PregaCare AI is an academic prototype. It does not diagnose, predict complications, assess fetal health or replace your healthcare provider.'
