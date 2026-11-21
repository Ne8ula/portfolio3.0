// Interface vocabulary, not portfolio facts. Punctuation is drawn with CSS where possible.
export const TRACK_NAMES = ['WHAT IT IS', 'THE PROBLEM', 'THE WORK', 'OUTCOMES', 'MADE WITH'] as const
export const NUMERALS = ['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖'] as const
export const LABELS = {
  records: 'RECORDS', cue: 'PICK A RECORD', blank: 'NOT YET PRESSED', ask: 'ASK',
  pressed: 'PRESSED · WORD FOR WORD', answer: 'ANSWER', weather: 'WEATHER',
  holds: 'W HOLDS', releases: 'W RELEASES', steps: 'W STEPS',
  crateKeys: '↑↓ RECORD · ENTER PICK · ESC BACK',
  deckKeys: '↑↓ BAND · ENTER DROP · ESC BACK',
  trackKeys: 'LEFT/RIGHT TRACK · ↑↓ BAR · ESC BACK', askKeys: 'ESC BACK',
  previous: '↑', next: '↓',
} as const
export const WEATHER_STATES = ['CLEAR', 'FOG', 'RAIN COMING', 'RAIN', 'CLEARING'] as const
export const weatherHan = (state: string) => state === 'CLEAR' ? '晴' : state === 'FOG' ? '雾' : '雨'
export const BACK_LABELS = {
  MAIN: 'BACK TO THE DESK · ESC', CRATE: 'BACK TO THE CRATE · ESC', DECK: 'BACK TO THE DECK · ESC',
  T1: 'BACK TO THE TRACK · ESC', T2: 'BACK TO THE TRACK · ESC', T3: 'BACK TO THE TRACK · ESC',
  T4: 'BACK TO THE TRACK · ESC', T5: 'BACK TO THE TRACK · ESC', ASK: 'BACK TO THE DECK · ESC',
} as const
export const FIELD_LABELS = ['title', 'category', 'date', 'status', 'tagline', 'summary', 'problem', 'constraints', 'team', 'role', 'contributions', 'outcomes', 'tools', 'skills', 'links'] as const
export const CONTROL_NAMES = [...Object.values(LABELS), ...Object.values(BACK_LABELS), ...TRACK_NAMES, ...WEATHER_STATES, ...FIELD_LABELS]
// Counters are menu position, never claimed project metrics.
export const controlCounter = (position: number, count: number) => `${position + 1}/${count}`
export type HeadVariant = 'a' | 'b' | 'c'
export type FaceVariant = '1' | '2' | '3' | '4'
export const faceFrom = (value: string | null): FaceVariant => value === '1' || value === '2' || value === '3' ? value : '4'
export const weightFrom = (value: string | null): number => value?.trim() && Number.isFinite(Number(value)) ? Math.max(100, Math.min(800, Number(value))) : 500
export type WeatherChoice = 'auto' | 'clear' | 'fog' | 'rain'
export type WeatherEvent = { type: 'weather'; state: string; held: boolean }
export const headFrom = (value: string | null): HeadVariant => value === 'a' || value === 'c' ? value : 'b'
export const weatherFrom = (value: string | null): WeatherChoice => value === 'clear' || value === 'fog' || value === 'rain' ? value : 'auto'
