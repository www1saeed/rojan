import { platform } from '@platform';
import { CopyPlus, Download, FolderOpen, Images, Share2, Trash2, Undo2, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { engine } from '../../calendar';
import { useApp } from '../../context';
import { useFiles } from '../../files';
import { useScience } from '../../science/use-science';
import { IconButton } from '../../IconButton';
import type { TextFile } from '../../platform/types';
import { dayToIso } from '@rojan/event-engine';
import { TEXTS } from '../texts';
import { readCards, writeCards } from './card-file';
import { newId, type Design } from './model';
import { loadFont } from '../fonts';
import { fontsOf, thumbnailOf } from './paint';
import { cardStore, type DeletedCard, type SavedCard } from './store';
import { DESIGN_TEXTS } from './texts';

/** A card in the designer. It is stored with its first change. */
export type OpenCard = Omit<SavedCard, 'changed' | 'thumbnail'>;

const REST = 500;
const LARGEST_FILE = 300 * 1024 * 1024;

/** The cards of this device, and the one that is being changed. */
export function useSavedCards() {
  const [cards, setCards] = useState<readonly SavedCard[]>([]);
  const [state, setState] = useState<'saved' | 'failed'>();
  const waiting = useRef<OpenCard>(undefined);
  const timer = useRef<number>(undefined);

  const reload = useCallback(
    () =>
      cardStore.list().then(setCards, () => {
        // Without storage, for example in a private window, cards can still be made and shared.
      }),
    [],
  );
  useEffect(() => void reload(), [reload]);

  // One after the other, so that an older state never replaces a newer one.
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const store = useCallback(() => {
    window.clearTimeout(timer.current);
    const card = waiting.current;
    if (!card) return;
    waiting.current = undefined;
    queue.current = queue.current.then(async () => {
      try {
        await cardStore.save({ ...card, changed: Date.now(), thumbnail: thumbnailOf(card.design) });
        setState('saved');
      } catch {
        setState('failed');
      }
      await reload();
    });
  }, [reload]);
  /** Stores a card as soon as nothing changes for a moment. */
  const keep = useCallback(
    (card: OpenCard) => {
      waiting.current = card;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(store, REST);
    },
    [store],
  );
  useEffect(() => {
    // Nothing is lost when the page goes away.
    window.addEventListener('pagehide', store);
    return () => {
      window.removeEventListener('pagehide', store);
      store();
    };
  }, [store]);

  /** Waits until everything is stored. */
  const settled = useCallback(async () => {
    store();
    await queue.current;
  }, [store]);

  return { cards, state, setState, keep, store, reload, settled };
}

/** What has been designed before. A button opens it, so that the templates come first. */
export function SavedCards(props: {
  cards: readonly SavedCard[];
  onOpen: (card: OpenCard, selected?: string) => void;
  onReload: () => Promise<void>;
  /** Cards came from a file, so what the page still knows of a card may be old. */
  onLoaded: () => void;
  settled: () => Promise<void>;
}) {
  const { cards, onOpen, onReload, onLoaded, settled } = props;
  const { text: cardText } = useScience(TEXTS);
  const { l10n, text } = useScience(DESIGN_TEXTS);
  const [deleted, setDeleted] = useState<DeletedCard>();
  const [failed, setFailed] = useState(false);
  const [report, setReport] = useState<{ readonly text: string; readonly problem?: true }>();
  const dialog = useRef<HTMLDialogElement>(null);
  const { today } = useApp();
  const { save, share, problem } = useFiles();

  const attempt = async (task: () => Promise<unknown>) => {
    setFailed(false);
    try {
      // Otherwise a card that is still being stored would come back.
      await settled();
      await task();
    } catch {
      setFailed(true);
    }
    await onReload();
  };
  /** The texts keep their places, and the name is the first one to change. */
  const copy = (card: SavedCard) => {
    const { parts } = card.design;
    const texts = parts.filter((part) => part.kind === 'text');
    const first = texts.find(({ role }) => role === 'name') ?? texts[0];
    onOpen({ ...card, id: newId() }, first?.id);
  };
  const hand = async (to: (file: TextFile) => void) => {
    setReport(undefined);
    try {
      // The last change may still be on its way.
      await settled();
      to({
        name: `rojan-cards-${dayToIso(engine, today)}.json`,
        text: writeCards(await cardStore.all(), new Date().toISOString()),
        type: 'application/json',
      });
    } catch {
      setReport({ text: l10n.text('file.failed'), problem: true });
    }
  };
  const load = async (file: File) => {
    setReport(undefined);
    setDeleted(undefined);
    const found =
      file.size > LARGEST_FILE
        ? ({ problem: 'not-cards' } as const)
        : // A file that cannot be read any more is not one with cards either.
          readCards(await file.text().catch(() => ''));
    if ('problem' in found) {
      setReport({ text: text(`file.${found.problem}`), problem: true });
      return;
    }
    await attempt(async () => {
      const count = await cardStore.add(found.cards, found.photos);
      onLoaded();
      const counted = Object.entries({ ...count, skipped: found.skipped })
        .filter(([, number]) => number > 0)
        .map(([key, number]) => text(`file.${key as 'added'}`, { count: number }));
      setReport({ text: counted.join(' ') || text('file.empty') });
    });
  };
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        <Images size={18} aria-hidden="true" />
        {text('mine')}
        {cards.length > 0 && <span className="saved-count">{l10n.number(cards.length)}</span>}
      </button>
      <dialog ref={dialog} aria-labelledby="saved-cards">
        <div className="saved-cards">
          <header>
            <h2 id="saved-cards">{text('mine')}</h2>
            <IconButton
              icon={X}
              label={l10n.text('dismiss')}
              onClick={() => dialog.current?.close()}
            />
          </header>
          {cards.length > 0 && (
            <ul>
              {cards.map((card) => {
                const name = nameOf(card.design) || cardText(`occasion.${card.occasion}`);
                return (
                  <li key={card.id}>
                    <button type="button" className="saved-card" onClick={() => onOpen(card)}>
                      <img src={card.thumbnail} width={108} height={135} alt="" />
                      <span>{name}</span>
                    </button>
                    <div>
                      <IconButton
                        icon={CopyPlus}
                        label={text('forSomebody', { name })}
                        onClick={() => copy(card)}
                      />
                      <IconButton
                        icon={Trash2}
                        label={text('deleteCard', { name })}
                        onClick={() =>
                          void attempt(async () => setDeleted(await cardStore.remove(card.id)))
                        }
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <p role="status" className="saved-deleted">
            {deleted && (
              <>
                {text('deleted')}
                <button
                  type="button"
                  onClick={() =>
                    void attempt(async () => {
                      await cardStore.save(deleted.card, deleted.photos);
                      setDeleted(undefined);
                    })
                  }
                >
                  <Undo2 size={16} aria-hidden="true" />
                  {l10n.text('undo')}
                </button>
              </>
            )}
          </p>
          <p role="alert" className="error">
            {failed && text('keepFailed')}
          </p>
          <div className="saved-file">
            {cards.length > 0 && (
              <>
                <button type="button" onClick={() => void hand(save)}>
                  <Download size={18} aria-hidden="true" />
                  {text('file.save')}
                </button>
                {share && (
                  <button type="button" onClick={() => void hand(share)}>
                    <Share2 size={18} aria-hidden="true" />
                    {text('file.share')}
                  </button>
                )}
              </>
            )}
            <label className="file button-like">
              <FolderOpen size={18} aria-hidden="true" />
              {text('file.load')}
              <input
                className="visually-hidden"
                type="file"
                accept={platform.files.accept?.backup}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  // Allow choosing the same file again.
                  e.target.value = '';
                  if (file) void load(file);
                }}
              />
            </label>
          </div>
          <p role="status">{!report?.problem && report?.text}</p>
          <p role="alert" className="error">
            {report?.problem ? report.text : problem}
          </p>
          <p className="hint">{text('mineHint')}</p>
        </div>
      </dialog>
    </>
  );
}

/** The name on the card, or its first words. */
function nameOf({ parts }: Design): string {
  const texts = parts.filter((part) => part.kind === 'text');
  const part = texts.find(({ role, text }) => role === 'name' && text.trim()) ?? texts[0];
  return part?.text.trim().replace(/\s+/g, ' ') ?? '';
}

/** Photos and fonts have to be there before a card can be drawn. */
export const ready = (design: Design) =>
  Promise.all([cardStore.recall(design).catch(() => undefined), ...fontsOf(design).map(loadFont)]);
