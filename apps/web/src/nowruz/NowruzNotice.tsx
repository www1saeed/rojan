import { BellRing, Check, X } from 'lucide-react';
import { useMinute } from '../browser-state';
import { useApp } from '../context';
import { IconButton } from '../IconButton';
import { to } from '../pages/addresses';
import { useScience } from '../science/use-science';
import '../science/sky.css';
import type { Settings } from '../settings';
import { tasksOf } from './list';
import { LIST_TEXTS } from './list-texts';
import { DAY, noticeAt, nowruzAt, remaining, unitName } from './model';
import './notice.css';
import { TEXTS } from './texts';
import { useNow } from './use-now';
import { useNowruzReminder } from './use-reminder';

type OnChange = (change: Partial<Settings>) => void;

/** Above the month: how long it is until Nowruz, and then a greeting for thirteen days. */
export function NowruzNotice({ onChange }: { onChange: OnChange }) {
  const { settings } = useApp();
  const id = noticeAt(useMinute());
  // The theme of the start page has the same greeting.
  if (id?.endsWith('greeting') && !settings.themesOff.includes('persian')) return null;
  return id && id !== settings.nowruzHidden ? <Notice onChange={onChange} /> : null;
}

/** Counts the seconds, so it is there only when it is needed. */
function Notice({ onChange }: { onChange: OnChange }) {
  const { l10n, text } = useScience(TEXTS);
  const now = useNow();
  const { begun, ...nowruz } = nowruzAt(now);
  const { year, time } = nowruz;
  const reminder = useNowruzReminder(nowruz);
  const { settings } = useApp();
  const { text: listText } = useScience(LIST_TEXTS);
  const tasks = tasksOf(settings.nowruzList, nowruz);
  const done = tasks.filter((task) => task.done).length;
  const left = remaining(now, time);
  const clock = [left.hours, left.minutes, left.seconds]
    .map((value) => String(value).padStart(2, '0'))
    .join(':');
  return (
    <section className="sky nowruz-notice" aria-label={text('title', { year })}>
      <p>
        <a href={to('nowruz', l10n.locale)}>{text('title', { year })}</a>{' '}
        {begun ? (
          text('greeting')
        ) : (
          <>
            {text('until')}{' '}
            <strong role="timer">
              {time - now >= DAY
                ? `${l10n.number(left.days)} ${unitName(left.days, 'days', l10n.locale)}`
                : l10n.number(clock)}
            </strong>
            {tasks.length > 0 && (
              <>
                {' · '}
                <a href={to('nowruz', l10n.locale)}>
                  {listText('link')}: {listText('progress', { done, count: tasks.length })}
                </a>
              </>
            )}
          </>
        )}
      </p>
      {!begun && reminder.ready && (
        <button type="button" disabled={reminder.added} onClick={reminder.add}>
          {reminder.added ? (
            <Check size={18} aria-hidden="true" />
          ) : (
            <BellRing size={18} aria-hidden="true" />
          )}
          {text(reminder.added ? 'added' : 'remind')}
        </button>
      )}
      <IconButton
        icon={X}
        label={l10n.text('dismiss')}
        onClick={() => onChange({ nowruzHidden: noticeAt(now) ?? '' })}
      />
    </section>
  );
}
