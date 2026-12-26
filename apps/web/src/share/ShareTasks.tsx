import type { Task } from '@rojan/event-engine';
import { useScience } from '../science/use-science';
import { ShareLink } from './ShareLink';
import { linkToTasks } from './task-link';
import { TEXTS } from './texts';

/** Makes a link that holds a copy of one task, or of a list with its open tasks. */
export function ShareTasks(props: {
  /** The name of the list; without it, there is one task. */
  name?: string;
  tasks: readonly Task[];
  unsaved?: () => boolean;
}) {
  const { name, tasks, unsaved } = props;
  const { l10n, text } = useScience(TEXTS);
  return (
    <ShareLink
      title={name ?? tasks[0]!.title}
      hint={text('hintTasks')}
      unsaved={unsaved}
      link={() => {
        const { url, withoutNotes, left, tooLong } = linkToTasks({ name, tasks }, l10n.locale);
        const notes = [
          ...(withoutNotes ? [text('withoutNotes')] : []),
          ...(left > 0 ? [text('left', { count: left })] : []),
          ...(tooLong ? [text('tooLong')] : []),
        ];
        return { url, note: notes.join(' ') };
      }}
    />
  );
}
