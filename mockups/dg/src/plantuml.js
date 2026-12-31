import {instance} from '@viz-js/viz'; import {renderToString} from '@plantuml/core';
export async function run(){ const o={}; const src={seq:'@startuml\nWeb -> API : POST /login\nAPI -> DB : insert session\n@enduml',cls:'@startuml\nclass User {\n +id: uuid\n}\nclass Session\nUser "1" -- "*" Session\n@enduml'};
for(const k in src) o[k]=await new Promise(r=>{renderToString(src[k].split('\n'),r,e=>r('ERR '+e)); setTimeout(()=>r('ERR timeout'),15000)}); return o }
