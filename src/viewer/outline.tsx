import type { Translate } from '../core/i18n.ts';
import type { Settings } from '../core/settings.ts';
import type { Heading } from './document-view.ts';

interface Props {
  t: Translate;
  settings: Settings;
  headings: Heading[];
  /** Id of the heading being read. */
  active: string;
  goTo(heading: Heading): void;
}

const labelOf = (h: Heading, settings: Settings) => (settings.numberHeadings && h.number ? `${h.number}  ${h.text}` : h.text);
const entry = (h: Heading, { active, goTo }: Props) => ({
  type: 'button' as const,
  'data-l': h.depth >= 2 ? '3' : '2',
  'aria-current': h.id === active,
  onClick: () => goTo(h),
});

/** The outline as a narrow strip of lines that shows its texts on hover. */
export function Rail(props: Props) {
  const { t, settings, headings } = props;
  return (
    <nav class="rail" aria-label={t('outline.title')}>
      {headings.map((h, i) => (
        <button key={`${h.id}${i}`} {...entry(h, props)} aria-label={h.text}>
          <span class="t" />
          <span class="x">{labelOf(h, settings)}</span>
        </button>
      ))}
    </nav>
  );
}

export function Outline(props: Props & { width: number; filter: string; setFilter(filter: string): void }) {
  const { t, settings, headings, width, filter, setFilter } = props;
  const shown = headings.filter((h) => h.text.toLowerCase().includes(filter.trim().toLowerCase()));
  return (
    <nav class="side" aria-label={t('outline.title')} style={{ width: `${width}px` }}>
      <input class="find" type="search" aria-label={t('outline.filter')} placeholder={t('outline.filter')} value={filter} onInput={(e) => setFilter(e.currentTarget.value)} />
      <div class="ol">
        {shown.map((h, i) => (
          <button key={`${h.id}${i}`} {...entry(h, props)}>
            {labelOf(h, settings)}
            {settings.markChanges && h.changed && <span class="dot" role="img" aria-label={t('changes.has')} />}
          </button>
        ))}
      </div>
      {!shown.length && <p class="empty">{t(headings.length ? 'outline.none' : 'outline.empty')}</p>}
    </nav>
  );
}
