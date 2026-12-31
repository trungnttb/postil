import katex from 'katex';
import { register } from './registry.ts';

register('katex:inline', async (code) => katex.renderToString(code, { displayMode: false, throwOnError: true }));
register('katex:display', async (code) => katex.renderToString(code, { displayMode: true, throwOnError: true }));
