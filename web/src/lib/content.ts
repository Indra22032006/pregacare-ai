// General educational content only. Not personalised medical advice. Intended to be replaced/extended by clinician-reviewed
// Static pregnancy-education content used by the local demonstration assistant.
export const SOURCES = {
  nhs: { label: 'NHS – Pregnancy', url: 'https://www.nhs.uk/pregnancy/' },
  cdc: { label: 'CDC – Pregnancy', url: 'https://www.cdc.gov/pregnancy/' },
  who: { label: 'WHO – Antenatal care', url: 'https://www.who.int/health-topics/antenatal-care' },
}

const dev: Record<number, string> = {
  1: 'Pregnancy dating counts from the first day of your last period, so conception has not usually happened yet.',
  2: 'Ovulation and conception typically happen around this time.',
  3: 'A fertilised egg travels toward the uterus and begins dividing.',
  4: 'Implantation commonly occurs; the early placenta begins to form.',
  5: 'The earliest structures of the brain and spinal cord begin forming.',
  6: 'The heart starts to form and beat; many people notice early pregnancy symptoms.',
  7: 'Facial features, arms and legs begin developing as small buds.',
  8: 'Fingers and toes begin to form; many organs have started developing.',
  9: 'Tiny muscles and joints are forming and early movements begin, though they cannot yet be felt.',
  10: 'The embryo is now commonly called a fetus; vital organs are in place and continue maturing.',
  11: 'Bones begin to harden and fingernails start to appear.',
  12: 'Reflexes begin to develop. Many people have a first-trimester scan around now.',
  13: 'Vocal cords form and the baby may begin making small, coordinated movements.',
  14: 'The second trimester begins; nausea often eases for many people.',
  15: 'The baby may begin to sense light, and fine hair (lanugo) covers the skin.',
  16: 'Muscle and nerve connections keep developing; some people first feel gentle flutters.',
  17: 'Fat begins to form under the skin to help regulate temperature later.',
  18: 'The baby’s hearing structures are developing.',
  19: 'A protective coating (vernix) begins to cover the skin.',
  20: 'Many people have a detailed anatomy scan around this time.',
  21: 'Movements often become more noticeable and distinct.',
  22: 'Taste buds and senses continue to develop.',
  23: 'The baby may respond to loud sounds.',
  24: 'Lungs are developing structures needed for breathing after birth.',
  25: 'The baby develops regular rhythms of rest and activity.',
  26: 'Eyes begin to open and the nervous system keeps maturing.',
  27: 'The second trimester ends; the brain continues rapid development.',
  28: 'The third trimester begins. Your care team may discuss monitoring movements.',
  29: 'Bones are fully formed but still soft, and the baby has less room to move.',
  30: 'The baby continues gaining weight and brain growth continues.',
  31: 'Many organs are maturing; the baby usually moves in recognisable patterns.',
  32: 'Many babies begin settling toward a head-down position.',
  33: 'The immune system continues developing.',
  34: 'Lungs and central nervous system continue maturing.',
  35: 'Less space means movements may feel different (rolls and stretches rather than kicks).',
  36: 'Many babies move lower into the pelvis; your clinician may check position.',
  37: 'Considered early term; the baby continues to prepare for life outside the womb.',
  38: 'Organs are largely ready for life outside the womb.',
  39: 'Full term. Final preparations continue.',
  40: 'Many babies are born within a couple of weeks either side of the estimated due date.',
  41: 'Late term: your care team will discuss monitoring and options.',
  42: 'Your care team will have a plan for you at this stage.',
}
const maternal: Record<1 | 2 | 3, string[]> = {
  1: ['Tiredness and nausea are common.', 'Breast tenderness and mood changes are common.', 'Needing to urinate more often is common.'],
  2: ['Energy often improves for many people.', 'Round ligament aches or mild back pain can occur.', 'Skin and appetite changes are common.'],
  3: ['Heartburn and trouble sleeping are common.', 'Practice (Braxton Hicks) tightenings can occur.', 'Swollen feet or back aches can occur; sudden swelling needs prompt medical advice.'],
}
const tips: Record<1 | 2 | 3, string[]> = {
  1: ['Ask your clinician about folic acid and prenatal vitamins.', 'Small, frequent meals can help with nausea.', 'Book your first antenatal appointment.'],
  2: ['Gentle activity such as walking is generally encouraged unless your clinician advises otherwise.', 'Sip water regularly through the day.', 'Ask about routine scans and screening.'],
  3: ['Prepare your hospital bag and birth preferences.', 'Learn the signs of labour and who to call.', 'Rest when you can and keep antenatal appointments.'],
}
const questions: Record<1 | 2 | 3, string[]> = {
  1: ['Which supplements are right for me?', 'Which foods and medicines should I avoid?', 'What tests and scans are planned?'],
  2: ['Is my activity level appropriate?', 'What should I know about screening results?', 'Which symptoms should prompt me to call you?'],
  3: ['How should I monitor baby’s movements?', 'What are the signs of labour I should act on?', 'What is the plan for birth and afterwards?'],
}
export interface WeekContent { week: number; trimester: 1 | 2 | 3; development: string; maternal: string; tip: string; question: string }
export function weekContent(w: number): WeekContent {
  const week = Math.max(1, Math.min(42, w)); const t = (week < 14 ? 1 : week < 28 ? 2 : 3) as 1 | 2 | 3
  return { week, trimester: t, development: dev[week], maternal: maternal[t][week % 3], tip: tips[t][week % 3], question: questions[t][week % 3] }
}
export const TRIMESTERS = [
  { n: 1, name: 'First trimester', range: 'Weeks 1–13' },
  { n: 2, name: 'Second trimester', range: 'Weeks 14–27' },
  { n: 3, name: 'Third trimester', range: 'Weeks 28–40+' },
]

export const URGENT_WORDS = /(bleed|blood|severe pain|heavy|can'?t breathe|cannot breathe|short of breath|chest pain|faint|seizure|fit|reduced movement|less movement|not moving|stopped moving|baby.*(not|less|stopped)|water broke|waters broke|leaking fluid|headache.*(vision|severe)|blurred vision|contraction|suicid|harm myself|fever|high temperature)/i
export const URGENT_REPLY = 'What you describe could need prompt attention. Please contact your maternity care provider or local emergency number now rather than waiting for this app. I can’t assess symptoms, and wearable readings can’t tell you whether you or your baby are safe.'

export interface Topic { match: RegExp; text: string; sources: { label: string; url: string }[] }
export const TOPICS: Topic[] = [
  { match: /nutrition|eat|food|diet/i, text: 'General guidance commonly given in pregnancy: eat a varied diet with vegetables, fruit, wholegrains, protein and dairy or alternatives; follow your clinician’s advice on folic acid and other supplements; and ask which foods to avoid (for example some unpasteurised products, raw or undercooked meat and fish, and limits on caffeine). Needs differ between people, so check specifics with your midwife, doctor or a dietitian.', sources: [SOURCES.nhs, SOURCES.who] },
  { match: /hydrat|water|drink/i, text: 'Fluids support increased blood volume and help with common issues like constipation and some headaches. Many people sip water through the day and drink more in heat or after activity. How much is right for you depends on your health, so ask your clinician if you have been given specific advice. You can log water in the Wellness tab.', sources: [SOURCES.nhs, SOURCES.cdc] },
  { match: /appointment|question|prepare/i, text: 'Useful things to bring: a list of symptoms or changes and when they began, all medicines and supplements you take, your recorded movement or wellness notes, and questions such as “Which symptoms should make me call you?”, “What tests are coming up?” and “What is the plan for birth?”. Write them in the Notes of an appointment in the My Journey section.', sources: [SOURCES.nhs] },
  { match: /routine|organi[sz]e|plan/i, text: 'A simple routine many people find helpful: regular meals and water through the day, some gentle movement your clinician is comfortable with, a consistent sleep window, a short relaxation break, and one check-in note about how you feel. Use the Wellness tab to log these and adjust to what feels right.', sources: [SOURCES.nhs, SOURCES.cdc] },
  { match: /sleep|tired|rest/i, text: 'Sleep often changes in pregnancy. Common suggestions include a regular routine, a cool dark room, supportive pillows, and avoiding large meals right before bed. Later in pregnancy, many guidelines suggest settling on your side. Persistent exhaustion or trouble sleeping is worth raising with your care team.', sources: [SOURCES.nhs] },
  { match: /exercise|activity|walk/i, text: 'For most uncomplicated pregnancies, regular moderate activity such as walking or swimming is generally encouraged, but advice is individual. Check with your clinician first, stop and seek help if you feel unwell, and avoid overheating.', sources: [SOURCES.cdc, SOURCES.who] },
]
export const FALLBACK = 'I can share general pregnancy education and help you organise questions for your care team. I can’t diagnose, advise on medicines, or judge whether you or your baby are safe. Try asking about nutrition, hydration, sleep, activity, or what happens in a pregnancy week.'
