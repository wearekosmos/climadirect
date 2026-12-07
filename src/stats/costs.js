
/* ---------- heating costs ---------- */
let cst={gas:7.97,elec:26.32,eff:85,scop:3.5,gaskwh:11500,hw:20,room:2000};
try{Object.assign(cst,JSON.parse(localStorage.getItem("costs")||"{}"));}catch(e){}
const gbp=x=>"£"+Math.round(x).toLocaleString("en-GB");
function renderCosts(){
  const eff=cst.eff/100;
  const heat=cst.gaskwh*eff*(1-cst.hw/100);           // kWh di calore per il riscaldamento (esclusa acqua calda)
  const pGas=cst.gas/100/eff;                           // £ per kWh di calore con caldaia
  const pAC=cst.elec/100/cst.scop;                      // £ per kWh di calore con split
  const pRes=cst.elec/100;                              // elettrico a resistenza
  const pOil=6.8/100/eff;                               // gasolio [stima prezzo]
  const beScop=cst.elec*eff/cst.gas;
  const rows=[["Caldaia a gas",heat*pGas,"#9AAAB6"],["Split a pompa di calore (SCOP "+cst.scop+")",heat*pAC,"#F4912E"],["Split con SCOP di targa One Ultra (4,7)",heat*(cst.elec/100/4.7),"#009FDD"],["Caldaia a gasolio (6,8 p/kWh)",heat*pOil,"#C9D6E0"],["Stufe / termosifoni elettrici",heat*pRes,"#C22020"]];
  const mx=Math.max(...rows.map(r=>r[1]));
  const roomGas=cst.room*pGas, roomAC=cst.room*pAC;
  const sl=(k,l,min,max,step,unit)=>`<div class="field"><label for="c_${k}">${l} <b class="num">${cst[k]}${unit}</b></label><input id="c_${k}" type="range" min="${min}" max="${max}" step="${step}" value="${cst[k]}" data-k="${k}"></div>`;
  return `<div class="pagehead"><div><p class="eyebrow">Analisi · Costi</p><h1>Riscaldare casa: gas o split?</h1><p class="lead">Costo di una stagione di riscaldamento per una casa tipo UK, con caldaia a gas o con split a pompa di calore. Muovi i cursori: i prezzi di partenza sono il tetto Ofgem ottobre-dicembre 2026, i consumi quelli della casa media Ofgem.</p></div></div>
  <div class="grid">
    <div class="card c5"><h2>Ipotesi (modificabili)</h2>
      ${sl("gas","Gas",4,15,0.1," p/kWh")}${sl("elec","Elettricità",15,40,0.1," p/kWh")}${sl("eff","Rendimento reale caldaia",70,95,1,"%")}${sl("scop","SCOP reale dello split",2,5,0.1,"")}${sl("gaskwh","Consumo annuo di gas della casa",5000,25000,500," kWh")}${sl("hw","Quota del gas per acqua calda e cucina",0,40,1,"%")}${sl("room","Calore annuo di una sola stanza",500,5000,100," kWh")}
      <p class="hint">SCOP = resa stagionale in riscaldamento: kWh di calore prodotti per kWh elettrico. Il valore di targa (4,0 Pro, 4,7 Ultra) è di laboratorio; in una casa inglese il valore reale è più basso [Probabile 3-3,8]. Rendimento caldaia: 90-94% di targa, 80-88% reale.</p></div>
    <div class="card c7"><h2>Costo stagionale per ${Math.round(heat).toLocaleString("en-GB")} kWh di calore (tutta la casa)</h2>
      <div class="anom" style="gap:10px">${rows.map(r=>`<div class="r" style="grid-template-columns:230px 1fr 70px"><span>${r[0]}</span><span class="track" style="height:16px"><span class="fill" style="width:${Math.round(r[1]/mx*100)}%;background:${r[2]}"></span></span><span class="num">${gbp(r[1])}</span></div>`).join("")}</div>
      <div class="stat-kpis" style="margin-top:16px">
        <div class="kpi" style="--k:${heat*pAC<heat*pGas?"var(--good)":"var(--crit)"}"><div class="l">Split vs gas, tutta la casa</div><div class="v">${heat*pAC<heat*pGas?"−":"+"}${gbp(Math.abs(heat*pGas-heat*pAC))}<small>a stagione</small></div><div class="d">${(Math.abs(1-pAC/pGas)*100).toFixed(0)}% ${heat*pAC<heat*pGas?"in meno":"in più"} per kWh di calore</div></div>
        <div class="kpi" style="--k:var(--orange)"><div class="l">SCOP di pareggio</div><div class="v">${beScop.toFixed(2)}</div><div class="d">sotto questo valore lo split costa più del gas; sopra, meno</div></div>
        <div class="kpi" style="--k:var(--sky)"><div class="l">Una stanza sola (${cst.room.toLocaleString("en-GB")} kWh)</div><div class="v">${gbp(roomAC)}<small>con lo split</small></div><div class="d">contro ${gbp(roomGas)} accendendo la caldaia per tutta la casa [vedi nota]</div></div>
      </div></div>
    <div class="card c12 insight"><h2>Come leggere i numeri</h2><ul>
      <li>[Certo] Con i prezzi Ofgem di oggi (gas 7,97 p/kWh, elettricità 26,32 p/kWh senza IVA fino a marzo 2027) il rapporto elettricità/gas è 3,3. Con una caldaia all'85% lo split pareggia a SCOP ${beScop.toFixed(1)}: sopra conviene, sotto no. Uno split moderno ben installato ci sta sopra per quasi tutto l'inverno del Sud-Est (vedi sezione Inverno: minime medie 2-4 °C), ma il margine è del 15-25%, non del 50%.</li>
      <li>[Certo] Il risparmio grande c'è dove non c'è il gas: contro stufe e termosifoni elettrici lo split costa un terzo. In UK circa 4 milioni di case non sono allacciate al gas (elettrico, gasolio, GPL) [Probabile, dato ONS/BEIS da verificare]: è il segmento dove "riscalda anche d'inverno" è un argomento economico, non solo di comfort.</li>
      <li>[Probabile] Il vero risparmio dello split in una casa col gas è comportamentale: scalda una stanza in 10 minuti invece di accendere tutto l'impianto. La card "una stanza sola" confronta il costo del calore nella stanza; nella pratica chi usa la caldaia per una stanza ne riscalda altre, e il costo reale del gas è più alto di quello indicato. Non abbiamo un dato UK solido su quanto: per questo lo indichiamo come lettura, non come cifra.</li>
      <li>[Certo] I costi fissi non cambiano: chi tiene il gas paga comunque 29,68 p/giorno di standing charge (108 £/anno). Staccare il gas conviene solo se si elimina anche cucina e acqua calda.</li>
      <li>[Certo] L'IVA zero sull'elettricità vale fino al 31 marzo 2027: da aprile il rapporto peggiora del 5% per lo split, salvo nuove decisioni. Il grant BUS da £2.500 per aria-aria, quando partirà, cambia il conto dell'investimento, non quello del kWh.</li>
      <li>[Ipotesi] Messaggio commerciale che regge: "una stanza calda in 10 minuti, a costo pari o inferiore al gas, e fresca d'estate". Non "dimezza la bolletta".</li></ul>
      <p class="src">Fonti: Ofgem, <a href="https://www.ofgem.gov.uk/publications/changes-energy-price-cap-between-1-october-and-31-december-2026" target="_blank" rel="noopener">price cap 1 ottobre-31 dicembre 2026</a> (elettricità 26,32 p/kWh e 54,83 p/giorno senza IVA; gas 7,97 p/kWh e 29,68 p/giorno IVA inclusa). Consumo tipico Ofgem (TDCV) casa media: 11.500 kWh gas e 2.700 kWh elettricità l'anno. Prezzo gasolio da riscaldamento: stima novembre 2026, da aggiornare. Il modello è semplificato: non considera perdite di distribuzione, zone non riscaldate, tariffe a fasce (Economy 7, tariffe pompa di calore a ~15 p/kWh notturni) che migliorano il conto dello split.</p></div>
  </div>`;
}
function bindCosts(){$("main").querySelectorAll('input[type=range][data-k]').forEach(i=>i.addEventListener("input",()=>{cst[i.dataset.k]=+i.value;try{localStorage.setItem("costs",JSON.stringify(cst));}catch(e){}const y=window.scrollY;render();window.scrollTo(0,y);const el=$("c_"+i.dataset.k);if(el)el.focus({preventScroll:true});}));}
