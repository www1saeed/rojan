import { MISSING_DAY_POLICIES, type Problem } from '@rojan/event-engine';
import type { Weekday } from '@rojan/calendar-core';
import type { ReactNode } from 'react';
import { useApp } from './context';
import { DateInput } from './DateInput';
import {
  canLackDay,
  monthDayOf,
  monthPositions,
  startWeekday,
  type EventDraft,
} from './event-draft';

/** How something repeats, once it does. */
export function RepeatFields(props: {
  draft: EventDraft;
  problem: Problem | null;
  set: (part: Partial<EventDraft>) => void;
}) {
  const { l10n, settings } = useApp();
  const { draft, problem, set } = props;
  const byMonth = draft.frequency === 'monthly' || draft.frequency === 'yearly';
  const first = startWeekday(draft);
  const { otherWeekdays } = draft;
  const positions = monthPositions(draft);
  return (
    <>
      {byMonth && (
        <p className="hint">
          {l10n.text('event.repeat.calendar', {
            calendar: l10n.text(`calendar.${draft.calendar}`),
          })}
        </p>
      )}
      {draft.frequency === 'weekly' && (
        <fieldset>
          <legend>{l10n.text('event.weekdays')}</legend>
          <div className="weekdays">
            {Array.from({ length: 7 }, (_, i) => ((settings.weekStart + i) % 7) as Weekday).map(
              (weekday) => (
                <label key={weekday} className="check">
                  <input
                    type="checkbox"
                    // The start decides about its own weekday.
                    disabled={weekday === first}
                    checked={weekday === first || otherWeekdays.includes(weekday)}
                    onChange={(e) =>
                      set({
                        otherWeekdays: e.target.checked
                          ? [...otherWeekdays, weekday]
                          : otherWeekdays.filter((other) => other !== weekday),
                      })
                    }
                  />
                  {l10n.weekday(weekday)}
                </label>
              ),
            )}
          </div>
        </fieldset>
      )}
      <div className="fields">
        <Labelled label={l10n.text('event.interval')}>
          <input
            inputMode="numeric"
            autoComplete="off"
            size={4}
            value={draft.interval}
            aria-invalid={problem === 'interval'}
            onChange={(e) => set({ interval: l10n.number(e.target.value) })}
          />
        </Labelled>
        {byMonth && positions.nth && (
          <Labelled label={l10n.text('event.monthDay')}>
            <select
              value={monthDayOf(draft)}
              onChange={(e) => set({ monthDay: e.target.value as EventDraft['monthDay'] })}
            >
              <option value="date">
                {l10n.text('event.monthDay.date', { day: draft.start.day })}
              </option>
              {(['nth', 'last'] as const).map((kind) => {
                const position = positions[kind];
                return (
                  position && (
                    <option key={kind} value={kind}>
                      {l10n.text(`event.monthDay.${position.nth}`, {
                        weekday: l10n.weekday(position.weekday),
                      })}
                    </option>
                  )
                );
              })}
            </select>
          </Labelled>
        )}
        {canLackDay(draft) && (
          <Labelled label={l10n.text('event.missingDay')}>
            <select
              value={draft.missingDay}
              onChange={(e) => set({ missingDay: e.target.value as EventDraft['missingDay'] })}
            >
              {MISSING_DAY_POLICIES.map((policy) => (
                <option key={policy} value={policy}>
                  {l10n.text(`event.missingDay.${policy}`)}
                </option>
              ))}
            </select>
          </Labelled>
        )}
        <Labelled label={l10n.text('event.repeatEnd')}>
          <select
            value={draft.endKind}
            onChange={(e) => set({ endKind: e.target.value as EventDraft['endKind'] })}
          >
            {(['never', 'count', 'until'] as const).map((kind) => (
              <option key={kind} value={kind}>
                {l10n.text(`event.repeatEnd.${kind}`)}
              </option>
            ))}
          </select>
        </Labelled>
        {draft.endKind === 'count' && (
          <Labelled label={l10n.text('event.count')}>
            <input
              inputMode="numeric"
              autoComplete="off"
              size={5}
              value={draft.count}
              aria-invalid={problem === 'count'}
              onChange={(e) => set({ count: l10n.number(e.target.value) })}
            />
          </Labelled>
        )}
      </div>
      {draft.endKind === 'until' && (
        <DateFieldset label={l10n.text('event.until')}>
          <DateInput
            calendar={draft.calendar}
            value={draft.until}
            invalid={problem === 'until'}
            onChange={(until) => set({ until })}
          />
        </DateFieldset>
      )}
    </>
  );
}

export const Labelled = ({ label, children }: { label: string; children: ReactNode }) => (
  <label>
    {label}
    {children}
  </label>
);

export const DateFieldset = ({ label, children }: { label: string; children: ReactNode }) => (
  <fieldset>
    <legend>{label}</legend>
    <div className="fields date-fields">{children}</div>
  </fieldset>
);
