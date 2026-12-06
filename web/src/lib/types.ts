export type DataMode = 'demo' | 'hardware'
export type Scenario = 'typical' | 'unusual' | 'dropout'
export type Source = 'simulated' | 'measured' | 'manual' | 'ai'

export interface Reading { ts: number; hr: number | null; spo2: number | null; temp: number | null; motion: number | null; gsr: number | null; quality?: number | null }
export interface Profile {
  name: string; dob: string; lmp: string; edd: string; weekKnown: string
  emergencyName: string; emergencyPhone: string; health: string
}
export interface Reminder { id: string; kind: 'medication' | 'supplement' | 'appointment' | 'wellness'; title: string; dueAt: string; notes: string; done: boolean; doneAt?: number }
export interface Appointment { id: string; title: string; at: string; location: string; notes: string; done: boolean }
export interface AlertItem { id: string; ts: number; level: 'info' | 'notice' | 'urgent'; text: string; source: Source }
export interface ChatMsg { id: string; role: 'user' | 'assistant'; text: string; ts: number; sources?: { label: string; url: string }[]; mode?: 'demo' | 'live' | 'safety' }
export interface Consent {
  enabled: boolean; caregiverName: string; caregiverEmail: string
  scopes: { readings: boolean; trends: boolean; summaries: boolean; alerts: boolean; appointments: boolean; notes: boolean }
  grantedAt?: number
}
export interface State {
  authed: string | null
  onboarded: boolean
  profile: Profile
  dataMode: DataMode
  scenario: Scenario
  deviceConnected: boolean
  waterGoal: number
  water: { id: string; ts: number; ml: number }[]
  sleep: { id: string; date: string; bed: string; wake: string; hours: number }[]
  moods: { id: string; ts: number; mood: number; note: string; relax: string }[]
  activities: { id: string; ts: number; type: string; minutes: number }[]
  meals: { id: string; ts: number; meal: string; text: string }[]
  movements: { id: string; ts: number; note: string }[]
  reminders: Reminder[]
  appointments: Appointment[]
  alerts: AlertItem[]
  chat: ChatMsg[]
  consent: Consent
  notif: { inApp: boolean; push: boolean; reminders: boolean; summaries: boolean }
  sosLog: { id: string; ts: number; action: string }[]
  lastSync: number | null
}
