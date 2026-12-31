import mermaid from 'mermaid'; import {instance} from '@viz-js/viz'; import {renderToString} from '@plantuml/core'; import {D2} from '@terrastruct/d2';
const S={
mermaid:`flowchart LR
  A[Trình duyệt] -->|gửi cookie| B[API]
  B --> C{Phiên còn hạn?}
  C -->|Còn| D[Trả dữ liệu]
  C -->|Hết hạn| E[Trả lỗi 401]`,
plantuml:`@startuml
skinparam defaultFontName Helvetica
class User {
  id: uuid
  email: text
}
class Session {
  id: uuid
  expiresAt: timestamp
}
User "1" --> "*" Session
@enduml`,
d2:`direction: right
web: Web
app: App di động
api: API
db: Postgres { shape: cylinder }
web -> api: cookie
app -> api: JWT
api -> db`};
const dot=(d)=>{const c=d?'#e8e8eb':'#1d1d1f',l=d?'#a6a6ae':'#62626a';return `digraph{bgcolor=transparent;rankdir=LR;node[shape=box,style=rounded,fontname="Helvetica",fontsize=13,color="${l}",fontcolor="${c}"];edge[color="${l}"];"login.js"->"session.js";"admin.js"->"session.js";"session.js"->"db.js";"login.js"->"user.js";"user.js"->"db.js"}`};
async function save(name,svg){
  const doc=new DOMParser().parseFromString(svg,'image/svg+xml').documentElement;
  const vb=(doc.getAttribute('viewBox')||'').split(/[\s,]+/).map(Number);
  let w=parseFloat(doc.getAttribute('width')),h=parseFloat(doc.getAttribute('height'));
  if(vb.length===4&&vb[2]&&(!w||!h||String(doc.getAttribute('width')).includes('%'))){w=vb[2];h=vb[3]}
  if(/pt$/.test(doc.getAttribute('width')||'')){w*=4/3;h*=4/3}
  doc.setAttribute('width',w);doc.setAttribute('height',h);
  const img=new Image(); await new Promise((r,j)=>{img.onload=r;img.onerror=()=>j(new Error('img '+name));img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(doc))});
  const c=document.createElement('canvas');c.width=w*2;c.height=h*2;c.getContext('2d').drawImage(img,0,0,w*2,h*2);
  const blob=await new Promise(r=>c.toBlob(r,'image/png'));
  await fetch('/save/'+name+'.png',{method:'POST',body:blob}); return [name,Math.round(w),Math.round(h)].join(' ');
}
export async function shots(){
  const out=[],viz=await instance(),d2=new D2({workerURL:'/d2-worker.js'});
  for(const dark of [false,true]){ const t=dark?'dark':'light';
    const go=async(n,f)=>{try{out.push(await save(n+'-'+t,await f()))}catch(e){out.push(n+' ERR '+(e.message||e))}};
    mermaid.initialize({startOnLoad:false,theme:dark?'dark':'neutral',htmlLabels:false,flowchart:{htmlLabels:false},fontFamily:'Helvetica, Arial, sans-serif'});
    await go('mermaid',async()=>(await mermaid.render('mm'+t,S.mermaid)).svg);
    await go('graphviz',async()=>viz.renderString(dot(dark),{format:'svg'}));
    await go('plantuml',()=>new Promise((r,j)=>renderToString(S.plantuml.split('\n'),r,j,{dark})));
    await go('d2',()=>d2.renderSVG(S.d2,{themeID:dark?200:0,pad:12}));
  }
  return out;
}
