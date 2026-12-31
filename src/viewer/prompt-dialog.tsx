import { useLayoutEffect, useRef } from 'preact/hooks';
import type { Translate } from '../core/i18n.ts';
import type { Settings } from '../core/settings.ts';
import { Icon, TextBox } from './controls.tsx';

interface Props {
  t: Translate;
  opening: string;
  closing: string;
  preview: string;
  change(patch: Partial<Settings>): void;
  onClose(): void;
}

export function PromptDialog({ t, opening, closing, preview, change, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => dialog.current!.showModal(), []);
  return (
    <dialog
      ref={dialog}
      class="dlg"
      aria-label={t('prompt.settings')}
      onClose={onClose}
      // Clicks on the backdrop report the dialog itself as their target.
      onMouseDown={(e) => e.target === e.currentTarget && e.currentTarget.close()}
    >
      <div class="dlg-in">
        <header>
          <b>{t('prompt.settings')}</b>
          <button type="button" class="mini" title={t('zoom.close')} aria-label={t('zoom.close')} onClick={() => dialog.current!.close()}><Icon name="close" /></button>
        </header>
        <div class="dlg-cols">
          <div>
            <TextBox label={t('prompt.opening')} class="ptx" value={opening} onChange={(promptOpening) => change({ promptOpening })} />
            <TextBox label={t('prompt.closing')} class="ptx closing" value={closing} onChange={(promptClosing) => change({ promptClosing })} />
            <p class="lab help">{t('prompt.help')}</p>
            <button type="button" class="sub-b" onClick={() => change({ promptOpening: null, promptClosing: null })}>{t('prompt.sample')}</button>
          </div>
          <TextBox label={t('prompt.preview')} class="preview" value={preview} />
        </div>
      </div>
    </dialog>
  );
}
