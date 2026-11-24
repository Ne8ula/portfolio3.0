/** The room's objects, in one ink; the openings are the insert itself. */
const paths = [
  'M28 3a25 25 0 1 0 0 50 25 25 0 0 0 0-50Zm0 9a16 16 0 1 1 0 32 16 16 0 0 1 0-32Zm0 2a14 14 0 1 0 0 28 14 14 0 0 0 0-28Zm0 8a6 6 0 1 1 0 12 6 6 0 0 1 0-12Zm0 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
  'M25 3h6v5c8 1 11 6 10 12-1 4-5 6-5 9 0 4 12 7 12 15 0 7-9 10-20 10S8 51 8 44c0-8 12-11 12-15 0-3-4-5-5-9-1-6 2-11 10-12V3Zm-3 23v2h12v-2H22Zm-8 18v2h28v-2H14Zm12-33v2h4v-2h-4Z',
  'M3 12h50v6h-5v20h-5v9h8v5H33v-5h5v-9H18v9h5v5H5v-5h8v-9H8V18H3V12Zm14 12v9h2v-9h-2Zm5 0v9h2v-9h-2Zm5 0v9h2v-9h-2Zm5 0v9h2v-9h-2Zm5 0v9h2v-9h-2Z',
  'M26 1h4v6h9v4c8 3 12 9 12 16s-4 13-12 16v4H30v4h-4v-4h-9v-4C9 40 5 34 5 27s4-13 12-16V7h9V1Zm-7 13c-5 9-5 17 0 26h2c-4-9-4-17 0-26h-2Zm8-1v28h2V13h-2Zm8 1c4 9 4 17 0 26h2c5-9 5-17 0-26h-2Zm-10 38h6v3h-6v-3Z',
  'M12 21C2 5 13 1 23 4c8 3 10 9 6 17h3l7-8 5 2-9 15v10H4V30c0-4 3-8 8-9Zm3-1h11c4-7 2-11-4-13-7-2-14 1-7 13Zm-1 3v2h13v-2H14ZM3 42h33v3H3v-3Zm36-7h13v3h3v8h-5c-2 4-8 4-11-2v-9Zm13 6v3h1v-3h-1Zm-15 9h18v2H37v-2Z',
] as const

export function InsertEmblem({ part }: { part: number }) {
  return <svg className="insert-emblem" viewBox="0 0 56 56" aria-hidden="true" focusable="false" data-emblem={part + 1}><path fill="currentColor" fillRule="evenodd" d={paths[part]} /></svg>
}

export const INSERT_BANDS = ['WHAT IT IS', 'THE PROBLEM', 'THE WORK', 'OUTCOMES', 'MADE WITH'] as const
