import { useEffect, useState } from 'react'
import { Home as HomeI, Activity, Sprout, Sparkles, User, Siren, FlaskConical } from 'lucide-react'
import { Provider, useApp } from './lib/store'
import { Logo } from './components/ui'
import { clsx, go } from './lib/util'
import Onboarding from './pages/Onboarding'
import Home from './pages/Home'
import Monitor from './pages/Monitor'
import Journey from './pages/Journey'
import PregaAI from './pages/PregaAI'
import Profile from './pages/Profile'
import Wellness from './pages/Wellness'
import Reminders from './pages/Reminders'
import Reports from './pages/Reports'
import SOS from './pages/SOS'
import Caregiver from './pages/Caregiver'


const NAV = [
  { to: '/home', l: 'Home', i: HomeI }, { to: '/monitor', l: 'Monitor', i: Activity }, { to: '/journey', l: 'My Journey', i: Sprout },
  { to: '/ai', l: 'PregaAI', i: Sparkles }, { to: '/profile', l: 'Profile', i: User },
]
function useHash() {
  const [h, setH] = useState(location.hash.slice(1) || '/home')
  useEffect(() => { const f = () => { setH(location.hash.slice(1) || '/home'); window.scrollTo(0, 0) }; window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, [])
  return h
}
function Shell() {
  const { s } = useApp()
  const raw = useHash(); const [path, query] = raw.split('?')
  const q = new URLSearchParams(query || '')
  if (!s.authed || !s.onboarded) return <Onboarding />
  const section = '/' + (path.split('/')[1] || 'home')
  const sectionOf = (p: string) => (['/wellness', '/reminders', '/reports', '/caregiver'].includes(p) ? '/home' : p)
  const active = sectionOf(section)
  let page
  switch (section) {
    case '/monitor': page = <Monitor />; break
    case '/journey': page = <Journey tab={q.get('tab') || ''} />; break
    case '/ai': page = <PregaAI />; break
    case '/profile': page = <Profile />; break
    case '/wellness': page = <Wellness tab={q.get('tab') || 'hydration'} />; break
    case '/reminders': page = <Reminders />; break
    case '/reports': page = <Reports />; break
    case '/sos': page = <SOS />; break
    case '/caregiver': page = <Caregiver />; break
    default: page = <Home />
  }
  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col justify-between border-r border-black/5 bg-white/60 p-5 md:flex">
        <div className="space-y-8"><Logo />
          <nav className="space-y-1" aria-label="Primary">{NAV.map(n => <a key={n.to} href={'#' + n.to} className={clsx('flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition', active === n.to ? 'bg-forest text-white' : 'text-mute hover:bg-black/5')}><n.i size={18} />{n.l}</a>)}</nav>
        </div>
        <div className="space-y-3"><a href="#/sos" className="btn-sos w-full"><Siren size={16} /> Emergency help</a><p className="text-[11px] leading-snug text-mute">Academic prototype. Not a medical device.</p></div>
      </aside>
      <div className="min-w-0">
        <div className="sticky top-0 z-30 flex items-center justify-between border-b border-black/5 bg-ivory/90 px-4 py-2.5 backdrop-blur md:hidden"><Logo size={30} /><a href="#/sos" aria-label="Emergency help" className="inline-flex items-center gap-1.5 rounded-full bg-sos px-3.5 py-1.5 text-xs font-semibold text-white"><Siren size={14} />SOS</a></div>
        {s.dataMode === 'demo' && <div className="flex items-center justify-center gap-2 bg-amber/20 px-4 py-1.5 text-center text-xs font-medium text-[#7a4f0c]"><FlaskConical size={14} />Demonstration mode — sensor data shown is simulated</div>}
        <main key={raw} className="mx-auto w-full max-w-5xl px-4 pb-28 pt-5 md:px-8 md:pb-12 md:pt-8">{page}</main>
      </div>
      <nav aria-label="Primary" className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white/95 backdrop-blur md:hidden">
        <ul className="grid grid-cols-5">{NAV.map(n => <li key={n.to}><a href={'#' + n.to} aria-current={active === n.to ? 'page' : undefined} className={clsx('flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium', active === n.to ? 'text-forest' : 'text-mute')}><n.i size={21} strokeWidth={active === n.to ? 2.4 : 1.8} />{n.l}</a></li>)}</ul>
      </nav>
    </div>
  )
}
export default function App() { return <Provider><Shell /></Provider> }
