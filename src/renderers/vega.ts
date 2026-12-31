import * as vega from 'vega';
import { compile, type TopLevelSpec } from 'vega-lite';
import { expressionInterpreter } from 'vega-interpreter';
import { isOutside } from '../core/outside.ts';
import { failure, INK, register } from './registry.ts';

register('vega', async (code, { dark, outside }) => {
  const ink = dark ? INK.dark : INK.light;
  const config = {
    background: 'transparent',
    axis: { labelColor: ink.text, titleColor: ink.text, domainColor: ink.line, tickColor: ink.line, gridOpacity: 0.25 },
    legend: { labelColor: ink.text, titleColor: ink.text },
    title: { color: ink.text },
  };
  const input = JSON.parse(code) as { $schema?: string; config?: object };
  const isVega = /\/vega\/v/.test(input.$schema ?? '');
  const spec = isVega ? (input as vega.Spec) : compile({ ...input, config: { ...config, ...input.config } } as TopLevelSpec).spec;
  // Extension pages forbid eval, so expressions run through the interpreter.
  const runtime = vega.parse(spec, isVega ? (config as vega.Config) : undefined, { ast: true });
  // Vega reports data-flow errors to its logger instead of rejecting.
  let failed: unknown;
  const logger = vega.logger(vega.Error);
  logger.error = (...args: readonly unknown[]) => ((failed ??= args[0]), logger);
  // Documents may come from anywhere: a chart must not make the browser fetch addresses it names.
  const loader = vega.loader();
  const refuse = () => Promise.reject((failed = failure('diagram.blocked')));
  const { sanitize } = loader;
  if (!outside) loader.load = refuse;
  if (!outside) loader.sanitize = (uri, options) => ((options as { context?: string }).context !== 'href' && isOutside(uri) ? refuse() : sanitize.call(loader, uri, options));
  const view = new vega.View(runtime, { expr: expressionInterpreter, renderer: 'none', loader, logger });
  const svg = await view.toSVG();
  view.finalize();
  if (failed) throw failed instanceof Error ? failed : new Error(String(failed));
  return svg;
});
