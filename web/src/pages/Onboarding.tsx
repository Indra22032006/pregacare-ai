import { useState } from 'react'
import { Eye, EyeOff, Loader2, ShieldCheck, Activity, Sparkles, ArrowRight } from 'lucide-react'
import { Logo, Field, Notice, DISCLAIMER } from '../components/ui'
import { useApp } from '../lib/store'
import { pregInfo, fmtDate } from '../lib/util'

const REG = 'pregacare.demo-accounts'
async function sha(s: string) { try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') } catch { return s } }
const accounts = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(REG) || '{}') } catch { return {} } }

type Step = 'welcome' | 'signup' | 'login' | 'forgot' | 'setup'
export default function Onboarding() {
  const { s } = useApp()
  const [step, setStep] = useState<Step>(s.authed && !s.onboarded ? 'setup' : 'welcome')
  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-5 py-6 md:justify-center">
      {step === 'welcome' && <Welcome go={setStep} />}
      {(step === 'signup' || step === 'login' || step === 'forgot') && <Auth mode={step} go={setStep} />}
      {step === 'setup' && <Setup />}
    </div>
  )
}

function Welcome({ go }: { go: (s: Step) => void }) {
  return (
    <div className="grid items-center gap-10 md:grid-cols-2">
      <div className="space-y-6 py-6">
        <Logo size={44} />
        <h1 className="font-display text-4xl font-semibold leading-tight text-forest md:text-5xl">Smarter Monitoring.<br />More Informed Pregnancy Care.</h1>
        <p className="max-w-md text-mute">A calm companion that brings together wearable sensor readings, your own wellness logs and trusted pregnancy education — so you arrive at appointments better prepared.</p>
        <div className="flex flex-wrap gap-3"><button className="btn-primary px-7 py-3" onClick={() => go('signup')}>Get Started <ArrowRight size={16} /></button><button className="btn-ghost px-7 py-3" onClick={() => go('login')}>Sign In</button></div>
        <ul className="space-y-2 text-sm text-mute">
          {[[Activity, 'Wearable readings, clearly labelled as measured or simulated'], [Sparkles, 'AI summaries kept separate from verified measurements'], [ShieldCheck, 'You choose what to share and with whom']].map(([I, t]: any) => <li key={t} className="flex items-center gap-2"><I size={16} className="text-forest" />{t}</li>)}
        </ul>
        <p className="max-w-md text-xs text-mute/80">{DISCLAIMER}</p>
      </div>
      <Hero />
    </div>
  )
}
function Hero() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-md" aria-hidden>
      <svg viewBox="0 0 400 400" className="h-full w-full">
        <defs><radialGradient id="g1" cx="50%" cy="45%" r="60%"><stop offset="0" stopColor="#F3DDE3" /><stop offset="1" stopColor="#FAF8F5" /></radialGradient></defs>
        <circle cx="200" cy="200" r="190" fill="url(#g1)" />
        <circle cx="200" cy="200" r="150" fill="none" stroke="#A8B8A0" strokeOpacity=".5" strokeDasharray="2 8" strokeWidth="2" />
        <circle cx="200" cy="200" r="105" fill="none" stroke="#C98297" strokeOpacity=".35" strokeWidth="1.5" />
        <path d="M200 120c-34 0-58 26-58 62 0 40 26 62 58 90 32-28 58-50 58-90 0-36-24-62-58-62z" fill="#E8E2F4" />
        <path d="M200 150c-20 0-34 15-34 36 0 24 15 38 34 54 19-16 34-30 34-54 0-21-14-36-34-36z" fill="#C98297" fillOpacity=".85" />
        <circle cx="200" cy="196" r="22" fill="#FAF8F5" />
        <path d="M186 196h8l4-9 6 17 4-8h8" stroke="#40594A" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {[[70, 110], [330, 140], [320, 300], [85, 290]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="7" fill={['#A8B8A0', '#E8AE55', '#C98297', '#40594A'][i]} fillOpacity=".7" />)}
      </svg>
    </div>
  )
}

const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
function Auth({ mode, go }: { mode: 'signup' | 'login' | 'forgot'; go: (s: Step) => void }) {
  const { up, s } = useApp()
  const [email, setEmail] = useState(''), [pw, setPw] = useState(''), [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false), [err, setErr] = useState<Record<string, string>>({}), [msg, setMsg] = useState('')
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); const er: Record<string, string> = {}
    if (!emailOk(email)) er.email = 'Enter a valid email address.'
    if (mode !== 'forgot' && pw.length < 8) er.pw = 'Password must be at least 8 characters.'
    setErr(er); setMsg(''); if (Object.keys(er).length) return
    setBusy(true); await new Promise(r => setTimeout(r, 600))
    const reg = accounts(), h = mode === 'forgot' ? '' : await sha(pw), key = email.toLowerCase()
    if (mode === 'forgot') { setBusy(false); setMsg('Demo mode: no email is sent. With Supabase Auth configured, a reset link would be emailed to this address.'); return }
    if (mode === 'signup') {
      if (reg[key]) { setBusy(false); setErr({ email: 'An account with this email already exists on this device. Try signing in.' }); return }
      try { localStorage.setItem(REG, JSON.stringify({ ...reg, [key]: h })) } catch { /* */ }
      up({ authed: key, onboarded: false }); go('setup')
    } else {
      if (reg[key] !== h) { setBusy(false); setErr({ pw: 'Email or password is incorrect.' }); return }
      up({ authed: key }); if (!s.onboarded) go('setup')
    }
    setBusy(false)
  }
  const T = { signup: 'Create your account', login: 'Welcome back', forgot: 'Reset password' }[mode]
  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <Logo />
      <div><h1 className="font-display text-3xl font-semibold text-forest">{T}</h1></div>
      <Notice>Demo accounts are stored only in this browser. Production uses Supabase Auth with Row Level Security.</Notice>
      <form onSubmit={submit} className="card space-y-4" noValidate>
        <Field label="Email" error={err.email}><input className="input" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></Field>
        {mode !== 'forgot' && <Field label="Password" error={err.pw} hint={mode === 'signup' ? 'At least 8 characters.' : undefined}>
          <div className="relative"><input className="input pr-11" type={show ? 'text' : 'password'} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={pw} onChange={e => setPw(e.target.value)} />
            <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-mute">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></Field>}
        {msg && <Notice>{msg}</Notice>}
        <button className="btn-primary w-full" disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />}{mode === 'signup' ? 'Create account' : mode === 'login' ? 'Sign in' : 'Send reset link'}</button>
        {mode === 'login' && <button type="button" className="w-full text-center text-sm text-forest underline" onClick={() => go('forgot')}>Forgot password?</button>}
      </form>
      <p className="text-center text-sm text-mute">{mode === 'signup' ? 'Already have an account? ' : 'New here? '}<button className="text-forest underline" onClick={() => go(mode === 'signup' ? 'login' : 'signup')}>{mode === 'signup' ? 'Sign in' : 'Create an account'}</button> · <button className="underline" onClick={() => go('welcome')}>Back</button></p>
    </div>
  )
}

function Setup() {
  const { s, up } = useApp()
  const [p, setP] = useState(s.profile)
  const [e, setE] = useState<Record<string, string>>({})
  const set = (k: keyof typeof p) => (ev: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setP({ ...p, [k]: ev.target.value })
  const info = pregInfo(p)
  const finish = (skip = false) => {
    const er: Record<string, string> = {}
    if (!skip) {
      if (!p.name.trim()) er.name = 'Please enter a name to display.'
      if (p.emergencyPhone && !/^[+()\d\s-]{6,20}$/.test(p.emergencyPhone)) er.phone = 'Enter a valid phone number.'
      if (p.lmp && new Date(p.lmp) > new Date()) er.lmp = 'Date cannot be in the future.'
      if (p.weekKnown && (+p.weekKnown < 1 || +p.weekKnown > 42)) er.week = 'Enter a week between 1 and 42.'
    }
    setE(er); if (Object.keys(er).length) return
    up({ profile: { ...p, name: p.name.trim() || 'there' }, onboarded: true }); location.hash = '/home'
  }
  return (
    <div className="mx-auto w-full max-w-lg space-y-5">
      <Logo />
      <div><h1 className="font-display text-3xl font-semibold text-forest">Tell us a little about you</h1><p className="mt-1 text-sm text-mute">Only a name is needed. Everything else is optional and you can change it anytime.</p></div>
      <div className="card space-y-4">
        <Field label="Preferred name" error={e.name}><input className="input" value={p.name} onChange={set('name')} placeholder="e.g. Anaya" /></Field>
        <Field label="Date of birth (optional)"><input className="input" type="date" value={p.dob} onChange={set('dob')} max={new Date().toISOString().slice(0, 10)} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Last menstrual period (optional)" error={e.lmp}><input className="input" type="date" value={p.lmp} onChange={set('lmp')} /></Field>
          <Field label="Due date from clinician (optional)"><input className="input" type="date" value={p.edd} onChange={set('edd')} /></Field>
        </div>
        <Field label="Or, the week you are in (optional)" error={e.week} hint="Used only if no dates are given."><input className="input" type="number" min={1} max={42} value={p.weekKnown} onChange={set('weekKnown')} /></Field>
        {info ? <Notice>Estimated: week {info.week}, trimester {info.trimester}, due around {fmtDate(info.edd.getTime())}. This is an estimate from the {info.basis === 'edd' ? 'clinician due date' : info.basis === 'lmp' ? 'last period' : 'week you entered'}. Your clinician’s dating takes priority.</Notice> : <Notice>Without dates we won’t calculate a week. You can still explore pregnancy education in My Journey.</Notice>}
      </div>
      <div className="card space-y-4">
        <h2 className="font-medium">Emergency contact (optional)</h2>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Name"><input className="input" value={p.emergencyName} onChange={set('emergencyName')} /></Field><Field label="Phone" error={e.phone}><input className="input" type="tel" value={p.emergencyPhone} onChange={set('emergencyPhone')} /></Field></div>
        <Field label="Health information you choose to share (optional)" hint="Not required. Stored only on this device in demo mode."><textarea className="input" rows={2} value={p.health} onChange={set('health')} /></Field>
      </div>
      <div className="flex gap-3"><button className="btn-primary flex-1" onClick={() => finish()}>Continue</button><button className="btn-ghost" onClick={() => finish(true)}>Skip for now</button></div>
    </div>
  )
}
