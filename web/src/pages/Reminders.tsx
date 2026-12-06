import { useState, useEffect } from 'react'
import { Plus, Pencil, Trash2, Check, Pill, CalendarClock, Droplets, Bell, BellOff, RotateCcw } from 'lucide-react'
import { useApp } from '../lib/store'
import { Page, Tabs, Modal, Field, Notice, Empty, Toggle } from '../components/ui'
import { uid, fmtDateTime, clsx, go } from '../lib/util'
import type { Reminder, Appointment } from '../lib/types'

const KINDS = { medication: 'Prescribed medication', supplement: 'Supplement (clinician-advised)', appointment: 'Appointment', wellness: 'Hydration / wellness' } as const
const toLocal = (d = new Date()) => { d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16) }

export default function Reminders() {
  const q = new URLSearchParams(location.hash.split('?')[1] || '')
  const [tab, setTab] = useState<'upcoming' | 'appointments' | 'history' | 'settings'>((q.get('tab') as any) || 'upcoming')
  return (
    <Page title="Reminders & Appointments" back={() => go('/home')} sub="Enter only what your healthcare provider has advised">
      <div className="-mx-1 overflow-x-auto px-1"><Tabs value={tab} onChange={setTab} items={[{ v: 'upcoming', l: 'Reminders' }, { v: 'appointments', l: 'Appointments' }, { v: 'history', l: 'History' }, { v: 'settings', l: 'Notifications' }]} /></div>
      {tab === 'upcoming' && <Rem />}{tab === 'appointments' && <Appts />}{tab === 'history' && <Hist />}{tab === 'settings' && <Notif />}
    </Page>
  )
}
function Rem() {
  const { s, up } = useApp(); const [edit, setEdit] = useState<Reminder | null>(null); const [open, setOpen] = useState(false)
  const [, tick] = useState(0); useEffect(() => { const t = setInterval(() => tick(x => x + 1), 30000); return () => clearInterval(t) }, [])
  const list = s.reminders.filter(r => !r.done).sort((a, b) => +new Date(a.dueAt) - +new Date(b.dueAt))
  const due = list.filter(r => new Date(r.dueAt).getTime() <= Date.now())
  return (
    <div className="space-y-4">
      <Notice>PregaCare AI doesn’t recommend medicines or doses. Add reminders for what your clinician has prescribed or advised, and follow their instructions.</Notice>
      {s.notif.inApp && due.length > 0 && <Notice tone="warn"><b>Due now:</b> {due.map(d => d.title).join(', ')}</Notice>}
      <button className="btn-primary" onClick={() => { setEdit(null); setOpen(true) }}><Plus size={16} />Add reminder</button>
      {list.length === 0 ? <Empty icon={<Bell size={20} />} title="No upcoming reminders" body="Add a medication, supplement or hydration reminder." /> :
        <div className="space-y-2.5">{list.map(r => <div key={r.id} className={clsx('card flex items-center gap-3 !p-4', new Date(r.dueAt).getTime() <= Date.now() && 'border-amber/50')}>
          <button aria-label={`Mark ${r.title} completed`} onClick={() => up(p => ({ reminders: p.reminders.map(x => x.id === r.id ? { ...x, done: true, doneAt: Date.now() } : x) }))} className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-sage text-transparent hover:bg-sage/30 hover:text-forest"><Check size={16} /></button>
          <div className="min-w-0 flex-1"><div className="font-medium">{r.title}</div><div className="text-xs text-mute">{KINDS[r.kind]} · {fmtDateTime(r.dueAt)}</div>{r.notes && <div className="text-xs text-mute">{r.notes}</div>}</div>
          <button aria-label="Edit" onClick={() => { setEdit(r); setOpen(true) }} className="p-1.5 text-mute"><Pencil size={16} /></button>
          <button aria-label="Delete" onClick={() => confirm('Delete this reminder?') && up(p => ({ reminders: p.reminders.filter(x => x.id !== r.id) }))} className="p-1.5 text-mute hover:text-sos"><Trash2 size={16} /></button></div>)}</div>}
      <RemForm open={open} onClose={() => setOpen(false)} item={edit} />
    </div>
  )
}
function RemForm({ open, onClose, item }: { open: boolean; onClose: () => void; item: Reminder | null }) {
  const { up } = useApp(); const [f, setF] = useState({ kind: 'medication' as Reminder['kind'], title: '', dueAt: toLocal(), notes: '' }); const [err, setErr] = useState('')
  useEffect(() => { if (open) { setErr(''); setF(item ? { kind: item.kind, title: item.title, dueAt: item.dueAt, notes: item.notes } : { kind: 'medication', title: '', dueAt: toLocal(), notes: '' }) } }, [open, item])
  const save = () => {
    if (!f.title.trim()) return setErr('Please enter a title.'); if (!f.dueAt) return setErr('Choose a date and time.')
    up(p => ({ reminders: item ? p.reminders.map(x => x.id === item.id ? { ...x, ...f, title: f.title.trim() } : x) : [...p.reminders, { id: uid(), ...f, title: f.title.trim(), done: false }] })); onClose()
  }
  return <Modal open={open} onClose={onClose} title={item ? 'Edit reminder' : 'New reminder'}><div className="space-y-4">
    <Field label="Type"><select className="input" value={f.kind} onChange={e => setF({ ...f, kind: e.target.value as Reminder['kind'] })}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
    <Field label="Title" error={err}><input className="input" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} placeholder="As written on your prescription" maxLength={80} /></Field>
    <Field label="Date and time"><input className="input" type="datetime-local" value={f.dueAt} onChange={e => setF({ ...f, dueAt: e.target.value })} /></Field>
    <Field label="Notes (optional)"><input className="input" value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} maxLength={120} /></Field>
    <button className="btn-primary w-full" onClick={save}>Save</button></div></Modal>
}
function Appts() {
  const { s, up } = useApp(); const [open, setOpen] = useState(false); const [edit, setEdit] = useState<Appointment | null>(null)
  const list = [...s.appointments].sort((a, b) => +new Date(a.at) - +new Date(b.at))
  return (
    <div className="space-y-4"><button className="btn-primary" onClick={() => { setEdit(null); setOpen(true) }}><Plus size={16} />Add appointment</button>
      {list.length === 0 ? <Empty icon={<CalendarClock size={20} />} title="No appointments" body="Add antenatal visits, scans and tests so you can prepare questions." /> :
        list.map(a => <div key={a.id} className={clsx('card flex items-start gap-3 !p-4', a.done && 'opacity-60')}><CalendarClock size={20} className="mt-0.5 text-forest" /><div className="min-w-0 flex-1"><div className={clsx('font-medium', a.done && 'line-through')}>{a.title}</div><div className="text-sm text-mute">{fmtDateTime(a.at)}{a.location && ` · ${a.location}`}</div>{a.notes && <div className="mt-1 text-sm">Notes / questions: {a.notes}</div>}</div>
          <button aria-label={a.done ? 'Mark not done' : 'Mark completed'} onClick={() => up(p => ({ appointments: p.appointments.map(x => x.id === a.id ? { ...x, done: !x.done } : x) }))} className="p-1.5 text-forest">{a.done ? <RotateCcw size={16} /> : <Check size={16} />}</button>
          <button aria-label="Edit" onClick={() => { setEdit(a); setOpen(true) }} className="p-1.5 text-mute"><Pencil size={16} /></button>
          <button aria-label="Delete" onClick={() => confirm('Delete this appointment?') && up(p => ({ appointments: p.appointments.filter(x => x.id !== a.id) }))} className="p-1.5 text-mute hover:text-sos"><Trash2 size={16} /></button></div>)}
      <ApptForm open={open} onClose={() => setOpen(false)} item={edit} /></div>
  )
}
function ApptForm({ open, onClose, item }: { open: boolean; onClose: () => void; item: Appointment | null }) {
  const { up } = useApp(); const blank = { title: '', at: toLocal(new Date(Date.now() + 86400000)), location: '', notes: '' }; const [f, setF] = useState(blank); const [err, setErr] = useState('')
  useEffect(() => { if (open) { setErr(''); setF(item ? { title: item.title, at: item.at, location: item.location, notes: item.notes } : blank) } }, [open, item]) // eslint-disable-line
  const save = () => { if (!f.title.trim()) return setErr('Please enter a title.'); if (!f.at) return setErr('Choose a date and time.'); up(p => ({ appointments: item ? p.appointments.map(x => x.id === item.id ? { ...x, ...f } : x) : [...p.appointments, { id: uid(), ...f, done: false }] })); onClose() }
  return <Modal open={open} onClose={onClose} title={item ? 'Edit appointment' : 'New appointment'}><div className="space-y-4">
    <Field label="Title" error={err}><input className="input" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} placeholder="e.g. 20-week scan" maxLength={80} /></Field>
    <Field label="Date and time"><input className="input" type="datetime-local" value={f.at} onChange={e => setF({ ...f, at: e.target.value })} /></Field>
    <Field label="Location"><input className="input" value={f.location} onChange={e => setF({ ...f, location: e.target.value })} /></Field>
    <Field label="Notes & questions to ask"><textarea className="input" rows={3} value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} maxLength={400} /></Field>
    <button className="btn-primary w-full" onClick={save}>Save</button></div></Modal>
}
function Hist() {
  const { s } = useApp(); const done = s.reminders.filter(r => r.done).sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0))
  return done.length ? <div className="card">{done.map(r => <div key={r.id} className="flex justify-between border-b border-black/5 py-2.5 text-sm last:border-0"><span>{r.title}<span className="text-xs text-mute"> · due {fmtDateTime(r.dueAt)}</span></span><span className="text-xs text-forest">Done {r.doneAt ? fmtDateTime(r.doneAt) : ''}</span></div>)}</div> : <Empty icon={<Check size={20} />} title="No history yet" body="Completed reminders are listed here." />
}
function Notif() {
  const { s, up } = useApp()
  const rows: [keyof typeof s.notif, string, string][] = [['inApp', 'In-app alerts', 'Show due reminders inside the app.'], ['reminders', 'Reminder alerts', 'Include medication and appointment reminders.'], ['summaries', 'Summary alerts', 'Surface new monitoring summaries.']]
  return <div className="space-y-4"><div className="card divide-y divide-black/5">{rows.map(([k, l, d]) => <div key={k} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"><div><div className="text-sm font-medium">{l}</div><div className="text-xs text-mute">{d}</div></div><Toggle on={s.notif[k]} onChange={v => up({ notif: { ...s.notif, [k]: v } })} label={l} /></div>)}
    <div className="flex items-center justify-between gap-4 py-3 last:pb-0"><div><div className="flex items-center gap-1.5 text-sm font-medium"><BellOff size={14} />Push notifications</div><div className="text-xs text-mute">Not configured.</div></div><Toggle on={false} onChange={() => alert('Push notifications need a service worker and a push provider (e.g. Web Push or Firebase), which are not set up in this prototype. Due reminders are shown in-app instead.')} label="Push notifications" /></div></div>
    <Notice>Push notifications aren’t configured. This prototype only shows due reminders while the app is open, so don’t rely on it for time-critical medication.</Notice></div>
}
