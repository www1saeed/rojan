/** In the order in which they are read. The ID is part of the address: #science/new-year. */
export const CHAPTERS = ['new-year', 'leap-years', 'moon', 'conversion', 'sun'] as const;
export type ChapterId = (typeof CHAPTERS)[number];
