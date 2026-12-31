import { instance } from '@viz-js/viz';
import { failure, INK, register } from './registry.ts';

register('graphviz', async (code, { dark }) => {
  const ink = dark ? INK.dark : INK.light;
  // Defaults only: a graph that sets its own colors keeps them.
  const viz = await instance();
  const result = viz.render(code, {
    format: 'svg',
    graphAttributes: { bgcolor: 'transparent', fontname: 'Helvetica', fontcolor: ink.text },
    nodeAttributes: { fontname: 'Helvetica', color: ink.line, fontcolor: ink.text },
    edgeAttributes: { fontname: 'Helvetica', color: ink.line, fontcolor: ink.text },
  });
  if (result.status === 'success') return result.output;
  if (!result.errors.length) throw failure('diagram.unknown');
  throw new Error(result.errors.map((e) => e.message).join('; '));
});
