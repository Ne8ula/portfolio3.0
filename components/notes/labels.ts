// §6 interface vocabulary; portfolio strings still come only from the canonical facts.
export const NOTES_LABELS = [
  'A1', 'A2', 'A3', 'A4', 'PROJECTS', 'ABOUT', 'CONTACT', 'ASK', 'RECORDS',
  'NOT YET PRESSED', 'NIGHT', 'DAY', 'NIGHT · DAY', 'T', 'ESC', 'BACK',
  'BACK TO THE DESK', 'THE CRATE', 'THE DECK', 'THE RECORD', 'BACK TO THE RECORDS',
  'DESK', 'CRATE', 'DECK', 'TRACK', 'NOTES', 'SUMMARY',
  'Role', 'Date', 'Category', 'Status', 'LINER NOTES', 'RÉSUMÉ · PDF', 'CLOSE',
  'THE DECK NEEDS WEBGL · THIS IS THE SUMMARY',
  'CONTEXT', 'CONTRIBUTIONS', 'OUTCOMES', 'TOOLS & LINKS', 'ARTWORK',
  'No such record', 'CUT A NEW QUESTION', 'PLAY THE QUESTION', 'YOU ASKED',
  'PRESSED · WORD FOR WORD', 'DREW ON', 'ON',
  'IMPROVISED ANSWERS ARE NOT CUT YET · THE PRESSED TRACKS STILL PLAY',
] as const

export { NUMERALS, numeralAt } from '@/lib/projects/record-number'
export const TRACKS = ['SUMMARY', 'CONTEXT', 'CONTRIBUTIONS', 'OUTCOMES', 'TOOLS & LINKS'] as const
