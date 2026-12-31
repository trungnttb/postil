import { LANGUAGE_NAMES, LANGUAGE_TAGS, type Locale, type Translate } from '../core/i18n.ts';
import { DENSITY, resetDisplay, type Accent, type Language, type Settings } from '../core/settings.ts';
import { Field, Labelled, Slider, Switch, TextBox } from './controls.tsx';

interface Props {
  t: Translate;
  settings: Settings;
  change(patch: Partial<Settings>): void;
}

/** One color for plain accents; paper and accent for the schemes that also change the background. */
const SWATCHES: Record<Accent, [string, string?]> = {
  blue: ['#0a64d6'],
  purple: ['#7d38b5'],
  green: ['#1b7340'],
  slate: ['#eef1f5', '#475569'],
  coffee: ['#f1e9de', '#7b4a2b'],
  catppuccin: ['#e6e9ef', '#8839ef'],
  rose: ['#f2e9e1', '#a3465f'],
};

export function LookTab({ t, settings: s, change }: Props) {
  return (
    <>
      <Field label={t('look.language')}>
        <select class="lang" aria-label={t('look.language')} value={s.language} onChange={(e) => change({ language: e.currentTarget.value as Language })}>
          <option value="auto">{t('look.language.auto')}</option>
          {Object.entries(LANGUAGE_NAMES).map(([code, name]) => (
            <option key={code} value={code} lang={LANGUAGE_TAGS[code as Locale]}>{name}</option>
          ))}
        </select>
      </Field>
      <Labelled label={t('look.outline')} value={s.outline} options={[['full', t('look.outline.full')], ['rail', t('look.outline.rail')]]} onPick={(outline) => change({ outline, sideOpen: true })} />
      <Labelled label={t('look.density')} value={s.density} options={[['roomy', t('look.density.roomy')], ['compact', t('look.density.compact')]]} onPick={(density) => change({ density, ...DENSITY[density] })} />
      <Labelled label={t('look.mode')} value={s.mode} options={[['auto', t('look.mode.auto')], ['light', t('look.mode.light')], ['dark', t('look.mode.dark')]]} onPick={(mode) => change({ mode })} />
      <Field label={t('look.accent')} value={t(`accent.${s.accent}`)}>
        <div class="sw" role="group" aria-label={t('look.accent')}>
          {(Object.keys(SWATCHES) as Accent[]).map((accent) => {
            const [a, b = a] = SWATCHES[accent];
            return (
              <button type="button" key={accent} title={t(`accent.${accent}`)} aria-label={t(`accent.${accent}`)} aria-pressed={accent === s.accent} onClick={() => change({ accent })}>
                <span class="half" style={{ '--a': a, '--b': b }} />
              </button>
            );
          })}
        </div>
      </Field>
      <Labelled label={t('look.font')} value={s.font} options={[['sans', t('look.font.sans')], ['serif', t('look.font.serif')], ['mono', t('look.font.mono')]]} onPick={(font) => change({ font })} />
      <Slider label={t('look.size')} value={s.size} unit=" px" min={13} max={22} step={1} onChange={(size) => change({ size })} />
      <Slider label={t('look.width')} value={s.width} unit=" px" min={520} max={960} step={20} onChange={(width) => change({ width })} />
      <Slider label={t('look.lineHeight')} value={s.lineHeight} min={1.4} max={2} step={0.05} onChange={(lineHeight) => change({ lineHeight })} />
      <TextBox label={t('look.css')} value={s.css} placeholder=".doc h2 { color: teal }" onChange={(css) => change({ css })} />
      <Reset t={t} settings={s} change={change} />
    </>
  );
}

export function ContentTab({ t, settings: s, change }: Props) {
  return (
    <>
      <div>
        <Switch label={t('content.mark')} on={s.markChanges} onFlip={() => change({ markChanges: !s.markChanges })} />
        <Switch label={t('content.reload')} on={s.autoReload} onFlip={() => change({ autoReload: !s.autoReload })} />
        <Switch label={t('content.place')} on={s.rememberPlace} onFlip={() => change({ rememberPlace: !s.rememberPlace })} />
        <Switch label={t('content.number')} on={s.numberHeadings} onFlip={() => change({ numberHeadings: !s.numberHeadings })} />
        <Switch label={t('content.block')} on={s.blockOutside} onFlip={() => change({ blockOutside: !s.blockOutside })} />
      </div>
      <Labelled label={t('content.diagrams')} value={s.diagramsAsCode} options={[[false, t('content.diagrams.picture')], [true, t('content.diagrams.code')]]} onPick={(diagramsAsCode) => change({ diagramsAsCode })} />
      <Labelled label={t('content.code')} value={s.wrapCode} options={[[false, t('content.code.scroll')], [true, t('content.code.wrap')]]} onPick={(wrapCode) => change({ wrapCode })} />
      <Labelled label={t('content.footnotes')} value={s.sideNotes} options={[[false, t('content.footnotes.end')], [true, t('content.footnotes.side')]]} onPick={(sideNotes) => change({ sideNotes })} />
      <Labelled label={t('content.breaks')} value={s.keepBreaks} options={[[false, t('content.breaks.join')], [true, t('content.breaks.keep')]]} onPick={(keepBreaks) => change({ keepBreaks })} />
      <Labelled label={t('content.depth')} value={s.outlineDepth} options={[[2, t('content.depth.level', { n: 2 })], [3, t('content.depth.level', { n: 3 })]]} onPick={(outlineDepth) => change({ outlineDepth })} />
      <Reset t={t} settings={s} change={change} />
    </>
  );
}

function Reset({ t, settings, change }: Props) {
  return (
    <button type="button" class="sub-b" onClick={() => change(resetDisplay(settings))}>
      {t('look.reset')}
    </button>
  );
}

