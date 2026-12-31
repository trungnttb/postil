import w from 'wavedrom'; import skin from 'wavedrom/skins/default.js'; import s from 'onml/stringify.js';
export async function run(){ return {wavedrom:s(w.renderAny(0,{signal:[{name:'clk',wave:'p....'},{name:'req',wave:'01.0.'}]},skin))} }
