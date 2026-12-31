import { D2 } from '@terrastruct/d2';
export async function run(){ const d=new D2({workerURL:'/d2-worker.js'}); return {d2:await d.renderSVG('web -> api: cookie\napi -> db: session.id')} }
