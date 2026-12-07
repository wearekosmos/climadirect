#!/usr/bin/env python3
"""Build the standalone climadirect desk (Supabase) from the artifact template."""
import re, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent
tpl = (ROOT / "clima-uk-desk.template.html").read_text(encoding="utf-8")
logo = "data:image/png;base64," + (ROOT / "logo_b64.txt").read_text().strip()
clim = (ROOT / "stats/clim.json").read_text().strip()
win = (ROOT / "stats/win.json").read_text().strip()

SUPA_URL = "https://tbtykorzuhivqxtnomci.supabase.co"
SUPA_KEY = "sb_publishable_-jxIm_ENebx7wOiQIg0XtQ_EB8NXOxz"

html = tpl.replace("__LOGO__", logo).replace("__CLIM__", clim).replace("__WIN__", win)

def rep(old, new, count=1):
    global html
    assert html.count(old) >= 1, f"anchor not found: {old[:60]!r}"
    html = html.replace(old, new, count)

# 1. head: real document skeleton + supabase-js
rep('<title>Climaconvenienza UK Desk</title>\n<meta name="claude:viewport-fit-sides" content="cover">',
    '''<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<title>ClimaDirect UK Desk</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%230F1E2F'/%3E%3Ccircle cx='16' cy='16' r='7' fill='%23F4912E'/%3E%3C/svg%3E">
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js"></script>
<style>
html,body{margin:0;padding:0}
:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
[hidden]{display:none!important}
img{max-width:100%}
/* login gate */
.gate{position:fixed;inset:0;z-index:100;display:flex;align-items:center;justify-content:center;background:radial-gradient(1200px 600px at 20% -10%,#1C3350,#0F1E2F 60%);padding:24px;font-family:Roboto,system-ui,sans-serif}
.gate[hidden]{display:none!important}
.gate .card{width:min(420px,100%);background:#fff;border-radius:18px;padding:28px 26px;box-shadow:0 30px 80px rgba(0,0,0,.45)}
.gate .plate{display:inline-flex;background:#0F1E2F;border-radius:12px;padding:10px 14px;margin-bottom:18px}
.gate .plate img{height:30px;display:block}
.gate h1{font-size:1.35rem;margin:0 0 4px;color:#0F1E2F;letter-spacing:-.01em}
.gate p{margin:0 0 18px;color:#5B6B7D;font-size:.95rem;line-height:1.45}
.gate label{display:block;font-size:.78rem;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:#5B6B7D;margin-bottom:6px}
.gate input{width:100%;box-sizing:border-box;font:inherit;font-size:1rem;padding:12px 14px;border:1.5px solid #D5DCE4;border-radius:10px;outline:none}
.gate input:focus{border-color:#009FDD;box-shadow:0 0 0 3px rgba(0,159,221,.18)}
.gate button{width:100%;margin-top:12px;font:inherit;font-weight:700;font-size:1rem;padding:13px;border:0;border-radius:10px;cursor:pointer;background:linear-gradient(180deg,#F8A24A,#F4912E);color:#1a1a1a;box-shadow:0 8px 20px rgba(244,145,46,.35)}
.gate button:disabled{opacity:.6;cursor:default}
.gate .msg{margin-top:14px;font-size:.9rem;color:#0F1E2F;background:#EAF6FD;border-radius:10px;padding:10px 12px;line-height:1.4}
.gate .msg.err{background:#FDECEC;color:#8A1C1C}
.gate .foot{margin-top:18px;font-size:.78rem;color:#8A96A3;text-align:center}
/* user chip in sidebar */
.who{margin:8px 12px 4px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.06);display:flex;align-items:center;gap:10px;color:#fff}
.who .em{flex:1;min-width:0;font-size:.78rem;line-height:1.25}
.who .em b{display:block;font-size:.7rem;text-transform:uppercase;letter-spacing:.1em;color:#F4912E}
.who .em span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.85}
.who button{font:inherit;font-size:.72rem;font-weight:700;border:1px solid rgba(255,255,255,.25);background:transparent;color:#fff;border-radius:8px;padding:5px 8px;cursor:pointer}
@media (max-width:760px){.who{display:none}}
/* users admin */
.users{display:grid;gap:10px}
.users .u{display:grid;grid-template-columns:auto 1fr auto auto;gap:12px;align-items:center;padding:12px 14px}
.users .u .m{font-size:.8rem;color:var(--muted)}
.users form{display:grid;grid-template-columns:1fr 1fr 140px auto;gap:10px;align-items:end;padding:14px 16px}
.users form .field{margin:0}
.users form .btn{height:38px}
.users form .tabsel{grid-column:1/-1;border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin:0}
.users form .tabsel legend{font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);padding:0 4px}
.users form .tabsel .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px 14px;margin-top:4px}
.users form .tabsel label{display:flex;gap:7px;align-items:center;font-size:.88rem;cursor:pointer}
.users form .tabsel .acts{display:flex;gap:10px;margin-top:8px;font-size:.8rem}
.users form .tabsel .acts button{font:inherit;background:none;border:0;color:var(--sky,#009FDD);cursor:pointer;padding:0}
.users .u .tabs{font-size:.76rem;color:var(--muted);margin-top:3px}
.users .u{grid-template-columns:auto 1fr auto auto auto}
@media (max-width:760px){.users form{grid-template-columns:1fr}.users .u{grid-template-columns:auto 1fr}}
</style>''')

# 2. close document at the end
assert html.rstrip().endswith("</script>")
html = html.rstrip() + "\n</body>\n</html>\n"
rep("</style>\n\n<div class=\"shell\">", "</style>\n</head>\n<body>\n" + '''
<div class="gate" id="gate" hidden>
  <div class="card">
    <div class="plate"><img src="''' + logo + '''" alt="Climaconvenienza"></div>
    <h1>ClimaDirect UK Desk</h1>
    <p>Accesso riservato. Inserisci la tua email di lavoro: ricevi un link che ti fa entrare senza password.</p>
    <form id="gateForm">
      <label for="gateEmail">Email</label>
      <input id="gateEmail" type="email" autocomplete="email" required placeholder="nome@wearekosmos.it">
      <button type="submit" id="gateBtn">Inviami il link di accesso</button>
    </form>
    <div class="msg" id="gateMsg" hidden></div>
    <div class="foot">Solo gli indirizzi autorizzati dall'amministratore possono entrare.</div>
  </div>
</div>
<div class="shell">''')

# 3. sidebar: user chip above status
rep('<div class="status wait" id="status">Connessione…</div>',
    '<div class="who" id="who" hidden><div class="em"><b id="whoRole">—</b><span id="whoMail"></span></div><button type="button" id="logout">Esci</button></div>\n    <div class="status wait" id="status">Connessione…</div>')

# 4. Utenti section + icon + nav label + render branch
rep(" inbox:'<svg", " utenti:'<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"><circle cx=\"9\" cy=\"8\" r=\"3.5\"/><path d=\"M2.5 20a6.5 6.5 0 0 1 13 0\"/><circle cx=\"17.5\" cy=\"9\" r=\"2.5\"/><path d=\"M15.5 14.5a5 5 0 0 1 6 4.5\"/></svg>',\n inbox:'<svg")
rep("  filter:null,sort:[\"date\",\"desc\"]},\n];", "  filter:null,sort:[\"date\",\"desc\"]},\n {id:\"utenti\",label:\"Utenti\",admin:true},\n];")
rep('  if(view==="costs"){m.innerHTML=logoBar+`<div class="wrap">${renderCosts()}</div>`;fab.hidden=true;bindCosts();return;}',
    '  if(view==="costs"){m.innerHTML=logoBar+`<div class="wrap">${renderCosts()}</div>`;fab.hidden=true;bindCosts();return;}\n  if(view==="utenti"){m.innerHTML=logoBar+`<div class="wrap">${renderUsers()}</div>`;fab.hidden=true;bindUsers();return;}')
rep("let db=null, canWrite=true, downloads=null;", "let db=null, canWrite=true, downloads=null, isAdmin=false, me=null, usersList=null, myTabs=null, uEdit=null;")
# section visibility: admin sections only for admins, others filtered by the user's tabs (null = all)
rep("let canSee=s=>true;", "let canSee=s=>s.admin?isAdmin:(!myTabs||myTabs.has(s.id));")

# 5. replace bootstrap with Supabase shim + auth
start = html.index("route();\n(async()=>{\n  const st=$(\"status\");")
end = html.index("})();\n})();\n</script>", start)
boot = r'''
/* ---------- Utenti (admin) ---------- */
const USER_TABS=()=>SECTIONS.filter(s=>!s.admin);
function tabsLabel(t){if(!t)return "tutte le sezioni";const L=USER_TABS().filter(s=>t.includes(s.id)).map(s=>s.label);return L.length?L.join(" · "):"nessuna sezione";}
function renderUsers(){
  const rows=usersList;const e=uEdit||{};const sel=e.tabs?new Set(e.tabs):null;const isAdm=e.role==="admin";
  let html=`<div class="pagehead"><div><p class="eyebrow">Admin · Utenti</p><h1>Chi può entrare</h1><p class="lead">Solo le email in questa lista possono accedere al Desk. <b>Admin</b> vede tutto e gestisce gli utenti, <b>editor</b> modifica i dati, <b>viewer</b> legge soltanto. Per editor e viewer scegli le sezioni visibili: i dati delle sezioni escluse non vengono nemmeno inviati al loro browser.</p></div></div>`;
  html+=`<div class="users"><form class="surface" id="uForm"><div class="field"><label for="uMail">Email</label><input id="uMail" type="email" required placeholder="nome@azienda.it" value="${esc(e.email||"")}" ${e.email?"readonly":""}></div><div class="field"><label for="uName">Nome</label><input id="uName" type="text" placeholder="facoltativo" value="${esc(e.name||"")}"></div><div class="field"><label for="uRole">Ruolo</label><select id="uRole">${["editor","viewer","admin"].map(r=>`<option value="${r}" ${(e.role||"editor")===r?"selected":""}>${r}</option>`).join("")}</select></div><div style="display:flex;gap:8px"><button class="btn primary" type="submit">${e.email?"Salva":"Aggiungi"}</button>${e.email?'<button class="btn" type="button" id="uCancel">Annulla</button>':""}</div>
    <fieldset class="tabsel" id="uTabs" ${isAdm?"hidden":""}><legend>Sezioni visibili</legend><div class="grid">${USER_TABS().map(s=>`<label><input type="checkbox" value="${s.id}" ${!sel||sel.has(s.id)?"checked":""}> ${esc(s.label)}</label>`).join("")}</div><div class="acts"><button type="button" data-all="1">tutte</button><button type="button" data-all="0">nessuna</button></div></fieldset></form>`;
  if(rows===null)html+=skeleton();
  else html+=rows.map(u=>`<div class="surface u">${avatar(u.name||u.email)}<div><div><b>${esc(u.email)}</b>${u.email===me?' <span class="pill info plain">tu</span>':""}</div><div class="m">${[u.name?esc(u.name):"",u.added_by?`aggiunto da ${esc(u.added_by)}`:""].filter(Boolean).join(" · ")}</div><div class="tabs">${u.role==="admin"?"tutte le sezioni + utenti":esc(tabsLabel(u.tabs))}</div></div><span class="pill ${u.role==="admin"?"warn":u.role==="editor"?"good":"muted"}">${esc(u.role)}</span><button class="btn" data-ed="${esc(u.email)}" type="button">Modifica</button><button class="btn danger" data-rm="${esc(u.email)}" type="button" ${u.email===me?"disabled":""}>Rimuovi</button></div>`).join("");
  return html+"</div>";
}
async function loadUsers(){const {data:d,error}=await sb.from("allowed_users").select("email,role,name,tabs,added_by,created_at").order("created_at");if(error){toast("Errore utenti: "+error.message);usersList=[];}else usersList=d;if(view==="utenti")render();}
let usersBound=false;
function bindUsers(){
  if(usersList===null)loadUsers();
  $("uRole")?.addEventListener("change",e=>{$("uTabs").hidden=e.target.value==="admin";});
  $("uCancel")?.addEventListener("click",()=>{uEdit=null;render();});
  $("uTabs")?.addEventListener("click",e=>{const b=e.target.closest("[data-all]");if(!b)return;$("uTabs").querySelectorAll("input[type=checkbox]").forEach(c=>c.checked=b.dataset.all==="1");});
  $("uForm")?.addEventListener("submit",async e=>{e.preventDefault();const email=$("uMail").value.trim().toLowerCase(),role=$("uRole").value,name=$("uName").value.trim()||null;
    let tabs=null;
    if(role!=="admin"){const all=[...$("uTabs").querySelectorAll("input[type=checkbox]")];const on=all.filter(c=>c.checked).map(c=>c.value);if(!on.length)return toast("Scegli almeno una sezione");tabs=on.length===all.length?null:on;}
    const {error}=await sb.rpc("admin_set_user",{p_email:email,p_role:role,p_name:name,p_tabs:tabs});if(error)return toast("Non salvato: "+error.message);toast(`${email} → ${role}${tabs?" · "+tabs.length+" sezioni":""}`);uEdit=null;usersList=null;loadUsers();render();});
  if(usersBound)return;usersBound=true;
  $("main").addEventListener("click",async e=>{if(view!=="utenti")return;
    const ed=e.target.closest("[data-ed]");if(ed){uEdit=(usersList||[]).find(u=>u.email===ed.dataset.ed)||null;render();window.scrollTo(0,0);return;}
    const b=e.target.closest("[data-rm]");if(!b)return;if(b.dataset.ask!=="1"){b.dataset.ask="1";b.textContent="Confermi?";setTimeout(()=>{b.dataset.ask="";b.textContent="Rimuovi";},3000);return;}
    const {error}=await sb.rpc("admin_remove_user",{p_email:b.dataset.rm});if(error)return toast("Non rimosso: "+error.message);toast("Rimosso "+b.dataset.rm);usersList=null;loadUsers();});
}

/* ---------- Supabase shim: same API the app already uses ---------- */
const sb=window.supabase.createClient("__SUPA_URL__","__SUPA_KEY__",{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const uid=()=>(crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+Date.now().toString(36));
function makeDb(){
  const listeners={};
  const cache={};
  const emit=col=>{const rows=cache[col]||[];(listeners[col]||[]).forEach(fn=>fn({metadata:{fromCache:false},docs:rows.map(r=>({id:r.id,data:()=>r.data}))}));};
  async function load(col){const {data:d,error}=await sb.from("docs").select("id,data").eq("collection",col).order("id");if(error)throw error;cache[col]=d;emit(col);}
  sb.channel("docs-live").on("postgres_changes",{event:"*",schema:"public",table:"docs"},p=>{
    const col=(p.new&&p.new.collection)||(p.old&&p.old.collection);if(!col||!cache[col])return;
    if(p.eventType==="DELETE"){cache[col]=cache[col].filter(r=>r.id!==p.old.id);}
    else{const i=cache[col].findIndex(r=>r.id===p.new.id);const row={id:p.new.id,data:p.new.data};if(i<0)cache[col].push(row);else cache[col][i]=row;cache[col].sort((a,b)=>a.id<b.id?-1:1);}
    emit(col);
  }).subscribe();
  const docRef=(col,id)=>({
    id,
    async set(body){const {error}=await sb.from("docs").upsert({collection:col,id,data:body},{onConflict:"collection,id"});if(error)throw Object.assign(new Error(error.message),{code:error.code});await load(col);},
    async update(patch){const cur=(cache[col]||[]).find(r=>r.id===id);const body=Object.assign({},cur?cur.data:{},patch);const {error}=await sb.from("docs").upsert({collection:col,id,data:body},{onConflict:"collection,id"});if(error)throw Object.assign(new Error(error.message),{code:error.code});await load(col);},
    async delete(){const {error}=await sb.from("docs").delete().match({collection:col,id});if(error)throw Object.assign(new Error(error.message),{code:error.code});await load(col);}
  });
  return {collection:col=>({
    onSnapshot(fn,onErr){(listeners[col]=listeners[col]||[]).push(fn);load(col).catch(e=>onErr&&onErr({code:e.message||e.code}));},
    doc:id=>docRef(col,id||uid())
  })};
}
const downloadsShim={async save({filename,data}){const blob=new Blob([data],{type:"text/csv;charset=utf-8"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);}};

/* ---------- auth gate ---------- */
const gate=$("gate"),gateMsg=$("gateMsg");
function showGate(msg,err){gate.hidden=false;if(msg){gateMsg.hidden=false;gateMsg.textContent=msg;gateMsg.className="msg"+(err?" err":"");}else gateMsg.hidden=true;}
$("gateForm").addEventListener("submit",async e=>{e.preventDefault();const email=$("gateEmail").value.trim().toLowerCase();const b=$("gateBtn");b.disabled=true;
  const {error}=await sb.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+location.pathname,shouldCreateUser:true}});
  b.disabled=false;
  if(error)showGate("Invio non riuscito: "+error.message,true);else showGate("Link inviato a "+email+". Aprilo da questo stesso dispositivo: scade in un'ora.");});
$("logout").addEventListener("click",async()=>{await sb.auth.signOut();location.hash="";location.reload();});

route();
let booted=false;
async function boot(session){
  if(booted)return;booted=true;
  const st=$("status");
  me=(session.user.email||"").toLowerCase();
  const [{data:role,error:re}]=await Promise.all([sb.rpc("current_role_desk")]);
  if(re||!role){
    await sb.auth.signOut();
    showGate(`${me} non è tra gli utenti autorizzati. Chiedi all'amministratore di aggiungerti.`,true);booted=false;return;}
  gate.hidden=true;
  isAdmin=role==="admin";canWrite=role!=="viewer";
  if(!isAdmin){const {data:mine}=await sb.from("allowed_users").select("tabs").eq("email",me).maybeSingle();myTabs=mine&&Array.isArray(mine.tabs)?new Set(mine.tabs):null;}
  $("who").hidden=false;$("whoRole").textContent=role;$("whoMail").textContent=me;
  db=makeDb();downloads=downloadsShim;
  const timer=setTimeout(()=>{if(Object.values(data).some(v=>v===null)){st.textContent="Il database non risponde ancora";st.className="status err";}},10000);
  let pending=Object.keys(data).length;
  for(const col of Object.keys(data)){
    db.collection(col).onSnapshot(snap=>{
      data[col]=snap.docs.map(x=>Object.assign({_id:x.id},x.data()));
      if(view==="map"&&mp.mode==="edit"&&mp.dirty){renderNav();return;}
      if(pending>0){pending--;if(pending===0){clearTimeout(timer);st.textContent=canWrite?"Sincronizzato":"Sola lettura";st.className="status";}}
      render();
    },err=>{clearTimeout(timer);st.textContent="Errore dati: "+err.code;st.className="status err";if(data[col]===null){data[col]=[];render();}});
  }
  route();
}
(async()=>{
  const {data:{session}}=await sb.auth.getSession();
  if(session)boot(session);else showGate();
  sb.auth.onAuthStateChange((ev,s)=>{if(s&&(ev==="SIGNED_IN"||ev==="INITIAL_SESSION"||ev==="TOKEN_REFRESHED"))boot(s);if(ev==="SIGNED_OUT"){booted=false;}});
'''
html = html[:start] + boot.replace("__SUPA_URL__", SUPA_URL).replace("__SUPA_KEY__", SUPA_KEY) + html[end:]

out = ROOT.parent / "index.html"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(html, encoding="utf-8")
print("written", out, len(html))
