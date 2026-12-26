import { platform } from '@platform';
import { Download, UsersRound } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context';
import { useFiles } from '../files';
import { ShareButton } from '../share/ShareButton';
import { IconButton } from '../IconButton';
import { groupsOf, isKnownGroup } from '../people/model';
import { TEXTS as PEOPLE } from '../people/texts';
import { useScience } from '../science/use-science';
import type { ImageFile } from '../platform/types';
import type { Format } from './card';
import { loadFont } from './fonts';
import type { Design } from './design/model';
import { fontsOf, pictureOf, thumbnailOf } from './design/paint';
import { fileNameOf, MOST, recipientsFrom, recipientsOf, withNames, type Recipient } from './many';
import type { Occasion } from './motif';
import { TEXTS } from './texts';

const REST = 400;

/** One design, and a picture of its own for each person. */
export function ManyCards(props: {
  occasion: Occasion;
  format: Format;
  /** Changes when the card changes. */
  designFor: (recipient: Recipient) => Design;
}) {
  const { occasion, format, designFor } = props;
  const { personal, today } = useApp();
  const { l10n, text } = useScience(TEXTS);
  const { text: people } = useScience(PEOPLE);
  const files = useFiles();
  const [open, setOpen] = useState(false);
  const [names, setNames] = useState('');
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pictures, setPictures] = useState<ReadonlyMap<string, string>>(new Map());

  const { events } = personal.data;
  const known = useMemo(() => recipientsOf(events, today, occasion), [events, today, occasion]);
  const recipients = useMemo(() => recipientsFrom(names, known), [names, known]);
  const lines = names.split('\n').filter((name) => name.trim()).length;

  useEffect(() => {
    if (!open || recipients.length === 0) return;
    let wanted = true;
    const timer = window.setTimeout(() => {
      void (async () => {
        await Promise.all(fontsOf(designFor(recipients[0]!)).map(loadFont));
        const drawn = new Map<string, string>();
        for (const recipient of recipients) {
          if (!wanted) return;
          drawn.set(recipient.name, thumbnailOf(designFor(recipient)));
          setPictures(new Map(drawn));
          // The page stays usable between two pictures.
          await new Promise((resolve) => setTimeout(resolve));
        }
      })().catch(() => setFailed(true));
    }, REST);
    return () => {
      wanted = false;
      window.clearTimeout(timer);
    };
  }, [open, recipients, designFor]);

  const fileFor = async (recipient: Recipient): Promise<ImageFile> => {
    // Before the design, because the places of a template depend on the fonts.
    await Promise.all(fontsOf(designFor(recipient)).map(loadFont));
    return {
      name: fileNameOf(occasion, recipient.name),
      type: 'image/png',
      data: await pictureOf(designFor(recipient), format),
    };
  };
  const attempt = async (task: () => Promise<void>) => {
    setFailed(false);
    setBusy(true);
    try {
      await task();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  const { save } = files;
  const { saveAll } = platform.files;
  const groups = groupsOf(events).filter((group) => known.some((item) => item.group === group));
  const add = (wanted: readonly Recipient[]) =>
    setNames(
      withNames(
        names,
        wanted.map(({ name }) => name),
      ),
    );

  return (
    <details className="panel many-cards" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        <UsersRound size={18} aria-hidden="true" />
        {text('many')}
      </summary>
      <p className="hint">{text('manyHint')}</p>
      {known.length > 0 && (
        <div role="group" aria-label={text('manyFrom')} className="many-groups">
          <button type="button" className="chip" onClick={() => add(known)}>
            {people('group.all')} ({l10n.number(known.length)})
          </button>
          {groups.map((group) => {
            const members = known.filter((item) => item.group === group);
            return (
              <button key={group} type="button" className="chip" onClick={() => add(members)}>
                <bdi>{isKnownGroup(group) ? people(`group.${group}`) : group}</bdi> (
                {l10n.number(members.length)})
              </button>
            );
          })}
        </div>
      )}
      <label className="many-names">
        {text('manyNames')}
        <textarea
          rows={5}
          dir="auto"
          autoComplete="off"
          maxLength={5000}
          value={names}
          onChange={(e) => setNames(e.target.value)}
        />
      </label>
      <p role="status" className="hint">
        {recipients.length > 0 && text('manyCount', { count: recipients.length })}
        {lines > MOST && ` ${text('manyMost', { count: MOST })}`}
      </p>
      {recipients.length > 0 && (
        <>
          {saveAll && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void attempt(async () => {
                  // One after the other: all pictures at once would need much memory.
                  for (const recipient of recipients) await saveAll(await fileFor(recipient));
                })
              }
            >
              <Download size={18} aria-hidden="true" />
              {text('manySave')}
            </button>
          )}
          <ul>
            {recipients.map((recipient) => {
              const { name } = recipient;
              const picture = pictures.get(name);
              return (
                <li key={name}>
                  {picture ? (
                    <img src={picture} width={72} height={90} alt="" />
                  ) : (
                    <span className="many-empty" />
                  )}
                  <bdi>{name}</bdi>
                  <ShareButton
                    title={name}
                    className="icon-button"
                    label={text('manyShareOne', { name })}
                    iconOnly
                    content={() => ({
                      name: fileNameOf(occasion, name),
                      picture: async () => (await fileFor(recipient)).data,
                    })}
                  />
                  <IconButton
                    icon={Download}
                    label={text('manySaveOne', { name })}
                    disabled={busy}
                    onClick={() => void attempt(async () => save(await fileFor(recipient)))}
                  />
                </li>
              );
            })}
          </ul>
        </>
      )}
      <p role="alert" className="error">
        {failed ? text('failed') : files.problem}
      </p>
    </details>
  );
}
