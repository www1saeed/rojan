import { after, compare, isVerse, spread, START, type Portion } from './quran';

export interface PlanTask {
  readonly id: string;
  readonly text: string;
  /** From 1 to 30; missing if it is for every day. */
  readonly day?: number;
}
/** What the user wants to read and do in Ramadan. It is part of the settings, and so of the backup. */
export interface RamadanPlan {
  /** The lunar year that everything but the daily tasks is for. */
  readonly year: number;
  /** By the number of the day. */
  readonly portions: Readonly<Record<number, Portion>>;
  readonly tasks: readonly PlanTask[];
  /** See "tickOf". */
  readonly done: readonly string[];
}
export const EMPTY_PLAN: RamadanPlan = { year: 0, portions: {}, tasks: [], done: [] };
export const MOST_TASKS = 50;
export const LONGEST_TASK = 120;
const DAYS = 30;
/** Stands for reading among the ticks. */
export const READING = 'quran';

export const tickOf = (day: number, id: string): string => `${day}:${id}`;

const isDay = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 1 && (value as number) <= DAYS;

/** Accepts stored data of any shape. */
export function parsePlan(value: unknown): RamadanPlan {
  if (typeof value !== 'object' || value === null) return EMPTY_PLAN;
  const { year, portions, tasks, done } = value as Record<string, unknown>;
  const list = (items: unknown): readonly unknown[] => (Array.isArray(items) ? items : []);
  const ids = new Set<string>([READING]);
  return {
    year: Number.isInteger(year) ? (year as number) : 0,
    portions: Object.fromEntries(
      Object.entries(portions ?? {}).flatMap(([day, portion]) => {
        const { from, to } = (portion ?? {}) as Record<string, unknown>;
        if (!isDay(Number(day)) || !isVerse(from) || !isVerse(to)) return [];
        return compare(from, to) <= 0 ? [[Number(day), { from, to }]] : [];
      }),
    ),
    tasks: list(tasks)
      .flatMap((task): PlanTask[] => {
        const { id, text, day } = (task ?? {}) as Record<string, unknown>;
        if (typeof id !== 'string' || typeof text !== 'string') return [];
        if (id === '' || id.length > 64 || ids.has(id) || text.trim() === '') return [];
        if (day !== undefined && !isDay(day)) return [];
        ids.add(id);
        return [{ id, text: text.slice(0, LONGEST_TASK), ...(day === undefined ? {} : { day }) }];
      })
      .slice(0, MOST_TASKS),
    done: list(done)
      .filter((tick) => typeof tick === 'string')
      .slice(0, DAYS * (MOST_TASKS + 1)),
  };
}

/** The plan as it is for one year: in a new one, only the daily tasks stay. */
export const planFor = (plan: RamadanPlan, year: number): RamadanPlan =>
  plan.year === year
    ? plan
    : { ...EMPTY_PLAN, year, tasks: plan.tasks.filter(({ day }) => day === undefined) };

export const tasksOn = ({ tasks }: RamadanPlan, number: number): readonly PlanTask[] =>
  tasks.filter(({ day }) => day === undefined || day === number);

export const withTick = (plan: RamadanPlan, tick: string, done: boolean): RamadanPlan => ({
  ...plan,
  done: [...plan.done.filter((other) => other !== tick), ...(done ? [tick] : [])],
});

/** Without a portion, there is none on this day. */
export function withPortion(plan: RamadanPlan, day: number, portion?: Portion): RamadanPlan {
  const { [day]: _, ...others } = plan.portions;
  if (portion) return { ...plan, portions: { ...others, [day]: portion } };
  return withTick({ ...plan, portions: others }, tickOf(day, READING), false);
}

export const withoutTask = (plan: RamadanPlan, id: string): RamadanPlan => ({
  ...plan,
  tasks: plan.tasks.filter((task) => task.id !== id),
  done: plan.done.filter((tick) => !tick.endsWith(`:${id}`)),
});

/** Where to go on reading on a day: after the last portion before it. */
export function continuesAt({ portions }: RamadanPlan, day: number) {
  for (let earlier = day - 1; earlier >= 1; earlier -= 1) {
    const portion = portions[earlier];
    if (portion) return after(portion.to);
  }
  return START;
}

/** What was not read yet: from which verse, and on which day it can begin. */
export function restOf(plan: RamadanPlan, today: number) {
  const read = Object.keys(plan.portions)
    .map(Number)
    .filter((day) => plan.done.includes(tickOf(day, READING)));
  const last = Math.max(0, ...read);
  return {
    from: last > 0 ? after(plan.portions[last]!.to) : START,
    // What was read today stays.
    day: Math.max(today, last + 1),
  };
}

/** Spreads it over the days until the end of the month. */
export function withSpread(plan: RamadanPlan, today: number, length: number): RamadanPlan {
  const { from, day } = restOf(plan, today);
  let next = plan;
  for (let number = day; number <= DAYS; number += 1) next = withPortion(next, number);
  return spread(from, length - day + 1).reduce(
    (all, portion, index) => withPortion(all, day + index, portion),
    next,
  );
}

/** If the month turns out to have only 29 days, what was planned for the 30th moves to the last one. */
export function fitted(plan: RamadanPlan, length: number): RamadanPlan {
  if (length >= DAYS) return plan;
  const { [length]: last, [DAYS]: late } = plan.portions;
  const tasks = plan.tasks.map((task) => (task.day === DAYS ? { ...task, day: length } : task));
  if (!late) return { ...plan, tasks };
  const joined = last && compare(last.from, late.from) <= 0 ? last.from : late.from;
  const portion = { from: joined, to: late.to };
  // Both portions have to be read for a tick.
  const cleared = withPortion(withPortion({ ...plan, tasks }, length), DAYS);
  return withPortion(cleared, length, portion);
}
