import type { ComponentChildren } from 'preact';
import type { Translate } from '../core/i18n.ts';
import { Choice, Icon } from './controls.tsx';

interface Props {
  t: Translate;
  name: string;
  path: string;
  /** Number of changed blocks to announce. */
  changes: number;
  notes: number;
  reading: boolean;
  outlineOpen: boolean;
  /** Which side of the right panel is open, if any. */
  panel: 'notes' | 'settings' | null;
  onOutline(): void;
  onNextChange(): void;
  onClearChanges(): void;
  onView(reading: boolean): void;
  onPdf(): void;
  onTheme(): void;
  onPanel(panel: 'notes' | 'settings'): void;
}

function Tool({ icon, title, label = title, pressed, onClick, children }: { icon: Parameters<typeof Icon>[0]['name']; title: string; label?: string; pressed?: boolean; onClick(): void; children?: ComponentChildren }) {
  return (
    <button type="button" class="ib" aria-label={label} title={title} aria-pressed={pressed} onClick={onClick}>
      <Icon name={icon} />
      {children}
    </button>
  );
}

export function Toolbar({ t, name, path, changes, notes, reading, outlineOpen, panel, ...on }: Props) {
  return (
    <header class="bar">
      <Tool icon="outline" title={t('toolbar.outline')} pressed={outlineOpen} onClick={on.onOutline} />
      <div class="titles">
        <div class="name">{name}</div>
        <div class="path">{path}</div>
      </div>
      {changes > 0 && (
        <div class="changes">
          <button type="button" class="next" title={t('changes.next')} onClick={on.onNextChange}>
            <span class="dot" />
            <span class="w">{t('changes.count', { n: changes })}</span>
            <Icon name="down" />
          </button>
          <button type="button" class="mini" aria-label={t('changes.clear')} title={t('changes.clear')} onClick={on.onClearChanges}><Icon name="close" /></button>
        </div>
      )}
      <Choice label={t('toolbar.view')} value={reading} options={[[true, t('view.read')], [false, t('view.source')]]} onPick={on.onView} />
      <Tool icon="pdf" title={t('toolbar.pdf')} onClick={on.onPdf} />
      <Tool icon="theme" title={t('toolbar.theme')} onClick={on.onTheme} />
      <Tool icon="note" title={t('toolbar.notes')} label={notes ? `${t('toolbar.notes')} (${notes})` : undefined} pressed={panel === 'notes'} onClick={() => on.onPanel('notes')}>
        {notes > 0 && <span class="count">{notes}</span>}
      </Tool>
      <Tool icon="settings" title={t('toolbar.settings')} pressed={panel === 'settings'} onClick={() => on.onPanel('settings')} />
    </header>
  );
}
