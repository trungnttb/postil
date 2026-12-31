import mermaid from 'mermaid';
export async function run(dark){ mermaid.initialize({startOnLoad:false,theme:dark?'dark':'neutral',fontFamily:'-apple-system, system-ui, sans-serif',securityLevel:'strict'});
const src={flow:`flowchart LR
  A[Trình duyệt] -->|gửi cookie| B[API]
  B --> C{Phiên còn hạn?}
  C -->|Còn| D[Trả dữ liệu]
  C -->|Hết| E[Lỗi 401]`,seq:`sequenceDiagram
  participant W as Web
  participant A as API
  participant D as Postgres
  W->>A: POST /login
  A->>D: Tạo phiên
  D-->>A: session.id
  A-->>W: Set-Cookie: sid`,er:`erDiagram
  USERS ||--o{ SESSIONS : has
  SESSIONS { uuid id
   timestamp expires_at }`,gantt:`gantt
  dateFormat YYYY-MM-DD
  Ghi cookie :a, 2027-01-04, 3d
  Web moi :b, after a, 4d`,state:`stateDiagram-v2
  [*] --> Active
  Active --> Expired`,broken:`flowchart LR
  A -->|gọi (POST)| B[API]`};
const o={}; for(const k in src){ try{ o[k]=(await mermaid.render('m'+k,src[k])).svg }catch(e){ o[k]='ERR '+e.message } } return o }
