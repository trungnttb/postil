import nomnoml from 'nomnoml';
export async function run(){ return {nomnoml:nomnoml.renderSvg('[Web]->[API]\n[API]->[DB]')} }
