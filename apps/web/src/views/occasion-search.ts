import type { OccasionGroup } from '../settings';

export interface OccasionSearch {
  readonly query: string;
  /** Empty: the groups chosen in the settings. */
  readonly groups: readonly OccasionGroup[];
  readonly officialOnly: boolean;
}
export const EMPTY_SEARCH: OccasionSearch = { query: '', groups: [], officialOnly: false };
