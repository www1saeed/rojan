import { useApp } from '../context';
import { useScience } from '../science/use-science';
import { nowruzEvent, type Nowruz } from './model';
import { TEXTS } from './texts';

/** Whether the moment is one of the user's events, and how it becomes one. */
export function useNowruzReminder(nowruz: Nowruz) {
  const { personal, change } = useApp();
  const { text } = useScience(TEXTS);
  const ready = personal.status === 'ready';
  const create = () =>
    nowruzEvent(nowruz, text('eventTitle', { year: nowruz.year }), new Date().toISOString());
  return {
    ready,
    added: ready && personal.data.events.some(({ id }) => id === `nowruz-${nowruz.year}`),
    create,
    add: () => void change({ events: { put: [create()] } }, text('added')),
  };
}
