/** In the order in which they are read. The ID is part of the address: #history/timeline. */
export const CHAPTERS = ['timeline'] as const;
export type ChapterId = (typeof CHAPTERS)[number];
