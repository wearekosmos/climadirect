
/* ---------- coverage map ---------- */
let GEO=null, geoLoading=null;
let mp={mode:"view",inst:"",sel:new Set(),dirty:false,center:[51.0,-1.2],zoom:8,radiusCode:"",radiusMiles:15,onlyActive:true,q:""};
try{const s=JSON.parse(localStorage.getItem("mapview")||"{}");if(s.center)mp.center=s.center;if(s.zoom)mp.zoom=s.zoom;if(typeof s.onlyActive==="boolean")mp.onlyActive=s.onlyActive;}catch(e){}
let leafletMap=null, geoLayer=null, leafletReady=null;
const parsePC=s=>String(s||"").toUpperCase().split(/[\s,;]+/).map(x=>x.trim()).filter(Boolean);
const instActive=i=>!/scartato/.test(i.status||"");
const GENERIC={_id:"__generic",name:"Coperta (installatore da definire)",town:""};
function coverageIndex(){const idx={};(data.installers||[]).forEach(i=>{if(mp.onlyActive&&!instActive(i))return;parsePC(i.postcodes).forEach(c=>{(idx[c]||(idx[c]=[])).push(i);});});(data.coverage||[]).forEach(g=>{if(g.covered!==false){const c=String(g.code||g._id).toUpperCase();(idx[c]||(idx[c]=[])).push(GENERIC);}});return idx;}
function tipHtml(code){const who=coverageIndex()[code]||[];return `<b>${esc(code)}</b>${who.length?"<br>"+who.map(i=>esc(i.name)).join("<br>"):"<br><span style='opacity:.6'>nessun installatore</span>"}`;}
function popupHtml(code){const who=coverageIndex()[code]||[];const inst=(data.installers||[]).filter(i=>!mp.onlyActive||instActive(i)).sort((a,b)=>String(a.name).localeCompare(String(b.name)));const isGen=who.some(i=>i._id==="__generic");
  return `<div style="min-width:240px"><div style="font-weight:800;font-size:15px;margin-bottom:6px">${esc(code)}</div>
  ${who.length?`<div style="margin-bottom:8px">${who.map(i=>`<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;padding:3px 0;border-bottom:1px solid var(--line)"><span>${esc(i.name)}${i.town?` <span style="opacity:.6">· ${esc(i.town)}</span>`:""}</span>${canWrite?`<button class="chip" data-unassign="${esc(i._id)}" data-code="${esc(code)}" title="Togli" style="padding:1px 7px">×</button>`:""}</div>`).join("")}</div>`:`<div style="opacity:.65;margin-bottom:8px">Nessun installatore</div>`}
  ${canWrite?`<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><select data-sel="${esc(code)}" style="flex:1;min-width:150px;padding:5px;border:1px solid var(--line);border-radius:6px;background:var(--surface-2);color:var(--fg)"><option value="">Assegna a…</option>${inst.map(i=>`<option value="${esc(i._id)}">${esc(i.name)}${i.town?" · "+esc(i.town):""}</option>`).join("")}</select><button class="btn primary" data-assign="${esc(code)}" style="padding:5px 10px">Assegna</button></div>
  <button class="chip" data-generic="${esc(code)}" aria-pressed="${isGen}" style="margin-top:8px">${isGen?"✓ coperta senza installatore":"Segna coperta senza installatore"}</button>`:""}</div>`;}
async function assignDistrict(code,instId){const i=(data.installers||[]).find(x=>x._id===instId);if(!i||!db)return;const set=new Set(parsePC(i.postcodes));if(set.has(code)){toast(`${code} è già di ${i.name}`);return;}set.add(code);try{await db.collection("installers").doc(instId).update({postcodes:[...set].sort().join(", "),updated:today()});toast(`${code} assegnato a ${i.name}`);}catch(e){toast("Non salvato: "+(e.code||e.message));}}
async function unassignDistrict(code,instId){if(instId==="__generic")return toggleGeneric(code);const i=(data.installers||[]).find(x=>x._id===instId);if(!i||!db)return;const set=new Set(parsePC(i.postcodes));set.delete(code);try{await db.collection("installers").doc(instId).update({postcodes:[...set].sort().join(", "),updated:today()});toast(`${code} tolto a ${i.name}`);}catch(e){toast("Non salvato: "+(e.code||e.message));}}
async function toggleGeneric(code){if(!db)return;const ex=(data.coverage||[]).find(g=>String(g.code||g._id).toUpperCase()===code);try{if(ex){await db.collection("coverage").doc(ex._id).delete();toast(`${code}: copertura generica tolta`);}else{await db.collection("coverage").doc(code).set({code,covered:true,note:"",created:today(),updated:today()});toast(`${code} segnata come coperta`);}}catch(e){toast("Non salvato: "+(e.code||e.message));}}
function loadLeaflet(){if(leafletReady)return leafletReady;leafletReady=new Promise((res,rej)=>{const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";s.onload=res;s.onerror=()=>rej(new Error("Leaflet non caricato"));document.head.appendChild(s);});return leafletReady;}
function loadGeo(){if(GEO)return Promise.resolve(GEO);if(geoLoading)return geoLoading;geoLoading=fetch("districts.json").then(r=>{if(!r.ok)throw new Error("districts.json "+r.status);return r.json();}).then(g=>{GEO=g;return g;});return geoLoading;}
function haversine(a,b){const R=3958.8,toR=x=>x*Math.PI/180;const dLat=toR(b[0]-a[0]),dLon=toR(b[1]-a[1]);const h=Math.sin(dLat/2)**2+Math.cos(toR(a[0]))*Math.cos(toR(b[0]))*Math.sin(dLon/2)**2;return 2*R*Math.asin(Math.sqrt(h));}
function renderMap(){
  const inst=(data.installers||[]).slice().sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  const idx=coverageIndex();const covered=Object.keys(idx).length;const overl=Object.values(idx).filter(a=>a.length>1).length;
  const noArea=inst.filter(i=>(!mp.onlyActive||instActive(i))&&!parsePC(i.postcodes).length).length;
  const cur=inst.find(i=>i._id===mp.inst);
  const top=Object.entries(idx).filter(([c,a])=>a.length>1).sort((a,b)=>b[1].length-a[1].length).slice(0,8);
  return `<div class="pagehead"><div><p class="eyebrow">Pipeline · Territorio</p><h1>Copertura per distretto postale</h1><p class="lead">Ogni installatore ha i distretti postali (es. SO14, PO1, GU22) in cui lavora. La mappa mostra dove siamo coperti, dove ci sovrapponiamo e dove manca qualcuno. In modalità modifica clicchi i distretti sulla mappa per assegnarli.</p></div>
    <div style="display:flex;gap:8px"><button class="chip" id="mOnly" aria-pressed="${mp.onlyActive}">solo partner attivi</button><button class="btn ${mp.mode==="edit"?"":"primary"}" id="mMode" type="button" ${canWrite?"":"disabled"}>${mp.mode==="edit"?"Esci dalla modifica":"Modifica copertura"}</button></div></div>
  <div class="stat-kpis">
    <div class="kpi" style="--k:var(--sky)"><div class="l">Distretti coperti</div><div class="v">${covered}<small>su ${GEO?GEO.features.length:"2.736"}</small></div><div class="d">da almeno un installatore ${mp.onlyActive?"attivo":""}</div></div>
    <div class="kpi" style="--k:var(--orange)"><div class="l">Sovrapposizioni</div><div class="v">${overl}<small>distretti con 2+</small></div><div class="d">${top.length?top.slice(0,4).map(([c,a])=>`<span class="pill warn plain">${esc(c)} ×${a.length}</span>`).join(""):"nessuna"}</div></div>
    <div class="kpi" style="--k:var(--crit)"><div class="l">Installatori senza zona</div><div class="v">${noArea}</div><div class="d">da assegnare in modalità modifica</div></div>
  </div>
  <div class="grid">
    <div class="card c4" id="mPanel">${mp.mode==="edit"?`
      <h2>Modifica copertura</h2>
      <div class="field"><label for="mInst">Installatore</label><select id="mInst"><option value="">— scegli —</option>${inst.map(i=>`<option value="${esc(i._id)}" ${i._id===mp.inst?"selected":""}>${esc(i.name)}${i.town?" · "+esc(i.town):""}</option>`).join("")}</select></div>
      ${cur?`<p class="hint" style="margin:0 0 8px">Clicca i distretti sulla mappa per aggiungerli o toglierli. Selezionati: <b id="mCount">${mp.sel.size}</b></p>
      <div class="chips" id="mChips" style="max-height:140px;overflow:auto;margin-bottom:10px">${[...mp.sel].sort().map(c=>`<button class="chip" data-rm="${esc(c)}" title="Togli">${esc(c)} ×</button>`).join("")||'<span class="hint">nessun distretto</span>'}</div>
      <fieldset class="fs"><legend>Aggiungi per raggio</legend><div class="two"><div class="field"><label for="mRC">Distretto centro</label><input id="mRC" placeholder="es. SO15" value="${esc(mp.radiusCode)}"></div><div class="field"><label for="mRM">Raggio (miglia)</label><input id="mRM" type="number" min="1" max="60" value="${mp.radiusMiles}"></div></div><button class="btn" id="mRadius" type="button">Seleziona i distretti nel raggio</button></fieldset>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px"><button class="btn primary" id="mSave" type="button">Salva su ${esc(cur.name)}</button><button class="btn" id="mClear" type="button">Svuota</button></div>`:`<p class="hint">Scegli un installatore per assegnargli i distretti.</p>`}`
    :`<h2>Legenda</h2>
      <div class="legend" style="display:grid;gap:8px;font-size:.9em"><div><i style="background:#3FB8EA;border:0;width:14px;height:14px;border-radius:3px;display:inline-block;vertical-align:middle;margin-right:8px"></i>1 installatore</div><div><i style="background:#F4912E;border:0;width:14px;height:14px;border-radius:3px;display:inline-block;vertical-align:middle;margin-right:8px"></i>2 installatori</div><div><i style="background:#C22020;border:0;width:14px;height:14px;border-radius:3px;display:inline-block;vertical-align:middle;margin-right:8px"></i>3 o più</div><div><i style="background:transparent;border:1px solid #9AAAB6;width:14px;height:14px;border-radius:3px;display:inline-block;vertical-align:middle;margin-right:8px"></i>nessuno</div><div style="margin-top:4px;font-size:.85em;color:var(--muted)">Le zone segnate "coperte senza installatore" contano come 1.</div></div>
      <h2 style="margin-top:16px">Per installatore</h2>
      <div class="search" style="margin-bottom:8px">${I.search}<input id="mQ" placeholder="Cerca installatore…" value="${esc(mp.q)}"></div>
      <ul class="list" style="max-height:320px;overflow:auto">${inst.filter(i=>(!mp.onlyActive||instActive(i))&&(!mp.q||String(i.name).toLowerCase().includes(mp.q.toLowerCase()))).map(i=>{const n=parsePC(i.postcodes).length;return `<li class="mFocus" data-id="${esc(i._id)}" style="cursor:pointer">${avatar(i.name,"sm")}<div class="t"><strong>${esc(i.name)}</strong><small>${esc(i.town||"")}</small></div><span class="r">${n?`<span class="pill info plain">${n} distretti</span>`:'<span class="pill crit plain">nessuna zona</span>'}</span></li>`;}).join("")}</ul>
      <p class="hint" style="margin-top:10px">Passa il mouse su un distretto per vedere chi lo copre; cliccalo per assegnarlo a un installatore o segnarlo coperto. Clicca un installatore nella lista per evidenziare la sua zona.</p>`}
    </div>
    <div class="card c8" style="padding:0;overflow:hidden;min-height:560px;position:relative"><div id="leaf" style="position:absolute;inset:0"></div><div id="mLoad" class="hint" style="position:absolute;left:12px;top:12px;background:var(--surface);padding:6px 10px;border-radius:8px;z-index:500;box-shadow:var(--sh-1)">Carico la mappa…</div></div>
  </div>
  <p class="src">Confini dei distretti postali: Wikipedia, "List of postcode districts in the United Kingdom" (KML allegati, CC BY-SA), via missinglink/uk-postcode-polygons; semplificati per il web. Mappa di base © OpenStreetMap contributors (ODbL). I confini sono indicativi, non ufficiali: per contratti si usa la lista dei distretti, non il disegno.</p>`;
}
let mFocusId=null;
function styleFor(code){
  const idx=coverageIndex();const n=(idx[code]||[]).length;
  if(mp.mode==="edit"){const selN=mp.sel.has(code);const other=(idx[code]||[]).filter(i=>i._id!==mp.inst).length;
    return {color:selN?"#0D7A3E":(other?"#0B86B8":"#9AAAB6"),weight:selN?1.6:0.7,fillColor:selN?"#1FA863":(other?"#3FB8EA":"#ffffff"),fillOpacity:selN?.62:(other?.22:.02)};}
  if(mFocusId){const mine=(idx[code]||[]).some(i=>i._id===mFocusId);return {color:mine?"#0D7A3E":"#9AAAB6",weight:mine?1.6:0.5,fillColor:mine?"#1FA863":"#ffffff",fillOpacity:mine?.6:.02};}
  return {color:n?"#0F1E2F":"#9AAAB6",weight:n?.9:.5,fillColor:n>=3?"#C22020":n===2?"#F4912E":n===1?"#3FB8EA":"#ffffff",fillOpacity:n>=3?.62:n===2?.55:n===1?.45:.02};
}
function restyle(){if(geoLayer)geoLayer.eachLayer(l=>l.setStyle(styleFor(l.feature.properties.c)));const c=$("mCount");if(c)c.textContent=mp.sel.size;const ch=$("mChips");if(ch)ch.innerHTML=[...mp.sel].sort().map(c=>`<button class="chip" data-rm="${esc(c)}" title="Togli">${esc(c)} ×</button>`).join("")||'<span class="hint">nessun distretto</span>';}
async function bindMap(){
  const m=$("main");
  $("mMode")?.addEventListener("click",()=>{if(mp.mode==="edit"&&mp.dirty&&!confirm("Modifiche non salvate: uscire comunque?"))return;mp.mode=mp.mode==="edit"?"view":"edit";mp.dirty=false;mp.sel=new Set();if(mp.mode==="edit"&&mp.inst){const i=(data.installers||[]).find(x=>x._id===mp.inst);if(i)mp.sel=new Set(parsePC(i.postcodes));}render();});
  $("mOnly")?.addEventListener("click",()=>{mp.onlyActive=!mp.onlyActive;try{localStorage.setItem("mapview",JSON.stringify({center:mp.center,zoom:mp.zoom,onlyActive:mp.onlyActive}));}catch(e){}render();});
  $("mInst")?.addEventListener("change",e=>{mp.inst=e.target.value;const i=(data.installers||[]).find(x=>x._id===mp.inst);mp.sel=new Set(i?parsePC(i.postcodes):[]);mp.dirty=false;render();});
  $("mQ")?.addEventListener("input",e=>{mp.q=e.target.value;const pos=e.target.selectionStart;render();const q=$("mQ");if(q){q.focus();q.setSelectionRange(pos,pos);}});
  m.querySelectorAll(".mFocus").forEach(li=>li.addEventListener("click",()=>{mFocusId=mFocusId===li.dataset.id?null:li.dataset.id;m.querySelectorAll(".mFocus").forEach(x=>x.style.background=x.dataset.id===mFocusId?"var(--surface-3)":"");restyle();
    if(mFocusId&&geoLayer){const i=(data.installers||[]).find(x=>x._id===mFocusId);const codes=new Set(parsePC(i&&i.postcodes));const b=[];geoLayer.eachLayer(l=>{if(codes.has(l.feature.properties.c))b.push(l.getBounds());});if(b.length){let bb=b[0];b.forEach(x=>bb=bb.extend(x));leafletMap.fitBounds(bb.pad(0.2));}}}));
  m.addEventListener("click",e=>{const b=e.target.closest("[data-rm]");if(b){mp.sel.delete(b.dataset.rm);mp.dirty=true;restyle();}});
  $("mClear")?.addEventListener("click",()=>{mp.sel=new Set();mp.dirty=true;restyle();});
  $("mRadius")?.addEventListener("click",()=>{const code=$("mRC").value.trim().toUpperCase();const miles=+$("mRM").value||15;mp.radiusCode=code;mp.radiusMiles=miles;if(!GEO)return;const c=GEO.features.find(f=>f.properties.c===code);if(!c){toast("Distretto non trovato: "+code);return;}let n=0;GEO.features.forEach(f=>{if(haversine(c.properties.ct,f.properties.ct)<=miles){if(!mp.sel.has(f.properties.c)){mp.sel.add(f.properties.c);n++;}}});mp.dirty=true;restyle();toast(`Aggiunti ${n} distretti entro ${miles} miglia da ${code}`);if(leafletMap)leafletMap.setView(c.properties.ct,miles>25?8:miles>10?9:10);});
  $("mSave")?.addEventListener("click",async()=>{if(!db||!mp.inst)return;const val=[...mp.sel].sort().join(", ");try{await db.collection("installers").doc(mp.inst).update({postcodes:val,updated:today()});mp.dirty=false;toast("Copertura salvata");}catch(err){toast("Non salvato: "+(err.code||err.message));}});
  try{await loadLeaflet();}catch(e){const l=$("mLoad");if(l)l.textContent="Mappa non disponibile (libreria non caricata)";return;}
  if(!$("leaf"))return;
  leafletMap=L.map("leaf",{preferCanvas:true,zoomControl:true}).setView(mp.center,mp.zoom);
  leafletMap.attributionControl.setPrefix("Leaflet");leafletMap.setMaxBounds([[49.0,-9.5],[61.5,3.5]]);leafletMap.setMinZoom(5);leafletMap.setMaxZoom(12);
  const CITIES=[["Londra",51.507,-0.128,1],["Southampton",50.909,-1.404,1],["Portsmouth",50.805,-1.087,0],["Brighton",50.823,-0.137,0],["Bournemouth",50.72,-1.88,0],["Reading",51.454,-0.978,0],["Oxford",51.752,-1.258,0],["Guildford",51.236,-0.57,0],["Bristol",51.454,-2.588,1],["Exeter",50.718,-3.534,0],["Plymouth",50.376,-4.143,0],["Cardiff",51.481,-3.179,1],["Swindon",51.556,-1.78,0],["Milton Keynes",52.04,-0.76,0],["Cambridge",52.205,0.119,0],["Norwich",52.63,1.297,0],["Birmingham",52.486,-1.89,1],["Nottingham",52.954,-1.158,0],["Leicester",52.636,-1.133,0],["Manchester",53.483,-2.244,1],["Liverpool",53.408,-2.992,0],["Sheffield",53.381,-1.47,0],["Leeds",53.8,-1.549,1],["Newcastle",54.978,-1.618,1],["Edinburgh",55.953,-3.188,1],["Glasgow",55.864,-4.252,1],["Aberdeen",57.15,-2.094,0],["Belfast",54.597,-5.93,1],["Canterbury",51.28,1.08,0],["Winchester",51.063,-1.308,0],["Salisbury",51.07,-1.794,0],["Basingstoke",51.266,-1.088,0]];
  const cityLayer=L.layerGroup().addTo(leafletMap);
  const drawCities=()=>{cityLayer.clearLayers();const z=leafletMap.getZoom();CITIES.forEach(([n,la,lo,big])=>{if(!big&&z<8)return;cityLayer.addLayer(L.marker([la,lo],{interactive:false,icon:L.divIcon({className:"citylbl"+(big?" big":""),html:`<span>${n}</span>`,iconSize:[0,0]})}));});};
  drawCities();leafletMap.on("zoomend",drawCities);
  leafletMap.on("moveend",()=>{const c=leafletMap.getCenter();mp.center=[+c.lat.toFixed(4),+c.lng.toFixed(4)];mp.zoom=leafletMap.getZoom();try{localStorage.setItem("mapview",JSON.stringify({center:mp.center,zoom:mp.zoom,onlyActive:mp.onlyActive}));}catch(e){}});
  try{await loadGeo();}catch(e){const l=$("mLoad");if(l)l.textContent="Confini non caricati: "+e.message;return;}
  if(!$("leaf"))return;
  geoLayer=L.geoJSON(GEO,{style:f=>styleFor(f.properties.c),onEachFeature:(f,l)=>{l.bindTooltip(f.properties.c,{sticky:true,direction:"top",opacity:.95,className:"covtip"});
    l.on("click",()=>{const code=f.properties.c;if(mp.mode==="edit"&&mp.inst){if(mp.sel.has(code))mp.sel.delete(code);else mp.sel.add(code);mp.dirty=true;restyle();return;}
      l.unbindPopup();l.bindPopup(popupHtml(code),{maxWidth:340,autoPan:true}).openPopup();});
    l.on("mouseover",()=>{l.setTooltipContent(tipHtml(f.properties.c));if(mp.mode!=="edit")l.setStyle({weight:2,color:"#0F1E2F"});});l.on("mouseout",()=>l.setStyle(styleFor(f.properties.c)));}}).addTo(leafletMap);
  leafletMap.getContainer().addEventListener("click",async e=>{const a=e.target.closest("[data-assign]");if(a){const code=a.dataset.assign;const sel=leafletMap.getContainer().querySelector(`select[data-sel="${code}"]`);if(!sel||!sel.value){toast("Scegli un installatore");return;}await assignDistrict(code,sel.value);return;}
    const u=e.target.closest("[data-unassign]");if(u){await unassignDistrict(u.dataset.code,u.dataset.unassign);return;}
    const g=e.target.closest("[data-generic]");if(g){await toggleGeneric(g.dataset.generic);}});
  const ld=$("mLoad");if(ld)ld.remove();
  const focusCodes=mp.mode==="edit"?mp.sel:null;if(focusCodes&&focusCodes.size){const b=[];geoLayer.eachLayer(l=>{if(focusCodes.has(l.feature.properties.c))b.push(l.getBounds());});if(b.length){let bb=b[0];b.forEach(x=>bb=bb.extend(x));leafletMap.fitBounds(bb.pad(0.3));}}
  render.__mapBuilt=true;
}
