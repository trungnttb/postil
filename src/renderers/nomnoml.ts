import nomnoml from 'nomnoml';
import { INK, register } from './registry.ts';

register('nomnoml', async (code, { dark }) => {
  const ink = dark ? INK.dark : INK.light;
  // Placed first, so directives in the document win.
  return nomnoml.renderSvg(`#stroke: ${ink.text}\n#fill: ${ink.fill}\n#lineWidth: 1.5\n#font: Helvetica\n#background: transparent\n${code}`);
});
