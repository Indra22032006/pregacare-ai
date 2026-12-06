import { useState } from 'react'
import { Phone, MessageSquare, MapPin, Siren, Loader2, Copy, ShieldAlert } from 'lucide-react'
import { useApp } from '../lib/store'
import { useSensors } from '../lib/hooks'
import { Page, Notice } from '../components/ui'
import { Toggle } from '../components/ui'
import { go, fmtDateTime, uid } from '../lib/util'
import { METRICS } from '../lib/demo'

export default function SOS() {
  const { s, up } = useApp(); const sen = useSensors(); const p = s.profile
  const [stage, setStage] = useState<'confirm' | 'actions'>('confirm'); const [loc, setLoc] = useState(false); const [locState, setLocState] = useState<{ s: 'idle' | 'busy' | 'ok' | 'err'; url?: string; msg?: string }>({ s: 'idle' })
  const [attach, setAttach] = useState(false); const [copied, setCopied] = useState(false)
  const getLoc = () => { if (!navigator.geolocation) return setLocState({ s: 'err', msg: 'Location isn’t available on this device.' }); setLocState({ s: 'busy' }); navigator.geolocation.getCurrentPosition(pos => setLocState({ s: 'ok', url: `https://maps.google.com/?q=${pos.coords.latitude},${pos.coords.longitude}` }), e => setLocState({ s: 'err', msg: e.code === 1 ? 'Location permission was denied, so it won’t be included.' : 'Couldn’t get a reliable location.' }), { enableHighAccuracy: true, timeout: 10000 }) }
  const readingsText = () => { const parts = METRICS.slice(0, 3).map(m => sen.latest[m.key] ? `${m.label} ${sen.latest[m.key]!.v.toFixed(m.dp)} ${m.unit.split(' ')[0]} at ${fmtDateTime(sen.latest[m.key]!.ts)}` : '').filter(Boolean); return parts.length ? `Latest wearable readings${sen.simulated ? ' (SIMULATED demo data)' : ''}: ${parts.join('; ')}.` : '' }
  const msg = `${p.name || 'I'} need${p.name ? 's' : ''} help. This is an emergency message from PregaCare AI.${loc && locState.url ? ` My location: ${locState.url}` : ''}${attach && readingsText() ? ' ' + readingsText() : ''}`
  const log = (a: string) => up(x => ({ sosLog: [{ id: uid(), ts: Date.now(), action: a }, ...x.sosLog].slice(0, 30) }))
  const phone = p.emergencyPhone.replace(/[^\d+]/g, '')
  return (
    <Page title="Emergency help" back={() => history.back()} sub="Calm, clear next steps">
      <Notice tone="urgent"><b>If you have urgent symptoms, call your local emergency number or your maternity unit now.</b> This app is not monitored by healthcare professionals and can’t send help on its own.</Notice>
      {stage === 'confirm' ? <div className="card space-y-5 text-center"><div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-sos/10 text-sos"><Siren size={30} /></div>
        <h2 className="font-display text-2xl font-semibold">Do you need emergency help?</h2><p className="mx-auto max-w-sm text-sm text-mute">Continue to see your emergency contact and ways to reach them. Nothing is sent until you choose an action.</p>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center"><button className="btn-sos !px-8" onClick={() => { setStage('actions'); log('Opened emergency actions') }}>Yes, show options</button><button className="btn-ghost" onClick={() => go('/home')}>No, go back</button></div></div> :
        <div className="space-y-4">
          <div className="card space-y-3"><h3 className="font-medium">Emergency contact</h3>{p.emergencyPhone ? <><div className="text-lg font-semibold">{p.emergencyName || 'Contact'}</div><div className="text-mute">{p.emergencyPhone}</div>
            <div className="flex flex-wrap gap-2"><a href={`tel:${phone}`} onClick={() => log(`Started call to ${p.emergencyName || 'contact'}`)} className="btn-sos"><Phone size={16} />Call {p.emergencyName || 'contact'}</a><a href={`sms:${phone}?&body=${encodeURIComponent(msg)}`} onClick={() => log('Opened SMS composer')} className="btn-primary"><MessageSquare size={16} />Text message</a></div></> : <><p className="text-sm text-mute">No emergency contact is saved.</p><button className="btn-soft" onClick={() => go('/profile')}>Add contact in Profile</button></>}
            <p className="text-xs text-mute">These buttons open your phone’s call or messaging app. You must press call or send there; this app can’t confirm that a call or message went through.</p></div>
          <div className="card space-y-4"><h3 className="font-medium">Optional details</h3>
            <div className="flex items-center justify-between gap-3"><div><div className="flex items-center gap-1.5 text-sm font-medium"><MapPin size={14} />Include my location</div><div className="text-xs text-mute">Asks your device for permission; only added if a reliable fix is obtained.</div></div><Toggle on={loc} onChange={v => { setLoc(v); if (v) getLoc() }} label="Include location" /></div>
            {loc && <div className="text-xs">{locState.s === 'busy' && <span className="flex items-center gap-1.5 text-mute"><Loader2 size={12} className="animate-spin" />Getting location…</span>}{locState.s === 'ok' && <span className="text-forest">Location ready and included.</span>}{locState.s === 'err' && <span className="text-sos">{locState.msg}</span>}</div>}
            <div className="flex items-center justify-between gap-3"><div><div className="text-sm font-medium">Attach latest sensor readings</div><div className="text-xs text-mute">{sen.simulated ? 'Demo mode: these are simulated numbers and will be labelled as such.' : 'Latest valid readings with timestamps.'}</div></div><Toggle on={attach} onChange={setAttach} label="Attach readings" /></div></div>
          <div className="card space-y-2"><h3 className="font-medium">Message preview</h3><p className="rounded-xl bg-ivory p-3 text-sm">{msg}</p><button className="btn-ghost" onClick={() => { navigator.clipboard?.writeText(msg).then(() => setCopied(true)).catch(() => setCopied(false)); log('Copied emergency message') }}><Copy size={15} />{copied ? 'Copied' : 'Copy message'}</button></div>
          <Notice><ShieldAlert size={0} className="hidden" />Emergency numbers vary by country (for example 112 in India and the EU, 911 in the US, 999 in the UK). Call your local number directly.</Notice>
          <a href="tel:112" className="btn-sos w-full"><Phone size={16} />Call 112 (India emergency)</a>
        </div>}
    </Page>
  )
}
