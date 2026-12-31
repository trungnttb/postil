import { instance } from '@viz-js/viz';
import { renderToString } from '@plantuml/core';
import { failure, register } from './registry.ts';

const TIMEOUT = 20_000;
const OUTSIDE = 'diagram.outside';

register('plantuml', async (code, { dark }) => {
  // PlantUML looks for this global to lay out class, component and state diagrams.
  (globalThis as { Viz?: unknown }).Viz ??= { instance };
  // Themes, emoji and icons are extra scripts that PlantUML would otherwise load from the document's own site.
  (globalThis as { PLANTUML_STDLIB_LOADER?: unknown }).PLANTUML_STDLIB_LOADER = (_name: string, _ok: () => void, fail: (reason: string) => void) => fail(OUTSIDE);
  const source = /^\s*@start/.test(code) ? code : `@startuml\n${code}\n@enduml`;
  return new Promise<string>((resolve, reject) => {
    const timer = setTimeout(() => reject(failure('diagram.timeout')), TIMEOUT);
    const settle = <T>(done: (value: T) => void) => (value: T) => {
      clearTimeout(timer);
      done(value);
    };
    renderToString(source.split('\n'), settle(resolve), settle((e) => reject(String(e).includes(OUTSIDE) ? failure(OUTSIDE) : new Error(String(e)))), { dark });
  });
});
