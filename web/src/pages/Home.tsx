import { Heart, Droplets, Thermometer, Footprints, Wifi, WifiOff, Moon, Smile, Bell, CalendarClock, Sparkles, ArrowRight, Plus, Baby, FileText, Pill, Utensils, AlertTriangle } from 'lucide-react'
import { useApp } from '../lib/store'
import { useSensors, usePreg, useAlertRecorder, todayTotals, Freshness } from '../lib/hooks'
import { greeting, fmtDate, fmtTime, fmtDateTime, ago, go, clsx, dayKey } from '../lib/util'
import { Ring, Spark, SourceBadge, Section, Notice, Empty, DISCLAIMER } from '../components/ui'
import { METRICS, Metric } from '../lib/demo'
import { monitoringSummary } from '../lib/ai'
import { weekContent } from '../lib/content'

const FRESH: Record<Freshness, { l: string; c: string }> = {
  simulated: { l: 'Simulated', c: 'bg-amber/20 text-[#8a5a10]' }, live: { l: 'Live', c: 'bg-sage/30 text-forest' },
  stale: { l: 'Stale', c: 'bg-black/5 text-mute' }, unavailable: { l: 'Unavailable', c: 'bg-black/5 text-mute' },
}
export const FreshChip = ({ f }: { f: Freshness }) => <span className={clsx('chip', FRESH[f].c)}>{FRESH[f].l}</span>
const ICON: Record<string, any> = { hr: Heart, spo2: Droplets, temp: Thermometer, motion: Footprints }

export default function Home() {
  const { s, readings } = useApp(); const preg = usePreg(); const sen = useSensors(); const tot = todayTotals(s)
  useAlertRecorder()
  const nextAppt = s.appointments.filter(a => !a.done && new Date(a.at).getTime() > Date.now()).sort((a, b) => +new Date(a.at) - +new Date(b.at))[0]
  const todays = s.reminders.filter(r => dayKey(new Date(r.dueAt)) === dayKey(Date.now())).sort((a, b) => +new Date(a.dueAt) - +new Date(b.dueAt))
  const wc = preg ? weekContent(preg.week) : null
  const metrics = METRICS.filter(m => ['hr', 'spo2', 'temp', 'motion'].includes(m.key))
  return (
    <div className="space-y-7">
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-blush via-lav/70 to-ivory p-6 md:p-8">
        <div className="flex items-center justify-between gap-5">
          <div className="min-w-0 space-y-2">
            <p className="text-sm text-forest/70">{fmtDate(Date.now())}</p>
            <h1 className="font-display text-2xl font-semibold text-forest md:text-4xl">{greeting()}, {s.profile.name || 'there'}</h1>
            {preg ? <>
              <p className="text-sm text-ink/80">Week {preg.week} · Trimester {preg.trimester} · Due around {fmtDate(preg.edd.getTime())} <span className="text-mute">(estimate)</span></p>
              <p className="max-w-md pt-1 text-sm text-ink/70">{wc?.development}</p>
              <button onClick={() => go('/journey')} className="btn-soft mt-2">Explore this week <ArrowRight size={15} /></button>
            </> : <>
              <p className="max-w-md text-sm text-ink/70">Add your due date or last period to see your pregnancy week. You can still explore pregnancy education any time.</p>
              <div className="flex gap-2 pt-2"><button onClick={() => go('/profile')} className="btn-primary">Add dates</button><button onClick={() => go('/journey')} className="btn-ghost bg-white/60">Browse weeks</button></div>
            </>}
          </div>
          {preg && <div className="shrink-0"><Ring value={preg.progress} size={112}><div className="font-display text-3xl font-semibold text-forest">{preg.week}</div><div className="text-[10px] uppercase tracking-wide text-mute">weeks</div></Ring></div>}
        </div>
        {preg && <div className="mt-5"><div className="relative h-2 rounded-full bg-white/70"><div className="h-2 rounded-full bg-forest" style={{ width: `${preg.progress * 100}%` }} /><div className="absolute -top-1 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-forest bg-white" style={{ left: `${preg.progress * 100}%` }} /></div>
          <div className="mt-2 flex justify-between text-[11px] text-mute"><span>Trimester 1</span><span>Trimester 2</span><span>Trimester 3</span></div></div>}
      </section>

      <Section title="Your Wellness Overview" action={<button className="text-sm text-forest" onClick={() => go('/monitor')}>Monitor →</button>}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {metrics.map(m => {
            const I = ICON[m.key], l = sen.latest[m.key as Metric]
            return (
              <button key={m.key} onClick={() => go('/monitor?m=' + m.key)} className="card flex flex-col gap-1.5 !p-4 text-left transition hover:-translate-y-0.5">
                <div className="flex items-center justify-between"><span className="grid h-8 w-8 place-items-center rounded-full bg-blush/60 text-rose"><I size={16} /></span><FreshChip f={l ? sen.fresh : 'unavailable'} /></div>
                <div className="text-xs text-mute">{m.label}</div>
                {l ? <div className="flex items-baseline gap-1"><span className="text-2xl font-semibold">{l.v.toFixed(m.dp)}</span><span className="text-[11px] text-mute">{m.unit}</span></div> : <div className="text-lg font-medium text-mute">No data</div>}
                <Spark data={sen.spark(m.key as Metric)} color="#C98297" />
                <div className="text-[11px] text-mute">{l ? `${fmtTime(l.ts)} · ${ago(l.ts)}` : 'Waiting for sensor'}</div>
              </button>
            )
          })}
          <button onClick={() => go('/monitor')} className="card col-span-2 flex flex-col justify-between gap-2 !p-4 text-left md:col-span-1">
            <div className="flex items-center justify-between"><span className="grid h-8 w-8 place-items-center rounded-full bg-sage/30 text-forest">{sen.fresh === 'unavailable' ? <WifiOff size={16} /> : <Wifi size={16} />}</span><FreshChip f={sen.fresh} /></div>
            <div><div className="text-xs text-mute">Sensor connection</div><div className="font-medium">{s.dataMode === 'demo' ? 'Demo data' : sen.fresh === 'live' ? 'Receiving data' : sen.fresh === 'stale' ? 'Data is stale' : 'Not connected'}</div></div>
            <div className="text-[11px] text-mute">{sen.last ? `Last reading ${ago(sen.last)}` : 'No readings received'}</div>
          </button>
        </div>
        {sen.fresh === 'unavailable' && s.dataMode === 'hardware' && <Notice tone="warn">No hardware readings are available. Check the device or switch to demonstration mode in Monitor.</Notice>}
      </Section>

      <div className="grid gap-5 md:grid-cols-2">
        <button onClick={() => go('/monitor?tab=intel')} className="card space-y-2 bg-gradient-to-br from-white to-lav/50 text-left">
          <div className="flex items-center justify-between"><span className="flex items-center gap-2 text-sm font-semibold"><Sparkles size={16} className="text-rose" />PregaCare Intelligence</span><SourceBadge s="ai" /></div>
          <div className="font-medium">{sen.analysis.headline}</div>
          <p className="text-sm text-mute line-clamp-3">{monitoringSummary(readings, sen.simulated)}</p>
          <p className="text-[11px] text-mute">Experimental. Not a diagnosis, and no unusual pattern does not mean everything is fine.</p>
        </button>
        <div className="card space-y-3">
          <div className="flex items-center justify-between"><h3 className="flex items-center gap-2 text-sm font-semibold"><AlertTriangle size={16} className="text-amber" />Recent alerts</h3><button onClick={() => go('/reports')} className="text-xs text-forest">All</button></div>
          {s.alerts.length ? s.alerts.slice(0, 3).map(a => <div key={a.id} className="rounded-xl bg-amber/10 p-3 text-sm"><div className="mb-1 flex items-center gap-2"><SourceBadge s={a.source} /><span className="text-[11px] text-mute">{ago(a.ts)}</span></div>{a.text}</div>) : <p className="text-sm text-mute">No alerts recorded.</p>}
        </div>
      </div>

      <Section title="Your Wellness Today" action={<button className="text-sm text-forest" onClick={() => go('/wellness')}>Log more →</button>}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { t: 'hydration', i: Droplets, l: 'Hydration', v: `${tot.water} / ${s.waterGoal} ml` },
            { t: 'sleep', i: Moon, l: 'Sleep', v: tot.sleep === null ? 'Not logged' : `${tot.sleep.toFixed(1)} h` },
            { t: 'mood', i: Smile, l: 'Mood', v: tot.mood === null ? 'Not logged' : ['', 'Low', 'Down', 'Okay', 'Good', 'Great'][tot.mood] },
            { t: 'activity', i: Footprints, l: 'Activity', v: tot.activity ? `${tot.activity} min` : 'Not logged' },
          ].map(x => <button key={x.t} onClick={() => go('/wellness?tab=' + x.t)} className="card !p-4 text-left transition hover:-translate-y-0.5"><div className="mb-2 flex items-center justify-between"><x.i size={18} className="text-forest" /><SourceBadge s="manual" /></div><div className="text-xs text-mute">{x.l}</div><div className="font-semibold">{x.v}</div></button>)}
        </div>
      </Section>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="card space-y-3">
          <div className="flex items-center justify-between"><h3 className="flex items-center gap-2 text-sm font-semibold"><Bell size={16} className="text-forest" />Today’s reminders</h3><button onClick={() => go('/reminders')} className="text-xs text-forest">Manage</button></div>
          {todays.length ? todays.slice(0, 4).map(r => <div key={r.id} className="flex items-center justify-between text-sm"><span className={r.done ? 'text-mute line-through' : ''}>{r.title}</span><span className="text-xs text-mute">{fmtTime(+new Date(r.dueAt))}</span></div>) : <p className="text-sm text-mute">Nothing due today.</p>}
        </div>
        <div className="card space-y-3">
          <div className="flex items-center justify-between"><h3 className="flex items-center gap-2 text-sm font-semibold"><CalendarClock size={16} className="text-forest" />Upcoming appointment</h3><button onClick={() => go('/reminders?tab=appointments')} className="text-xs text-forest">Manage</button></div>
          {nextAppt ? <div><div className="font-medium">{nextAppt.title}</div><div className="text-sm text-mute">{fmtDateTime(nextAppt.at)}{nextAppt.location && ` · ${nextAppt.location}`}</div></div> : <div className="space-y-2"><p className="text-sm text-mute">No upcoming appointments.</p><button onClick={() => go('/reminders?tab=appointments')} className="btn-soft !py-1.5">Add appointment</button></div>}
        </div>
      </div>

      <Section title="Quick actions">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {[[Baby, 'Record movement', '/journey?tab=movement'], [Droplets, 'Add water', '/wellness?tab=hydration'], [Pill, 'Reminders', '/reminders'], [Utensils, 'Log a meal', '/wellness?tab=nutrition'], [FileText, 'Reports', '/reports']].map(([I, l, to]: any) => <button key={l} onClick={() => go(to)} className="btn-soft flex-col !rounded-2xl !py-4 !text-xs"><I size={20} />{l}</button>)}
        </div>
      </Section>

      <button onClick={() => go('/ai')} className="flex w-full items-center justify-between gap-4 rounded-card bg-forest p-5 text-left text-white">
        <div><div className="flex items-center gap-2 font-medium"><Sparkles size={16} className="text-blush" />Ask PregaAI</div><p className="mt-1 text-sm text-white/75">Pregnancy education, appointment questions and routine ideas.</p></div><Plus size={20} />
      </button>
      <p className="text-center text-[11px] text-mute">{DISCLAIMER} If something feels wrong, contact your maternity provider or emergency services directly.</p>
    </div>
  )
}
