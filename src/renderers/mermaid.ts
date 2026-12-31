import mermaid from 'mermaid';
import { register } from './registry.ts';

let count = 0;
register('mermaid', async (code, { dark }) => {
  mermaid.initialize({
    startOnLoad: false,
    suppressErrorRendering: true,
    theme: dark ? 'dark' : 'neutral',
    securityLevel: 'strict',
    fontFamily: '-apple-system, system-ui, sans-serif',
  });
  return (await mermaid.render(`postil-mermaid-${++count}`, code)).svg;
});
