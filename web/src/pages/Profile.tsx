import { useState } from 'react'
import { User, Baby, Phone, Cpu, Bell, ShieldCheck, Download, Trash2, LogOut, ChevronRight, FileText, UserCheck } from 'lucide-react'
import { useApp } from '../lib/store'
import { Page, Modal, Field, Notice, Toggle, DISCLAIMER } from '../components/ui'
import { go, fmtDate, pregInfo, fmtDateTime } from '../lib/util'
import { usePreg } from '../lib/hooks'
import type { Profile as P } from '../lib/types'

export default function Profile() {
  const { s, up, reset } = useApp(); const preg = usePreg(); const [m, setM] = useState<'' | 'profile' | 'preg' | 'contact' | 'privacy' | 'delete'>('')
  const exportData = () => { const { chat, ...rest } = s; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), data: s }, null, 2)], { type: 'application/json' })); a.download = 'pregacare-my-data.json'; a.click(); URL.revokeObjectURL(a.href) }
  const Row = ({ i: I, l, d, onClick }: { i: any; l: string; d?: string; onClick: () => void }) => <button onClick={onClick} className="flex w-full items-center gap-3 py-3.5 text-left"><span className="grid h-9 w-9 place-items-center rounded-full bg-sage/25 text-forest"><I size={18} /></span><span className="min-w-0 flex-1"><span className="block text-sm font-medium">{l}</span>{d && <span className="block truncate text-xs text-mute">{d}</span>}</span><ChevronRight size={16} className="text-mute" /></button>
  return (
    <Page title="Profile" sub={s.authed || ''}>
      <div className="card flex items-center gap-4"><div className="grid h-14 w-14 place-items-center rounded-full bg-blush font-display text-2xl text-forest">{(s.profile.name || '?')[0].toUpperCase()}</div><div><div className="font-medium">{s.profile.name || 'Your name'}</div><div className="text-sm text-mute">{preg ? `Estimated week ${preg.week} · due ${fmtDate(preg.edd.getTime())}` : 'Pregnancy dates not set'}</div></div></div>
      <div className="card divide-y divide-black/5 !py-1">
        <Row i={User} l="Edit profile" d="Name, date of birth, health notes" onClick={() => setM('profile')} />
        <Row i={Baby} l="Pregnancy information" d="Due date, last period, week" onClick={() => setM('preg')} />
        <Row i={Phone} l="Emergency contact" d={s.profile.emergencyPhone ? `${s.profile.emergencyName} · ${s.profile.emergencyPhone}` : 'Not set'} onClick={() => setM('contact')} />
        <Row i={Cpu} l="Connected device" d={s.dataMode === 'demo' ? 'Using demonstration data' : 'Hardware mode'} onClick={() => go('/monitor?tab=device')} />
        <Row i={Bell} l="Notification preferences" onClick={() => go('/reminders?tab=settings')} />
        <Row i={FileText} l="Reports & history" onClick={() => go('/reports')} />
        <Row i={ShieldCheck} l="Privacy & caregiver sharing" d={s.consent.enabled ? `Sharing with ${s.consent.caregiverName || 'caregiver'}` : 'Not sharing'} onClick={() => setM('privacy')} />
        <Row i={UserCheck} l="Preview caregiver view" onClick={() => go('/caregiver')} />
        <Row i={Download} l="Export my data" d="Download everything as JSON" onClick={exportData} />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row"><button className="btn-ghost" onClick={() => { up({ authed: null }); go('/home') }}><LogOut size={16} />Sign out</button><button className="btn-ghost !text-sos" onClick={() => setM('delete')}><Trash2 size={16} />Delete account</button></div>
      <p className="text-center text-[11px] text-mute">{DISCLAIMER}</p>
      <ProfileModal m={m} onClose={() => setM('')} reset={reset} />
    </Page>
  )
}
function ProfileModal({ m, onClose, reset }: { m: string; onClose: () => void; reset: () => void }) {
  const { s, up } = useApp(); const [p, setP] = useState<P>(s.profile); const [err, setErr] = useState<Record<string, string>>({}); const [c, setC] = useState(s.consent); const [conf, setConf] = useState('')
  const [synced, setSynced] = useState(m); if (synced !== m) { setSynced(m); setP(s.profile); setC(s.consent); setErr({}); setConf('') }
  const set = (k: keyof P) => (e: React.ChangeEvent<any>) => setP({ ...p, [k]: e.target.value })
  const save = () => {
    const er: Record<string, string> = {}
    if (m === 'profile' && !p.name.trim()) er.name = 'Name is required.'
    if (m === 'contact' && p.emergencyPhone && !/^[+()\d\s-]{6,20}$/.test(p.emergencyPhone)) er.phone = 'Enter a valid phone number.'
    if (m === 'preg') { if (p.lmp && new Date(p.lmp) > new Date()) er.lmp = 'Date cannot be in the future.'; if (p.weekKnown && (+p.weekKnown < 1 || +p.weekKnown > 42)) er.week = 'Enter 1–42.' }
    setErr(er); if (Object.keys(er).length) return; up({ profile: p }); onClose()
  }
  const info = pregInfo(p)
  const savePriv = () => {
    if (c.enabled && (!c.caregiverName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.caregiverEmail))) return setErr({ cg: 'Enter the caregiver’s name and a valid email.' })
    up({ consent: { ...c, grantedAt: c.enabled ? (s.consent.enabled ? s.consent.grantedAt : Date.now()) : undefined } }); onClose()
  }
  const SC: [keyof typeof c.scopes, string][] = [['readings', 'Latest readings'], ['trends', 'Historical trends'], ['summaries', 'Wellness summaries'], ['alerts', 'Alerts'], ['appointments', 'Appointments'], ['notes', 'My personal notes']]
  return (<>
    <Modal open={m === 'profile'} onClose={onClose} title="Edit profile"><div className="space-y-4"><Field label="Preferred name" error={err.name}><input className="input" value={p.name} onChange={set('name')} /></Field><Field label="Date of birth"><input className="input" type="date" value={p.dob} onChange={set('dob')} /></Field><Field label="Health information (optional)"><textarea className="input" rows={3} value={p.health} onChange={set('health')} /></Field><button className="btn-primary w-full" onClick={save}>Save</button></div></Modal>
    <Modal open={m === 'preg'} onClose={onClose} title="Pregnancy information"><div className="space-y-4"><Field label="Clinician due date" hint="Takes priority over other dates."><input className="input" type="date" value={p.edd} onChange={set('edd')} /></Field><Field label="Last menstrual period" error={err.lmp}><input className="input" type="date" value={p.lmp} onChange={set('lmp')} /></Field><Field label="Or week you are in" error={err.week}><input className="input" type="number" min={1} max={42} value={p.weekKnown} onChange={set('weekKnown')} /></Field>
      {info ? <Notice>Estimate: week {info.week}, trimester {info.trimester}, due around {fmtDate(info.edd.getTime())}.</Notice> : <Notice>Not enough information to estimate a week.</Notice>}<button className="btn-primary w-full" onClick={save}>Save</button></div></Modal>
    <Modal open={m === 'contact'} onClose={onClose} title="Emergency contact"><div className="space-y-4"><Field label="Name"><input className="input" value={p.emergencyName} onChange={set('emergencyName')} /></Field><Field label="Phone" error={err.phone}><input className="input" type="tel" value={p.emergencyPhone} onChange={set('emergencyPhone')} /></Field><button className="btn-primary w-full" onClick={save}>Save</button></div></Modal>
    <Modal open={m === 'privacy'} onClose={onClose} title="Privacy & caregiver sharing"><div className="space-y-4">
      <Notice>Your data is private by default. Sharing needs your explicit consent and you can withdraw it any time.</Notice>
      <div className="flex items-center justify-between"><span className="text-sm font-medium">Share with a caregiver</span><Toggle on={c.enabled} onChange={v => setC({ ...c, enabled: v })} label="Share with caregiver" /></div>
      {c.enabled && <><Field label="Caregiver name"><input className="input" value={c.caregiverName} onChange={e => setC({ ...c, caregiverName: e.target.value })} /></Field><Field label="Caregiver email" error={err.cg}><input className="input" type="email" value={c.caregiverEmail} onChange={e => setC({ ...c, caregiverEmail: e.target.value })} /></Field>
        <div className="space-y-2.5">{SC.map(([k, l]) => <div key={k} className="flex items-center justify-between text-sm"><span>{l}</span><Toggle on={c.scopes[k]} onChange={v => setC({ ...c, scopes: { ...c.scopes, [k]: v } })} label={l} /></div>)}</div></>}
      {s.consent.grantedAt && s.consent.enabled && <p className="text-xs text-mute">Consent given {fmtDateTime(s.consent.grantedAt)}</p>}
      <button className="btn-primary w-full" onClick={savePriv}>Save choices</button></div></Modal>
    <Modal open={m === 'delete'} onClose={onClose} title="Delete account"><div className="space-y-4"><Notice tone="urgent">This permanently deletes your profile, logs, reminders, chat and consents from this device{' '}(and, with the backend, from the database). It can’t be undone. Consider exporting your data first.</Notice><Field label="Type DELETE to confirm"><input className="input" value={conf} onChange={e => setConf(e.target.value)} /></Field><button className="btn-sos w-full" disabled={conf !== 'DELETE'} onClick={() => { try { const a = JSON.parse(localStorage.getItem('pregacare.demo-accounts') || '{}'); delete a[s.authed || '']; localStorage.setItem('pregacare.demo-accounts', JSON.stringify(a)) } catch { /* */ } reset(); go('/home') }}>Delete everything</button></div></Modal>
  </>)
}
