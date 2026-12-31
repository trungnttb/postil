import {instance} from '@viz-js/viz';
export async function run(){ const v=await instance(); return {dot:v.renderString('digraph{rankdir=LR;node[shape=box,style=rounded,fontname="Helvetica",fontsize=13];edge[fontname="Helvetica",fontsize=11];"auth.js"->"sessions.js";"auth.js"->"users.js";"sessions.js"->"db.js";"users.js"->"db.js";"admin.js"->"auth.js"}',{format:'svg'})} }
