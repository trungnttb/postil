import { useEffect, useRef, useState } from 'preact/hooks';
import type { Translate } from '../core/i18n.ts';
import { buildPrompt, type Note, type PromptNote } from '../core/prompt.ts';
import type { Settings } from '../core/settings.ts';
import { copyText } from './clipboard.ts';
import { Icon, TextBox } from './controls.tsx';
import { PromptDialog } from './prompt-dialog.tsx';

export interface Draft {
  /** Set when an existing note is being edited. */
  id?: number;
  quote: string;
  before: string;
  section: string;
  text: string;
  source?: boolean;
}

interface Props {
  t: Translate;
  settings: Settings;
  change(patch: Partial<Settings>): void;
  file: string;
  notes: Note[];
  draft: Draft | null;
  setDraft(draft: Draft | null): void;
  setNotes(notes: Note[]): void;
  onSave(): void;
  /** Note to point out, after its passage was clicked in the document. */
  current: number | null;
  /** Undefined when the passage is no longer in the document. */
  locate(note: Note): { line?: number } | undefined;
  goTo(note: Note): void;
}

type Target = number | 'all' | 'draft';
type Outcome = { target: Target; ok: boolean } | null;

export function NotesTab({ t, settings, change, file, notes, draft, setDraft, setNotes, onSave, current, locate, goTo }: Props) {
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [setup, setSetup] = useState(false);
  const [removed, setRemoved] = useState<Note[] | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const opening = settings.promptOpening ?? t('prompt.sampleOpening');
  const closing = settings.promptClosing ?? t('prompt.sampleClosing');
  const promptFor = (list: Note[]) => buildPrompt(list.map((n): PromptNote => ({ ...n, line: locate(n)?.line })), file, opening, closing);

  const draftKey = draft && `${draft.id ?? ''}${draft.quote}`;
  useEffect(() => {
    if (draftKey) box.current?.focus({ preventScroll: true });
  }, [draftKey]);

  useEffect(() => {
    if (!removed) return;
    const timer = setTimeout(() => setRemoved(null), 8000);
    return () => clearTimeout(timer);
  }, [removed]);

  useEffect(() => {
    if (current !== null) document.querySelector('.card[data-current=true]')?.scrollIntoView({ block: 'nearest' });
  }, [current]);

  useEffect(() => {
    // A failed copy stays on screen, since the user still has to copy the text by hand.
    if (!outcome?.ok) return;
    const timer = setTimeout(() => setOutcome(null), 1800);
    return () => clearTimeout(timer);
  }, [outcome]);

  const copy = async (target: Target, list: Note[]) => setOutcome({ target, ok: await copyText(promptFor(list)) });
  const save = () => {
    if (!draft?.text.trim()) return;
    onSave();
    setOutcome(null);
  };
  const remove = (id: number) => {
    setRemoved(notes);
    setNotes(notes.filter((n) => n.id !== id));
    setOutcome(null);
  };
  const draftNote = draft?.text.trim() ? { ...draft, id: draft.id ?? 0, text: draft.text.trim() } : null;
  const listFor = (target: Target) => (target === 'all' ? notes : target === 'draft' ? [draftNote].filter((n) => n !== null) : notes.filter((n) => n.id === target));
  const failed = outcome && !outcome.ok ? listFor(outcome.target) : [];
  const copyButton = (target: Target, label: string, disabled = false) => {
    const copied = Boolean(outcome?.ok && outcome.target === target);
    const text = copied ? t('doc.copied') : label;
    return (
      <button type="button" class="mini" data-ok={copied} title={text} aria-label={text} disabled={disabled} onClick={() => void copy(target, listFor(target))}>
        <Icon name={copied ? 'copied' : 'copy'} />
      </button>
    );
  };

  return (
    <>
      <div class="ntools">
        <button type="button" class="sub-b" aria-haspopup="dialog" onClick={() => setSetup(true)}>
          <Icon name="settings" />
          {t('prompt.settings')}
        </button>
        {notes.length > 1 && copyButton('all', t('note.copyAll'))}
      </div>
      {draft && (
        <div class="card">
          <div class="q" data-static>{draft.quote}</div>
          <textarea
            ref={box}
            class="css compose"
            aria-label={t('note.text')}
            placeholder={t('note.placeholder')}
            value={draft.text}
            onInput={(e) => setDraft({ ...draft, text: e.currentTarget.value })}
            onKeyDown={(e) => {
              // While an input method is composing, both keys belong to its suggestions.
              if (e.isComposing) return;
              if (e.key === 'Escape') setDraft(null);
              if (e.key !== 'Enter' || e.shiftKey) return;
              e.preventDefault();
              save();
            }}
          />
          <div class="nacts">
            <span class="lab">{t('note.newline')}</span>
            {copyButton('draft', t('note.copy'), !draftNote)}
            <button type="button" class="mini" title={t('note.cancel')} aria-label={t('note.cancel')} onClick={() => setDraft(null)}><Icon name="close" /></button>
            <button type="button" class="mini go" title={`${t('note.save')} (Enter)`} aria-label={t('note.save')} disabled={!draftNote} onClick={save}><Icon name="check" /></button>
          </div>
        </div>
      )}
      {!notes.length && !draft && <p class="empty">{t('note.empty')}</p>}
      {notes.filter((n) => n.id !== draft?.id).map((note) => {
        const found = locate(note);
        return (
          <div class="card" key={note.id} data-current={note.id === current}>
            <div class="ch">
              <b>{note.section}</b>
              {copyButton(note.id, t('note.copy'))}
              <button type="button" class="mini" title={t('note.edit')} aria-label={t('note.edit')} onClick={() => {
                onSave();
                setDraft({ ...note });
              }}><Icon name="edit" /></button>
              <button type="button" class="mini" title={t('note.delete')} aria-label={t('note.delete')} onClick={() => remove(note.id)}><Icon name="trash" /></button>
            </div>
            {found ? <button type="button" class="q" title={t('note.goTo')} onClick={() => goTo(note)}>{note.quote}</button> : <div class="q" data-static>{note.quote}</div>}
            {!found && <p class="lab help">{t('note.lost')}</p>}
            <p>{note.text}</p>
          </div>
        );
      })}
      {removed && (
        <div class="undo" role="status">
          <span>{t('note.deleted')}</span>
          <button
            type="button"
            onClick={() => {
              // Only the missing note returns: others may have been added or edited since.
              const kept = new Set(notes.map((n) => n.id));
              setNotes([...notes, ...removed.filter((n) => !kept.has(n.id))].sort((a, b) => a.id - b.id));
              setRemoved(null);
            }}
          >
            {t('note.undo')}
          </button>
        </div>
      )}
      {failed.length > 0 && <TextBox label={t('note.manual')} class="manual" value={promptFor(failed)} />}
      {setup && <PromptDialog t={t} opening={opening} closing={closing} preview={promptFor(notes.length ? notes : listFor('draft'))} change={change} onClose={() => setSetup(false)} />}
    </>
  );
}
