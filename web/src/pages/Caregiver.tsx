import { Lock, ShieldCheck, Eye } from 'lucide-react'
import { useApp } from '../lib/store'
import { useSensors, usePreg } from '../lib/hooks'
import { Page, Notice, Empty, SourceBadge } from '../components/ui'
import { METRICS } from '../lib/demo'
import { go, fmtDate, fmtDateTime, ago } from '../lib/util'
import { monitoringSummary } from '../lib/ai'

export default function Caregiver() {
  const { s, readings } = useApp(); const c = s.consent; const sen = useSensors(); const preg = usePreg()
  const sc = c.scopes
  return (
    <Page title="Caregiver view (preview)" back={() => go('/profile')} sub="What a caregiver could see, based only on your consent">
      <Notice><b>Concept screen.</b> This previews the caregiver dashboard. It is not a clinical decision-support system and has not been clinically validated. In production, caregivers sign in with their own account and the database (Row Level Security + <code>caregiver_permissions</code>) decides what is visible. Changing an ID in a URL never grants access.</Notice>
      {!c.enabled ? <Empty icon={<Lock size={20} />} title="Sharing is switched off" body="No one can see your data. You can turn on sharing and pick exactly what to share in Profile → Privacy." action={<button className="btn-primary" onClick={() => go('/profile')}>Manage consent</button>} /> :
        <div className="space-y-4">
          <div className="card flex items-center gap-3"><ShieldCheck className="text-forest" /><div className="text-sm"><b>{c.caregiverName || 'Caregiver'}</b> {c.caregiverEmail && <span className="text-mute">({c.caregiverEmail})</span>}<div className="text-xs text-mute">Access granted {c.grantedAt ? fmtDate(c.grantedAt) : ''} · revocable anytime</div></div></div>
          <div className="card text-sm"><div className="font-medium">{s.profile.name}{preg && <span className="text-mute"> · estimated week {preg.week}</span>}</div></div>
          {sc.readings ? <div className="card space-y-2"><div className="flex items-center justify-between"><h3 className="font-medium">Latest readings</h3><SourceBadge s={sen.simulated ? 'simulated' : 'measured'} /></div>{METRICS.slice(0, 4).map(m => { const l = sen.latest[m.key]; return <div key={m.key} className="flex justify-between text-sm"><span>{m.label}</span><span>{l ? `${l.v.toFixed(m.dp)} ${m.unit.split(' ')[0]} · ${ago(l.ts)}` : 'Unavailable'}</span></div> })}</div> : <Hidden t="Latest readings" />}
          {sc.trends ? <div className="card text-sm"><h3 className="mb-1 font-medium">Trends</h3>Historical charts for the last 30 days would appear here from <code>GET /api/analytics/trends</code>.</div> : <Hidden t="Trends" />}
          {sc.summaries ? <div className="card"><div className="mb-1 flex justify-between"><h3 className="font-medium">Wellness summary</h3><SourceBadge s="ai" /></div><p className="text-sm">{monitoringSummary(readings, sen.simulated)}</p></div> : <Hidden t="Wellness summaries" />}
          {sc.alerts ? <div className="card text-sm"><h3 className="mb-1 font-medium">Alerts</h3>{s.alerts.length ? s.alerts.slice(0, 3).map(a => <p key={a.id}>• {fmtDateTime(a.ts)}: {a.text}</p>) : 'No alerts recorded.'}</div> : <Hidden t="Alerts" />}
          {sc.appointments ? <div className="card text-sm"><h3 className="mb-1 font-medium">Appointments</h3>{s.appointments.filter(a => !a.done).slice(0, 3).map(a => <p key={a.id}>• {a.title} — {fmtDateTime(a.at)}</p>)}{!s.appointments.length && 'None.'}</div> : <Hidden t="Appointments" />}
          {sc.notes ? <div className="card text-sm"><h3 className="mb-1 font-medium">Your notes</h3>{s.moods.filter(m => m.note).slice(-3).map(m => <p key={m.id}>• {m.note}</p>)}</div> : <Hidden t="Personal notes" />}
        </div>}
    </Page>
  )
}
const Hidden = ({ t }: { t: string }) => <div className="card flex items-center gap-2 text-sm text-mute"><Eye size={16} />{t}: not shared</div>
