(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const NS='http://www.w3.org/2000/svg';
const el=(t,a={},p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e;};
/* Colors: A.A.I. blue and orange, bucket mapping B (warm means tax still owed). Keep in step with the --c-* tokens in shell.html.
   tax = the taxable bucket (the key predates the remap); red = tax paid (burnt orange now); gold = "your line" and the sweet-spot line (navy ink now). */
const C={tax:'#8fb3ea',taxL:'#bcd1f3',ira:'#f2a65e',iraL:'#f8cc9d',roth:'#2f5fe0',rothL:'#7fa2f2',hsa:'#1a2a78',ann:'#e6c49c',annL:'#f1dcc2',ss:'#bcc3d0',gain:'#7aa3e6',red:'#e0621e',gold:'#111a3a',ink:'#111a3a',ink3:'#5d6784',ink4:'#8a93ab',hair:'#dde2ec',glass:'#9aa3b8'};
const fmtK=v=>{const a=Math.abs(v),s=v<0?'-':'';if(a>=1e6)return s+'$'+(a/1e6).toFixed(a>=1e7?1:2)+'M';if(a>=1e3)return s+'$'+(a>=1e5?Math.round(a/1e3):(a/1e3).toFixed(1).replace(/\.0$/,''))+'K';return s+'$'+Math.round(a);};
const fmt$=v=>(v<0?'-$':'$')+Math.round(Math.abs(v)).toLocaleString('en-US');
const pct=(v,d=0)=>(v*100).toFixed(d)+'%';
const pctS=v=>{const x=Math.round(v*1000+1e-6)/10;const s=x.toFixed(1);return (s.endsWith('.0')?s.slice(0,-2):s)+'%';};
function money(s){s=String(s).trim().toLowerCase().replace(/[$,\s]/g,'');let m=1;if(s.endsWith('k')){m=1e3;s=s.slice(0,-1);}else if(s.endsWith('m')){m=1e6;s=s.slice(0,-1);}const v=parseFloat(s);return isFinite(v)?Math.max(0,v*m):0;}
function pctIn(s){const v=parseFloat(String(s).replace('%',''));return isFinite(v)?v/100:0;}
const int=id=>{const v=parseInt($('#'+id).value,10);return isFinite(v)?v:0;};
const mv=id=>money($('#'+id).value);
const pv=id=>pctIn($('#'+id).value);
const ease=t=>1-Math.pow(1-t,3);
const easeIO=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const sleep=ms=>new Promise(r=>setTimeout(r,RM?0:ms));
const debounce=(f,ms)=>{let h;return(...a)=>{clearTimeout(h);h=setTimeout(()=>f(...a),ms);};};

/* segmented controls */
function seg(id,cb){const box=$('#'+id);box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;[...box.children].forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));cb&&cb(b.dataset.v);});}
const segV=id=>{const b=$('#'+id+' [aria-pressed="true"]');return b?b.dataset.v:null;};
function setSeg(id,v){[...$('#'+id).children].forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.v)===String(v)?'true':'false'));}

/* money inputs format on blur */
$$('.money').forEach(i=>{i.addEventListener('blur',()=>{i.value=Math.round(money(i.value)).toLocaleString('en-US');});});
$$('.in:not(.money)').forEach(i=>{if(/%$/.test(i.value))i.addEventListener('blur',()=>{i.value=(pctIn(i.value)*100).toFixed(1).replace(/\.0$/,'')+'%';});});

/* ===== Yearly figures, kept current =====
   The figures built into this file are the fallback. A newer copy, figures.json, is published with the tool and
   updated each December once the IRS has released the next year's figures. A year in it replaces the built-in one
   only if it was checked more recently, and a new year is added. The last good copy is kept on this computer,
   so the page opens with it even offline. Every number is checked before it's used. */
const FIG_KEY='aai_b2b_figures_v1';
const FIG_URLS=(location.hostname==='devanaire02.github.io'?['figures.json']:[]).concat(['https://devanaire02.github.io/bucket-to-bracket/figures.json','https://raw.githubusercontent.com/devanaire02/bucket-to-bracket/main/figures.json']);
function figOK(y){const n=v=>typeof v==='number'&&isFinite(v)&&v>=0,arr=(a,k)=>Array.isArray(a)&&a.length===k&&a.every(n),pair=a=>arr(a,2)&&a[0]<a[1];
 try{return typeof y.source==='string'&&y.source.length<600&&!/[<>]/.test(y.source)&&/^\d{4}-\d{2}-\d{2}$/.test(y.lastVerified)
  &&['MFJ','S'].every(f=>arr(y[f].br,6)&&n(y[f].std)&&n(y[f].add)&&n(y[f].cg0)&&n(y[f].cg15))
  &&n(y.senior.amt)&&n(y.senior.phase)&&n(y.senior.thr.MFJ)&&n(y.senior.thr.S)&&n(y.irmaa.MFJ)&&n(y.irmaa.S)&&n(y.irmaaBase)
  &&['k401','catchup','superCatch','rothCatch','ira','iraCatch','qcd','dc'].every(k=>n(y[k]))
  &&pair(y.iraDed.S)&&pair(y.iraDed.MFJ)&&pair(y.iraDed.sp)&&pair(y.rothIra.S)&&pair(y.rothIra.MFJ)
  &&n(y.hsa.self)&&n(y.hsa.fam)&&n(y.hsa.catch)&&n(y.estate.fed)&&n(y.estate.IL);}catch(e){return false;}}
function figMerge(f){let ch=false;if(!f||f.schema!==1||!f.years||typeof f.years!=='object')return false;
 for(const k of Object.keys(f.years)){const yr=+k,y=f.years[k];if(!(yr>=2020&&yr<=2100)||!figOK(y))continue;
  if(!TAX[yr]||y.lastVerified>TAX[yr].lastVerified){TAX[yr]=y;ch=true;}}
 return ch;}
try{const c=JSON.parse(localStorage.getItem(FIG_KEY)||'null');if(c)figMerge(c);}catch(e){}

/* Tax year: the switch lists every year in TAX and opens on this calendar year (or the nearest year we have). */
const TY_LIST=Object.keys(TAX).map(Number).sort((a,b)=>a-b);
const TY_NOW=new Date().getFullYear();
const TY_DEF=TY_LIST.includes(TY_NOW)?TY_NOW:(TY_NOW<TY_LIST[0]?TY_LIST[0]:TY_LIST[TY_LIST.length-1]);
['f1Year','f2Year'].forEach(id=>{$('#'+id).innerHTML=TY_LIST.map(y=>`<button type="button" data-v="${y}" aria-pressed="${y===TY_DEF}">${y}</button>`).join('');});
const fmtDate=d=>d?new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'not yet';
const fmtMil=v=>'$'+(v/1e6).toLocaleString('en-US',{maximumFractionDigits:2})+' million';
/* Where the selected year's figures come from, shown under each tax-year switch and in the footer. */
function figsLine(ty){const Y=TAX[ty];return `${ty} tax figures, last checked ${fmtDate(Y.lastVerified)}. Sources are in the notes at the bottom.`;}
function figsFoot(ty){const Y=TAX[ty];return `<p class="figs"><b>${ty} figures.</b> ${Y.source}. Last checked ${fmtDate(Y.lastVerified)}.</p>`;}

/* The required disclaimer line; the year follows today's date. */
const LEGAL=`Educational illustration · Not tax or investment advice · ${new Date().getFullYear()}`;

/* ===== doors ===== */
const pill=$('#doorPill');
function placePill(){const b=$('.doors [aria-pressed="true"]');pill.style.left=b.offsetLeft+'px';pill.style.width=b.offsetWidth+'px';}
$$('.doors button').forEach(b=>b.addEventListener('click',()=>{if(HOW.open)howClose();
 $$('.doors button').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));placePill();
 $$('.door').forEach(d=>d.classList.toggle('on',d.id===b.dataset.door));
 window.scrollTo({top:0,behavior:RM?'auto':'smooth'});
 if(b.dataset.door==='d2'){render2(true);}else{renderFlow('static');}
}));
window.addEventListener('resize',placePill);

/* ===================== DOOR 1 ===================== */
const S1={strat:'bc',river:'bal',per:'kids',res:null,p:null};
const stratBox=$('#strats');
STRATS.forEach(s=>{const b=document.createElement('button');b.type='button';b.className='strat';b.dataset.k=s.k;b.setAttribute('aria-pressed',s.k===S1.strat?'true':'false');b.innerHTML=`<b>${s.name}</b><span>${s.short}</span>`;stratBox.appendChild(b);});
stratBox.addEventListener('click',e=>{const b=e.target.closest('.strat');if(!b)return;selectStrat(b.dataset.k);});
function selectStrat(k){S1.strat=k;$$('.strat').forEach(x=>x.setAttribute('aria-pressed',x.dataset.k===k?'true':'false'));$('#appFld').style.opacity=(k==='bc'||k==='fc')?1:.4;renderRiver();renderTable();renderHeirs();renderNotes();renderFlow(FD.geom?'morph':'static');
 if(typeof PV!=='undefined'&&PV.on){const sl=PV.slides[PV.i];if(sl&&sl.id==='flow')PV.bk=FD.steps.length-1;pvRefresh();}}

function readP(){
 const married=segV('f1Filing')==='MFJ';
 const stKey=$('#state').value;let st=STATES[stKey];
 if(stKey==='OT'){const r=pv('otRate');st={...st,ord:r,cg:r,retireExempt:segV('otRet')==='0'};}
 return {ty:+segV('f1Year'),married,ageA:int('ageA'),ageB:married?int('ageB'):int('ageA'),leA:int('leA'),leB:married?int('leB'):0,
  ssA:mv('ssA'),ssB:married?mv('ssB'):0,ssStartA:int('ssStartA'),ssStartB:int('ssStartB'),pension:mv('pension'),need:mv('need'),survPct:pv('surv'),
  purchase:mv('purchase'),purchaseSrc:$('#purchaseSrc').value,taxable:mv('taxable'),basisPct:+$('#basisPct').value/100,ira:mv('ira'),roth:mv('roth'),
  annuity:mv('annuity'),annBasisPct:+$('#annBasis').value/100,st,stKey,growth:pv('growth'),infl:pv('infl'),heirRate:pv('heir'),target:+segV('target'),appetite:+$('#appetite').value/100};
}
function compute1(){S1.p=readP();const r={};for(const s of STRATS)r[s.k]=simulate(S1.p,s.k);S1.res=r;}

/* ---------- income flow ---------- */
const NAVY='#111a3a';
const fsvg=$('#flow');
const FL={W:880,H:560,top:30,bot:60,xL:190,nW:12,c0:374,c1:516,xR:700};
const SRCS=[{k:'roth',n:'Tax-free',col:C.roth,segs:['roth']},{k:'taxable',n:'Taxable',col:C.tax,segs:['basis','gains']},{k:'annuity',n:'Annuity',col:C.ann,segs:['annBasis','annGain']},{k:'ira',n:'Tax-deferred',col:C.ira,segs:['conv','ira']},{k:'ss',n:'Social Security',col:C.ss,segs:['ssC','ssU']}];
const SEGS={roth:{lane:'top',col:C.roth,lbl:'Roth withdrawal',short:'Roth'},basis:{lane:'top',col:C.tax,lbl:'Cost basis returned',short:'Taxable basis'},annBasis:{lane:'top',col:C.ann,lbl:'Annuity basis returned',short:'Annuity basis'},
 gains:{lane:'col',col:C.tax,lbl:'Capital gains',short:'Gains'},annGain:{lane:'col',col:C.ann,lbl:'Annuity gains',short:'Annuity gains'},conv:{lane:'col',col:C.roth,lbl:'Roth conversion',short:'Conversion'},
 ira:{lane:'col',col:C.ira,lbl:'IRA withdrawal',short:'IRA'},ssC:{lane:'col',col:C.ss,lbl:'Social Security that counts',short:'Social Security'},ssU:{lane:'bot',col:C.ss,lbl:'Social Security that doesn’t count',short:'Social Security'}};
const TOPL=['roth','basis','annBasis'],COLT=['gains','annGain','conv','ira','ssC'],BOTL=['ssU'],INORD=[...TOPL,...COLT,...BOTL];
const DSTS=[{k:'tax',n:'Tax',col:C.red},{k:'rothN',n:'Into Roth',col:C.roth},{k:'spend',n:'Spending',col:NAVY},{k:'excess',n:'Back to taxable',col:C.taxL}];
const GROUPS=['ss','ira','conv','sale','ann','roth','tax'];
const SEG_G={ssC:'ss',ssU:'ss',ira:'ira',conv:'conv',basis:'sale',gains:'sale',annBasis:'ann',annGain:'ann',roth:'roth'};
const NODE_G={ss:'ss',ira:'ira',taxable:'sale',annuity:'ann',roth:'roth'};
const DST_G={tax:'tax',rothN:'conv',spend:'tax',excess:'tax'};
const RKEYS=[];INORD.forEach(s=>DSTS.forEach(d=>{if((s==='conv')===(d.k==='rothN'))RKEYS.push('R:'+s+'>'+d.k);}));
function famts(y){const f=y.flows,tx=y.tax;const a={roth:f.roth,basis:Math.max(0,f.sale-f.gains),annBasis:f.annBasis,gains:f.gains,annGain:f.annGain,conv:f.conv,ira:f.ira,ssC:tx.ssT+f.pension,ssU:Math.max(0,f.ss-tx.ssT)};
 const cash=a.roth+a.basis+a.annBasis+a.gains+a.annGain+a.ira+a.ssC+a.ssU;a.tax=tx.total;a.excess=y.excess;a.spend=Math.max(0,cash-a.tax-a.excess);a.rothN=a.conv;return a;}
function fscale(){let mT=0,mB=0,mL=0,mR=0,mC=0;
 for(const s of STRATS){const y=S1.res[s.k].year0,a=famts(y);mT=Math.max(mT,a.roth+a.basis+a.annBasis);mB=Math.max(mB,a.ssU);
  mL=Math.max(mL,SRCS.reduce((t,n)=>t+n.segs.reduce((u,g)=>u+a[g],0),0));mR=Math.max(mR,a.tax+a.conv+a.spend+a.excess);mC=Math.max(mC,y.tax.agi,y.top+y.ded);}
 mC*=1.1;const LH=FL.H-FL.top-FL.bot;
 const k=Math.min((LH-(mT>0?24:0)-(mB>0?14:0))/(mT+mC+mB),(LH-4*12)/(mL||1),(LH-3*14)/(mR||1));
 const colTop=FL.top+mT*k+(mT>0?24:0);return {k,mT,mB,mC,colTop,colBot:colTop+mC*k};}
function fgeom(y,S){
 const a=famts(y),k=S.k,LH=FL.H-FL.top-FL.bot;const g={a,y,nodes:{},segL:{},lane:{},dst:{},pieces:{},amt:{}};
 const hs=SRCS.map(n=>n.segs.reduce((t,s)=>t+a[s],0)*k);const nz=hs.filter(h=>h>.5).length,sum=hs.reduce((x,v)=>x+v,0);
 const gap=nz>1?Math.max(12,Math.min(64,(LH-sum)/(nz-1))):0;let yy=FL.top;
 SRCS.forEach((n,i)=>{const h=hs[i];g.nodes[n.k]=[yy,h];let sy=yy;n.segs.forEach(s=>{const hh=a[s]*k;g.segL[s]=[sy,sy+hh];sy+=hh;});if(h>.5)yy+=h+gap;});
 let ty=FL.top;TOPL.forEach(s=>{const h=a[s]*k;g.lane[s]=[ty,ty+h];ty+=h;});
 let cy=S.colBot;COLT.slice().reverse().forEach(s=>{const h=a[s]*k;g.lane[s]=[cy-h,cy];cy-=h;});
 let by=S.colBot+14;BOTL.forEach(s=>{const h=a[s]*k;g.lane[s]=[by,by+h];by+=h;});
 const cap={tax:a.tax,spend:a.spend,excess:a.excess},flows=[];
 INORD.forEach(s=>{let rem=a[s];if(s==='conv'){if(rem>0)flows.push([s,'rothN',rem]);return;}
  for(const d of ['tax','spend','excess']){if(rem<=1e-6)break;const t=Math.min(rem,cap[d]);if(t>1e-6){flows.push([s,d,t]);cap[d]-=t;rem-=t;}}
  if(rem>1e-6)flows.push([s,'spend',rem]);});
 const dh=DSTS.map(d=>a[d.k]*k),dnz=dh.filter(h=>h>.5).length,dsum=dh.reduce((x,v)=>x+v,0);
 const dgap=dnz>1?Math.max(14,Math.min(72,(LH-dsum)/(dnz-1))):0;let dy=FL.top;
 DSTS.forEach((d,i)=>{g.dst[d.k]=[dy,dh[i]];if(dh[i]>.5)dy+=dh[i]+dgap;});
 const sc={},dc={};INORD.forEach(s=>sc[s]=g.lane[s][0]);DSTS.forEach(d=>dc[d.k]=g.dst[d.k][0]);
 flows.forEach(([s,d,amt])=>{const h=amt*k,a0=sc[s],b0=dc[d];sc[s]+=h;dc[d]+=h;g.pieces['R:'+s+'>'+d]=[FL.c1,a0,a0+h,FL.xR,b0,b0+h,0];g.amt['R:'+s+'>'+d]=amt;});
 RKEYS.forEach(key=>{if(!g.pieces[key]){const [s,d]=key.slice(2).split('>');g.pieces[key]=[FL.c1,sc[s],sc[s],FL.xR,dc[d],dc[d],0];g.amt[key]=0;}});
 INORD.forEach(s=>{const L=g.segL[s],ln=g.lane[s];g.pieces['L:'+s]=[FL.xL+FL.nW,L[0],L[1],FL.c0,ln[0],ln[1],SEGS[s].lane!=='col'?1:0];g.amt['L:'+s]=a[s];});
 return g;}
const f1=v=>v.toFixed(1);
function ribD(p){const [x0,a0,b0,x1,a1,b1,str]=p;const xm=(x0+x1)/2;
 const out=`M${f1(x0)},${f1(a0)}C${f1(xm)},${f1(a0)} ${f1(xm)},${f1(a1)} ${f1(x1)},${f1(a1)}`;const back=`C${f1(xm)},${f1(b1)} ${f1(xm)},${f1(b0)} ${f1(x0)},${f1(b0)}Z`;
 return str?`${out}L${FL.c1},${f1(a1)}L${FL.c1},${f1(b1)}L${f1(x1)},${f1(b1)}${back}`:`${out}L${f1(x1)},${f1(b1)}${back}`;}
const FD={g:{},rib:{},node:{},nlab:{},layer:{},dnode:{},dlab:{},clip:{},geom:null,S:null,shown:new Set(),run:0,steps:[],built:false};
function buildFlow(){
 fsvg.innerHTML='';const defs=el('defs',{},fsvg);
 const hp=el('pattern',{id:'gainHatch',width:7,height:7,patternUnits:'userSpaceOnUse',patternTransform:'rotate(45)'},defs);el('rect',{width:2.2,height:7,fill:'rgba(255,255,255,.55)'},hp);
 const fc=el('clipPath',{id:'fillClip'},defs);FD.fillRect=el('rect',{x:FL.c0,width:FL.c1-FL.c0,y:0,height:0},fc);
 FD.bands=el('g',{},fsvg);
 GROUPS.forEach(gn=>{const cp=el('clipPath',{id:'cg_'+gn},defs);const x0=gn==='tax'?FL.c1-1:0;FD.clip[gn]=el('rect',{x:x0,y:0,width:0,height:FL.H,'data-x0':x0},cp);FD.g[gn]=el('g',{'clip-path':`url(#cg_${gn})`},fsvg);});
 const addRib=(key,col,gn)=>{const p=el('path',{class:'rib',fill:col,'fill-opacity':.36,'data-k':key},FD.g[gn]);FD.rib[key]=p;};
 INORD.forEach(s=>addRib('L:'+s,SEGS[s].col,SEG_G[s]));
 RKEYS.forEach(key=>{const s=key.slice(2).split('>')[0],d=key.split('>')[1];addRib(key,SEGS[s].col,DST_G[d]);});
 COLT.forEach(s=>{FD.layer[s]=el('rect',{x:FL.c0,width:FL.c1-FL.c0,y:0,height:0,fill:SEGS[s].col},FD.g[SEG_G[s]]);});
 FD.hatch=el('rect',{x:FL.c0,width:FL.c1-FL.c0,y:0,height:0,fill:'url(#gainHatch)'},FD.g.sale);
 FD.over=el('g',{},fsvg);
 SRCS.forEach(n=>{const g=FD.g[NODE_G[n.k]];FD.node[n.k]=el('rect',{x:FL.xL,width:FL.nW,y:0,height:0,fill:n.col,rx:1.5},g);
  const t1=el('text',{x:FL.xL-12,'text-anchor':'end','font-family':'Archivo','font-size':18,'font-weight':600,fill:C.ink},g);const t2=el('text',{x:FL.xL-12,'text-anchor':'end','font-family':'Archivo','font-size':14.5,fill:C.ink3},g);FD.nlab[n.k]=[t1,t2];t1.textContent=n.n;});
 DSTS.forEach(d=>{const g=FD.g[DST_G[d.k]];FD.dnode[d.k]=el('rect',{x:FL.xR,width:FL.nW,y:0,height:0,fill:d.col,rx:1.5},g);
  const t1=el('text',{x:FL.xR+FL.nW+12,'font-family':'Archivo','font-size':18,'font-weight':600,fill:C.ink},g);const t2=el('text',{x:FL.xR+FL.nW+12,'font-family':'Archivo','font-size':14.5,fill:C.ink3},g);FD.dlab[d.k]=[t1,t2];t1.textContent=d.n;});
 FD.topCap=el('text',{'text-anchor':'middle','font-family':'Archivo','font-size':13.5,fill:C.ink3,opacity:0},FD.g.sale);FD.topCap.textContent='Not counted as income';
 FD.colCap=el('text',{x:(FL.c0+FL.c1)/2,y:FL.H-30,'text-anchor':'middle','font-family':'Archivo','font-size':13.5,fill:C.ink3},fsvg);FD.colCap.textContent='Counted as income';
 FD.colVal=el('text',{x:(FL.c0+FL.c1)/2,y:FL.H-8,'text-anchor':'middle','font-family':'Archivo','font-size':19,'font-weight':600,fill:C.ink},fsvg);
 /* hover */
 const tip=$('#flowTip'),box=$('#flowBox');
 fsvg.addEventListener('mousemove',e=>{const t=e.target.closest('.rib');if(!t){fsvg.classList.remove('hovering');tip.style.opacity=0;return;}
  const key=t.dataset.k,g=FD.geom;if(!g)return;const amt=g.amt[key]||0;if(amt<1){tip.style.opacity=0;return;}
  fsvg.classList.add('hovering');$$('#flow .rib.hot').forEach(r=>r.classList.remove('hot'));t.classList.add('hot');
  let h;if(key[0]==='L'){const s=key.slice(2);h=`<b>${SEGS[s].lbl}</b><div class="r"><span>${SEGS[s].lane==='col'?'Counts as income':'Not counted as income'}</span><span>${fmt$(amt)}</span></div>`;}
  else{const [s,d]=key.slice(2).split('>');h=`<b>${SEGS[s].short} → ${DSTS.find(x=>x.k===d).n}</b><div class="r"><span>Amount</span><span>${fmt$(amt)}</span></div>`;}
  tip.innerHTML=h;const r=box.getBoundingClientRect();tip.style.opacity=1;tip.style.left=Math.min(r.width-220,e.clientX-r.left+14)+'px';tip.style.top=(e.clientY-r.top+14)+'px';});
 fsvg.addEventListener('mouseleave',()=>{fsvg.classList.remove('hovering');tip.style.opacity=0;});
 $('#flowLegend').innerHTML=`<span><i style="background:${C.ink};height:2px;border-radius:0"></i>Bracket lines</span><span><i style="background:${C.gold};height:3px;border-radius:0"></i>Your line</span><span><i style="background:repeating-linear-gradient(45deg,${C.tax} 0 3px,#dce8fa 3px 5px)"></i>Taxed as capital gains</span>`;
 FD.built=true;}
function drawBands(g,S){
 const b=FD.bands;b.innerHTML='';const o=FD.over;o.innerHTML='';const y=g.y,T=TAX[S1.p.ty][y.filing],ded=y.ded,k=S.k;
 const Y=v=>S.colBot-v*k,cx0=FL.c0,cx1=FL.c1,w=cx1-cx0;const lines=[ded,...T.br.map(x=>x+ded)];const labels=['0%','10%','12%','22%','24%','32%','35%','37%'];
 el('rect',{x:cx0,y:S.colTop,width:w,height:S.colBot-S.colTop,fill:'#f5f7fb',stroke:C.hair,'stroke-width':1},b);
 let prev=0,lastLab=1e9,lastR=1e9;const wl=el('g',{'clip-path':'url(#fillClip)'},o);
 lines.concat([S.mC]).forEach((v,i)=>{const vv=Math.min(v,S.mC);if(prev>=S.mC)return;const y0=Y(vv),y1=Y(prev);
  if(i%2===1)el('rect',{x:cx0,y:y0,width:w,height:y1-y0,fill:'#ebeff6'},b);
  const mid=(y0+y1)/2+4.5;if(y1-y0>=15&&Math.abs(lastLab-mid)>=15){lastLab=mid;el('text',{x:cx0+10,y:mid,'font-family':'Archivo','font-size':13.5,'font-weight':500,fill:'rgba(17,26,58,.5)'},b).textContent=labels[i];
   el('text',{x:cx0+10,y:mid,'font-family':'Archivo','font-size':13.5,'font-weight':500,fill:'rgba(255,255,255,.9)'},wl).textContent=labels[i];}
  if(v<S.mC){el('line',{x1:cx0,x2:cx1,y1:y0,y2:y0,stroke:'rgba(17,26,58,.28)','stroke-width':1,'stroke-dasharray':'3 4'},o);
   if(Math.abs(lastR-y0)>=15&&i>0&&Math.abs(v-(y.top+ded))>1){lastR=y0;el('text',{x:cx1-8,y:y0-4,'text-anchor':'end','font-family':'Archivo','font-size':11,fill:'rgba(17,26,58,.5)'},b).textContent=fmtK(v);
    el('text',{x:cx1-8,y:y0-4,'text-anchor':'end','font-family':'Archivo','font-size':11,fill:'rgba(255,255,255,.85)'},wl).textContent=fmtK(v);}}
  prev=v;});
 const tv=y.top+ded,tyy=Y(tv);
 el('line',{x1:cx0-12,x2:cx1+12,y1:tyy,y2:tyy,stroke:C.gold,'stroke-width':2.6},o);
 el('circle',{cx:cx0-12,cy:tyy,r:3.6,fill:C.gold},o);
 el('text',{x:cx0-20,y:tyy+5,'text-anchor':'end','font-family':'Archivo','font-size':15,'font-weight':600,fill:C.ink,stroke:'#fff','stroke-width':4,'paint-order':'stroke'},o).textContent=`Top of ${pct(S1.p.target)}`;
 el('text',{x:cx1+18,y:tyy+5,'font-family':'Archivo','font-size':13,'font-weight':600,fill:C.ink,stroke:'#fff','stroke-width':4,'paint-order':'stroke'},o).textContent=fmtK(tv);
}
function applyGeom(g,S){
 const a=g.a;
 for(const key in FD.rib)FD.rib[key].setAttribute('d',ribD(g.pieces[key]));
 COLT.forEach(s=>{const [y0,y1]=g.lane[s];FD.layer[s].setAttribute('y',f1(y0));FD.layer[s].setAttribute('height',f1(Math.max(0,y1-y0)));});
 const [gy0,gy1]=g.lane.gains;FD.hatch.setAttribute('y',f1(gy0));FD.hatch.setAttribute('height',f1(Math.max(0,gy1-gy0)));
 SRCS.forEach(n=>{const [yy,h]=g.nodes[n.k];FD.node[n.k].setAttribute('y',f1(yy));FD.node[n.k].setAttribute('height',f1(Math.max(0,h)));
  const amt=n.segs.reduce((t,s)=>t+a[s],0),[t1,t2]=FD.nlab[n.k],c=yy+h/2;const one=h<34;
  t1.setAttribute('y',f1(one?c+6:c-4));t2.setAttribute('y',f1(one?c+6:c+15));t2.textContent=fmtK(amt);
  t2.setAttribute('x',FL.xL-12);t1.setAttribute('x',one?FL.xL-12-(String(fmtK(amt)).length*8.7+9):FL.xL-12);
  const vis=amt>1?1:0;t1.setAttribute('opacity',vis);t2.setAttribute('opacity',vis);});
 DSTS.forEach(d=>{const [yy,h]=g.dst[d.k];FD.dnode[d.k].setAttribute('y',f1(yy));FD.dnode[d.k].setAttribute('height',f1(Math.max(0,h)));
  const amt=a[d.k],[t1,t2]=FD.dlab[d.k],c=yy+h/2,one=h<34;const x=FL.xR+FL.nW+12;
  t1.setAttribute('y',f1(one?c+6:c-4));t2.setAttribute('y',f1(one?c+6:c+15));t2.textContent=fmtK(amt);
  if(one){t2.setAttribute('x',x+(d.n.length*9.3+9));}else t2.setAttribute('x',x);
  const vis=amt>1?1:0;t1.setAttribute('opacity',vis);t2.setAttribute('opacity',vis);});
 const topTot=a.roth+a.basis+a.annBasis;FD.topCap.setAttribute('x',(FL.c0+FL.c1)/2);FD.topCap.setAttribute('y',f1(Math.min(S.colTop-8,FL.top+topTot*S.k+15)));FD.topCap.setAttribute('opacity',topTot>1?1:0);
 FD.colVal.textContent=fmt$(g.y.tax.agi);
 updateFillClip(g);
}
function updateFillClip(g){const g0=g||FD.geom;if(!g0)return;let top=FD.S.colBot;COLT.forEach(s=>{if(FD.shown.has(SEG_G[s])&&g0.a[s]>0)top=Math.min(top,g0.lane[s][0]);});FD.fillRect.setAttribute('y',f1(top));FD.fillRect.setAttribute('height',f1(Math.max(0,FD.S.colBot-top)));}
function lerpGeom(A,B,t){const g={a:B.a,y:B.y,nodes:{},lane:{},dst:{},pieces:{},amt:B.amt};const L=(x,y)=>x+(y-x)*t;
 for(const k in B.pieces){const p=A.pieces[k]||B.pieces[k],q=B.pieces[k];g.pieces[k]=q.map((v,i)=>i===6?q[6]||p[6]:L(p[i],v));}
 for(const k in B.nodes)g.nodes[k]=[L(A.nodes[k][0],B.nodes[k][0]),L(A.nodes[k][1],B.nodes[k][1])];
 for(const k in B.lane)g.lane[k]=[L(A.lane[k][0],B.lane[k][0]),L(A.lane[k][1],B.lane[k][1])];
 for(const k in B.dst)g.dst[k]=[L(A.dst[k][0],B.dst[k][0]),L(A.dst[k][1],B.dst[k][1])];
 return g;}
function flowSteps(k){
 const r=S1.res[k],y=r.year0,a=famts(y),f=y.flows,tx=y.tax,p=S1.p;const st=[];const rmd=Math.min(y.rmd,f.ira);
 if(a.ssC+a.ssU>0)st.push({g:['ss'],col:C.ss,h:'Social Security',t:'Social Security arrives',v:fmt$(f.ss+f.pension),d:a.ssU>1?`${fmt$(a.ssC)} counts as income; ${fmt$(a.ssU)} doesn’t.`:`All of it counts as income.`});
 if(a.ira>1){const atLine=Math.abs(tx.ordTaxable-y.top)<500&&f.conv<1;st.push({g:['ira'],col:C.ira,h:'Tax-deferred',t:(k==='tf'||k==='fc')&&rmd<a.ira-1?'IRA covers the gap':'IRA withdrawal for spending',v:fmt$(a.ira),
  d:(rmd>1?`Includes the ${fmt$(rmd)} required withdrawal. `:'')+((k==='bl'||k==='bc')?(atLine?`Fills right up to your line.`:`Stops at ${fmtK(a.ssC+a.ira)} of income, under your line.`):'Taxed as ordinary income.')});}
 if(a.conv>1)st.push({g:a.ira>1?['conv']:['ira','conv'],col:C.roth,h:'Tax-deferred',t:'Converted to Roth',v:fmt$(a.conv),d:'Fills the room left under your line. Taxed now, then never again.'});
 if(a.gains+a.basis>1)st.push({g:['sale'],col:C.tax,h:'Taxable',t:'Sold from taxable',v:fmt$(a.gains+a.basis),d:`Only the ${fmt$(a.gains)} gain counts, at capital-gains rates. The basis comes back untaxed.`});
 if(a.annGain+a.annBasis>1)st.push({g:['ann'],col:C.ann,h:'Annuity',t:'Drawn from the annuity',v:fmt$(a.annGain+a.annBasis),d:`Gains come out first, taxed as ordinary income: ${fmt$(a.annGain)}.`});
 if(a.roth>1)st.push({g:['roth'],col:C.roth,h:'Tax-free',t:'Taken from Roth',v:fmt$(a.roth),d:'Never counts as income.'});
 st.push({g:['tax'],col:C.red,h:'Result',t:'Tax for the year',v:fmt$(tx.total),d:`Federal ${fmt$(tx.fed+tx.niit)}${tx.state>1?`, ${p.st.name} ${fmt$(tx.state)}`:''}. ${fmt$(a.spend)} left to spend${a.excess>1?`, ${fmt$(a.excess)} back into taxable`:''}.`});
 return st;}
function renderStepCards(){const ol=$('#steps');ol.innerHTML=FD.steps.map((s,i)=>`<li tabindex="0" aria-label="Show through step ${i+1}"><div class="h"><i style="background:${s.col}"></i>${s.h}</div><div class="t">${s.t}</div><div class="v">${s.v}</div><div class="d">${s.d}</div></li>`).join('');}
function markCards(n){$$('#steps li').forEach((li,i)=>{li.classList.toggle('on',i<n);li.classList.toggle('now',i===n-1&&n<FD.steps.length);});}
/* The presenter sets the pace: a step runs only on a click or key, and each step settles before the next one starts.
   A press that arrives mid-step waits (FD.queue) and runs once the step has settled. Nothing runs on a timer. */
const DRAW=1400;
FD.at=0;FD.busy=false;FD.queue=null;
function setGroupVis(gn,on,animate){const r=FD.clip[gn],x0=+r.dataset.x0,full=FL.W-x0+2;const to=on?full:0;const tok=r._tok=(r._tok||0)+1;
 if(!animate||RM){r.setAttribute('width',to);return Promise.resolve();}const from=+r.getAttribute('width');return tween(t=>{if(r._tok===tok)r.setAttribute('width',from+(to-from)*t);},on?DRAW:420,ease);}
async function revealTo(n,animate,id){const want=new Set();FD.steps.slice(0,n).forEach(s=>s.g.forEach(x=>want.add(x)));
 const outs=[];GROUPS.forEach(gn=>{if(!want.has(gn)&&FD.shown.has(gn)){FD.shown.delete(gn);outs.push(setGroupVis(gn,false,!!animate));}});updateFillClip();
 if(n<FD.steps.length)setKpis(S1.strat,true);
 if(animate&&outs.length){await Promise.all(outs);if(id!==FD.run)return false;}
 if(animate==='all'){const fresh=[];for(let i=0;i<n;i++)FD.steps[i].g.forEach(x=>{if(!FD.shown.has(x)){FD.shown.add(x);fresh.push(x);}});updateFillClip();markCards(n);
  await Promise.all(fresh.map(x=>setGroupVis(x,true,true)));}
 else{let k=0;while(k<n&&FD.steps[k].g.every(x=>FD.shown.has(x)))k++;markCards(animate?k:n);
  for(let i=0;i<n;i++){const fresh=FD.steps[i].g.filter(x=>!FD.shown.has(x));if(!fresh.length)continue;fresh.forEach(x=>FD.shown.add(x));updateFillClip();
   if(animate){markCards(i+1);await Promise.all(fresh.map(x=>setGroupVis(x,true,true)));if(id!==FD.run)return false;}else fresh.forEach(x=>setGroupVis(x,true,false));}
  markCards(n);}
 if(id!==FD.run)return false;
 if(n>=FD.steps.length)setKpis(S1.strat,false);return true;}
async function flowGo(n,animate){n=Math.max(0,Math.min(FD.steps.length,n));const id=++FD.run;FD.at=n;
 if(!animate){FD.busy=false;FD.queue=null;}else FD.busy=true;
 flowSync();const ok=await revealTo(n,animate,id);
 if(id!==FD.run)return false;
 FD.busy=false;flowSync();
 if(FD.queue){const q=FD.queue;FD.queue=null;return flowGo(q,true);}
 if(typeof PV!=='undefined')pvDrain();
 return ok;}
/* A step request from the page: runs now, or waits for the current step to settle. */
function flowReq(n){n=Math.max(0,Math.min(FD.steps.length,n));if(FD.busy){FD.queue=n;flowSync();return;}if(n!==FD.at)flowGo(n,true);}
const flowStep=d=>flowReq(FD.at+d);
function flowSync(){const n=FD.steps.length,at=FD.at,c=$('#flowCtl');if(!c)return;
 $('#fcBack').disabled=at<=0;$('#fcNext').disabled=at>=n;$('#fcStart').disabled=at===0;$('#fcAll').disabled=at>=n;
 $('#fcLbl').innerHTML=at===0?`${n} steps. Press → or click the chart to take them one at a time.`:`<b>Step ${at} of ${n}</b><span>${FD.steps[at-1].t}</span>`;
 $('#flow').classList.toggle('stepping',at<n);
 if(typeof PV!=='undefined'&&PV.on&&PV.slides[PV.i]&&PV.slides[PV.i].id==='flow')pvBar();}
$('#fcBack').addEventListener('click',()=>flowStep(-1));
$('#fcNext').addEventListener('click',()=>flowStep(1));
$('#fcStart').addEventListener('click',()=>flowGo(0,false));
$('#fcAll').addEventListener('click',()=>flowGo(FD.steps.length,'all'));
$('#flow').addEventListener('click',()=>{if(FD.at<FD.steps.length)flowStep(1);});
$('#steps').addEventListener('click',e=>{const li=e.target.closest('li');if(!li)return;flowReq([...li.parentNode.children].indexOf(li)+1);});
$('#steps').addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const li=e.target.closest('li');if(!li)return;e.preventDefault();flowReq([...li.parentNode.children].indexOf(li)+1);});
$('#flowCard').addEventListener('keydown',e=>{if(typeof PV!=='undefined'&&PV.on)return;const t=e.target;if(t.closest('input,select,textarea,.strats,.seg'))return;
 const k=e.key;if(k==='ArrowRight'||k==='PageDown'||(k===' '&&!t.closest('button,li'))){e.preventDefault();flowStep(1);}
 else if(k==='ArrowLeft'||k==='PageUp'){e.preventDefault();flowStep(-1);}});
let morphAnim=0;
function renderFlow(mode){
 if(!FD.built)buildFlow();
 const S=fscale();const y=S1.res[S1.strat].year0;const g=fgeom(y,S);const prevG=FD.geom;const sameScale=FD.S&&Math.abs(FD.S.k-S.k)<1e-9&&Math.abs(FD.S.colBot-S.colBot)<.01;
 FD.S=S;FD.steps=flowSteps(S1.strat);renderStepCards();
 $('#flowSub').textContent=`${STRATS.find(s=>s.k===S1.strat).name}, ${S1.p.ty}. Bands are the tax brackets. Hover any flow for its amount; click the chart to step forward.`;
 drawBands(g,S);
 if(mode==='morph'&&prevG&&!RM){const id=++morphAnim;FD.run++;
  FD.busy=false;FD.queue=null;FD.at=FD.steps.length;GROUPS.forEach(gn=>{FD.shown.add(gn);setGroupVis(gn,true,false);});markCards(FD.steps.length);flowSync();
  const t0=performance.now(),ms=900;const step=now=>{if(id!==morphAnim)return;const t=Math.max(0,Math.min(1,(now-t0)/ms));FD.geom=lerpGeom(prevG,g,easeIO(t));applyGeom(FD.geom,S);if(t<1)requestAnimationFrame(step);else{FD.geom=g;applyGeom(g,S);}};requestAnimationFrame(step);
  setKpis(S1.strat,false);return;}
 FD.geom=g;applyGeom(g,S);
 if(mode==='hold'){FD.run++;FD.busy=false;FD.queue=null;FD.at=0;GROUPS.forEach(gn=>{FD.shown.delete(gn);setGroupVis(gn,false,false);});updateFillClip();markCards(0);setKpis(S1.strat,true);flowSync();}
 else{FD.run++;FD.busy=false;FD.queue=null;FD.at=FD.steps.length;GROUPS.forEach(gn=>{FD.shown.add(gn);setGroupVis(gn,true,false);});updateFillClip();markCards(FD.steps.length);setKpis(S1.strat,false);flowSync();}
}
function setKpis(k,pending){
 const r=S1.res[k],y=r.year0,f=y.flows,tx=y.tax,p=S1.p;
 const gross=f.ss+f.pension+f.ira+f.sale+f.annGain+f.annBasis+f.roth;
 if(pending){['kTax','kEff','kRoth','kCost'].forEach(i=>$('#'+i).textContent='–');['kTaxS','kEffS','kRothS','kCostS'].forEach(i=>$('#'+i).innerHTML='&nbsp;');return;}
 showNum($('#kTax'),tx.total,fmtK);$('#kTaxS').textContent=`Federal ${fmtK(tx.fed+tx.niit)}${tx.state>0?`, ${p.st.name} ${fmtK(tx.state)}`:''}`;
 $('#kEff').textContent=pctS(gross>0?tx.total/gross:0);$('#kEffS').textContent=`Top bracket reached: ${pct(tx.marginal)}`;
 showNum($('#kRoth'),f.conv,fmtK);$('#kRothS').textContent=f.conv>0?'Never taxed again':'Nothing converted this year';
 const base=k==='bc'?S1.res.bl:(k==='fc'?S1.res.tf:null);
 if(base&&f.conv>1){const extra=tx.total-base.year0.tax.total;const c=extra/f.conv;$('#kCost').textContent=Math.round(c*100)+'¢';
  $('#kCostS').textContent=`vs ${Math.round(p.heirRate*100)}¢ if heirs inherit it`;}
 else{$('#kCost').textContent='–';$('#kCostS').textContent='Applies when you convert';}
}
/* Numbers never count or tick while on screen: the final value is set at once, and a changed value fades in. */
function showNum(node,to,f){const t=f(to);if(node.textContent===t)return;node.textContent=t;if(!RM)node.animate([{opacity:0},{opacity:1}],{duration:380,easing:'ease-out'});}
function tween(fn,ms,ez=ease){return new Promise(res=>{if(RM||ms<=0){fn(1);res();return;}const t0=performance.now();const step=now=>{const t=Math.max(0,Math.min(1,(now-t0)/ms));fn(ez(t));if(t<1)requestAnimationFrame(step);else res();};requestAnimationFrame(step);});}

/* ---------- river chart ---------- */
const RV={W:1000,H:380,l:62,r:18,t:16,b:40,prev:null,anim:null};
const SERIES=[{k:'I',name:'Tax-deferred',col:C.ira},{k:'A',name:'Annuity',col:C.ann},{k:'V',name:'Taxable',col:C.tax},{k:'R',name:'Tax-free',col:C.roth}];
const INC=[{k:'ss',name:'Social Security',col:C.ss},{k:'ira',name:'IRA withdrawals',col:C.ira},{k:'conv',name:'Roth conversions',col:C.roth},{k:'ann',name:'Annuity gains',col:C.ann},{k:'gain',name:'Capital gains',col:C.gain}];
function riverData(k){const r=S1.res[k];const ys=r.years;const pts=ys.map(y=>({age:y.ageA,V:y.startBal.V,I:y.startBal.I,R:y.startBal.R,A:y.startBal.A}));const L=ys[ys.length-1];pts.push({age:L.ageA+1,V:L.growBal.V,I:L.growBal.I,R:L.growBal.R,A:L.growBal.A});return pts;}
function niceMax(v){const e=Math.pow(10,Math.floor(Math.log10(v||1)));const m=v/e;const n=m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10;return n*e;}
function renderRiver(){
 RV.r=S1.river==='inc'?50:18;const s=$('#river');s.innerHTML='';s.setAttribute('viewBox',`0 0 ${RV.W} ${RV.H}`);const W=RV.W,H=RV.H,l=RV.l,r=RV.r,t=RV.t,b=RV.b;const k=S1.strat;
 const lg=$('#riverLegend');lg.innerHTML=(S1.river==='bal'?SERIES.slice().reverse():INC).map(x=>`<span><i style="background:${x.col}"></i>${x.name}</span>`).join('')+(S1.river==='inc'?`<span><i style="background:${C.gold};height:3px"></i>Your line</span><span><i style="background:${C.ink};height:1px;opacity:.5"></i>Top of each bracket</span>`:'');
 if(S1.river==='bal'){
  const all=STRATS.map(x=>riverData(x.k));let mx=0;all.forEach(a=>a.forEach(p=>mx=Math.max(mx,p.V+p.I+p.R+p.A)));mx=niceMax(mx*1.04);
  const data=riverData(k);const n=data.length;const X=i=>l+(W-l-r)*i/(n-1),Y=v=>H-b-(H-b-t)*v/mx;
  axes(s,mx,Y,data.map(d=>d.age),X);
  const paths=SERIES.map(sr=>el('path',{fill:sr.col,opacity:.92},s));
  const draw=(dd)=>{let base=new Array(n).fill(0);SERIES.forEach((sr,si)=>{const top=dd.map((p,i)=>base[i]+p[sr.k]);let d=`M${X(0)},${Y(top[0])}`;for(let i=1;i<n;i++)d+=` L${X(i)},${Y(top[i])}`;for(let i=n-1;i>=0;i--)d+=` L${X(i)},${Y(base[i])}`;paths[si].setAttribute('d',d+'Z');base=top;});};
  const from=RV.prev&&RV.prev.length===n?RV.prev:data.map(p=>({...p,V:0,I:0,R:0,A:0}));
  cancelAnimationFrame(RV.anim);const t0=performance.now(),ms=RM?0:800;
  const step=now=>{const q=ms?ease(Math.max(0,Math.min(1,(now-t0)/ms))):1;draw(data.map((p,i)=>({V:from[i].V+(p.V-from[i].V)*q,I:from[i].I+(p.I-from[i].I)*q,R:from[i].R+(p.R-from[i].R)*q,A:from[i].A+(p.A-from[i].A)*q})));if(q<1)RV.anim=requestAnimationFrame(step);};RV.anim=requestAnimationFrame(step);
  RV.prev=data;
  deathMark(s,X,data.map(d=>d.age),Y(mx));
  hover(s,n,X,i=>{const p=data[i],yr=S1.res[k].years[Math.min(i,S1.res[k].years.length-1)];return `<b>Age ${p.age}</b>${SERIES.slice().reverse().map(sr=>`<div class="r"><span>${sr.name}</span><span>${fmtK(p[sr.k])}</span></div>`).join('')}<div class="r" style="border-top:1px solid rgba(255,255,255,.2);margin-top:4px;padding-top:4px"><span>Tax that year</span><span>${i<S1.res[k].years.length?fmtK(yr.tax.total):'–'}</span></div>`;});
 }else{
  const ys=S1.res[k].years;const n=ys.length;let mx=0;STRATS.forEach(x=>S1.res[x.k].years.forEach(y=>{mx=Math.max(mx,y.tax.agi,y.top+y.ded);}));mx=niceMax(mx*1.05);
  const bw=(W-l-r)/n;const X=i=>l+bw*i+bw/2,Y=v=>H-b-(H-b-t)*v/mx;
  axes(s,mx,Y,ys.map(y=>y.ageA),i=>X(i));
  const g=el('g',{},s);
  ys.forEach((y,i)=>{const f=y.flows;const parts={ss:y.tax.ssT+f.pension,ira:f.ira,conv:f.conv,ann:f.annGain,gain:f.gains};let acc=0;
   INC.forEach((sr,j)=>{const v=parts[sr.k];if(v<=0)return;const rc=el('rect',{x:X(i)-bw*.36,width:bw*.72,y:Y(0),height:0,fill:sr.col,rx:1.5},g);
    const y0=Y(acc+v),h=Y(acc)-Y(acc+v);acc+=v;
    if(RM){rc.setAttribute('y',y0);rc.setAttribute('height',h);}else{const delay=i*14;setTimeout(()=>tween(q=>{rc.setAttribute('y',Y(0)-(Y(0)-y0)*q);rc.setAttribute('height',h*q);},520),delay);}});});
  /* a line at the top of every bracket, labeled on the right */
  const tIdx=RATES.indexOf(S1.p.target),bl=el('g',{},s),labs=[];
  (ys[0].brTops||[]).forEach((_,j)=>{let d='',prevIn=false,lastV=null;const cut=[];
   ys.forEach((y,i)=>{const val=y.brTops[j];if(i>0&&Math.abs(val-ys[i-1].brTops[j])>Math.max(.08*val,15000)&&ys[i-1].brTops[j]<=mx)cut.push({i:i-1,v:Y(ys[i-1].brTops[j])});
    if(val>mx){prevIn=false;return;}const v=Y(val);d+=(prevIn?' L':' M')+`${X(i)-bw/2},${v} L${X(i)+bw/2},${v}`;prevIn=true;lastV=i===n-1?v:null;});
   if(!d)return;el('path',{d,stroke:C.ink,'stroke-width':1,opacity:j===tIdx?0:.32,fill:'none'},bl);
   const txt=Math.round(RATES[j]*100)+'%';
   cut.forEach(c=>{const tx=el('text',{x:X(c.i)+bw/2-5,y:c.v-4,'text-anchor':'end','font-family':'Archivo','font-size':10.5,'font-weight':j===tIdx?600:400,fill:j===tIdx?C.ink:C.ink3,stroke:'#fff','stroke-width':3,'paint-order':'stroke'},bl);tx.textContent=txt;});
   if(lastV!=null)labs.push({v:lastV,txt,on:j===tIdx});});
  labs.sort((a,b)=>b.v-a.v);for(let i=1;i<labs.length;i++)if(labs[i-1].v-labs[i].v<13)labs[i].v=labs[i-1].v-13;
  labs.forEach(o=>{const tx=el('text',{x:W-r+7,y:o.v+4,'font-family':'Archivo','font-size':11,'font-weight':o.on?600:400,fill:o.on?C.ink:C.ink3},bl);tx.textContent=o.txt;});
  let d='';ys.forEach((y,i)=>{const v=Y(y.top+y.ded);d+=(i?' L':'M')+`${X(i)-bw/2},${v} L${X(i)+bw/2},${v}`;});
  el('path',{d,stroke:C.gold,'stroke-width':2.4,fill:'none'},s);
  deathMark(s,i=>X(i)-bw/2,ys.map(y=>y.ageA),Y(mx));
  hover(s,n,X,i=>{const y=ys[i],f=y.flows;return `<b>Age ${y.ageA}${y.filing==='S'&&S1.p.married?' (survivor)':''}</b><div class="r"><span>Income counted</span><span>${fmtK(y.tax.agi)}</span></div><div class="r"><span>IRA out</span><span>${fmtK(f.ira)}</span></div><div class="r"><span>Converted</span><span>${fmtK(f.conv)}</span></div><div class="r"><span>Gains</span><span>${fmtK(f.gains)}</span></div><div class="r"><span>Tax</span><span>${fmtK(y.tax.total)}</span></div><div class="r"><span>Top bracket</span><span>${pct(y.tax.marginal)}</span></div>`;},true);
 }
}
function axes(s,mx,Y,ages,X){const W=RV.W,l=RV.l,r=RV.r,H=RV.H,b=RV.b;const g=el('g',{},s);
 for(let i=0;i<=4;i++){const v=mx*i/4,y=Y(v);el('line',{x1:l,x2:W-r,y1:y,y2:y,stroke:i?'#e9edf4':'#c7cedc','stroke-width':1},g);const t=el('text',{x:l-10,y:y+4,'text-anchor':'end','font-family':'Archivo','font-size':11.5,fill:C.ink3},g);t.textContent=fmtK(v);}
 ages.forEach((a,i)=>{if(a%5===0){const t=el('text',{x:X(i),y:H-b+20,'text-anchor':'middle','font-family':'Archivo','font-size':11.5,fill:C.ink3},g);t.textContent=a;}});
 const t=el('text',{x:W-r,y:H-6,'text-anchor':'end','font-family':'Archivo','font-size':11.5,fill:C.ink4},g);t.textContent='Your age';}
function deathMark(s,X,ages,ytop){const fd=S1.res[S1.strat].firstDeathAge;if(!fd||!S1.p.married)return;const i=ages.indexOf(fd);if(i<0)return;const x=X(i);
 el('line',{x1:x,x2:x,y1:ytop,y2:RV.H-RV.b,stroke:C.ink,'stroke-width':1,'stroke-dasharray':'4 4',opacity:.5},s);
 const t=el('text',{x:x+6,y:ytop+14,'font-family':'Archivo','font-size':12,fill:C.ink},s);t.textContent='Survivor files single';}
function hover(s,n,X,html,bars){const wrap=$('#riverWrap'),tip=$('#riverTip');const ov=el('rect',{x:RV.l,y:RV.t,width:RV.W-RV.l-RV.r,height:RV.H-RV.t-RV.b,fill:'transparent'},s);
 const ln=el('line',{y1:RV.t,y2:RV.H-RV.b,stroke:C.ink,'stroke-width':1,opacity:0},s);
 const mv=e=>{const pt=s.getBoundingClientRect();const x=(e.clientX-pt.left)/pt.width*RV.W;let best=0,bd=1e9;for(let i=0;i<n;i++){const dd=Math.abs(X(i)-x);if(dd<bd){bd=dd;best=i;}}
  ln.setAttribute('x1',X(best));ln.setAttribute('x2',X(best));ln.setAttribute('opacity',.35);tip.innerHTML=html(best);tip.style.opacity=1;
  const px=X(best)/RV.W*pt.width;tip.style.left=Math.min(pt.width-200,Math.max(0,px+14))+'px';tip.style.top='18px';};
 ov.addEventListener('mousemove',mv);ov.addEventListener('mouseleave',()=>{tip.style.opacity=0;ln.setAttribute('opacity',0);});}
seg('riverView',v=>{S1.river=v;RV.prev=null;renderRiver();});

function renderTable(){
 const tb=$('#cmp tbody');tb.innerHTML='';const R=S1.res;
 const minTax=Math.min(...STRATS.map(s=>R[s.k].lifeTax)),maxLeg=Math.max(...STRATS.map(s=>R[s.k].legacy.total));
 STRATS.forEach(s=>{const r=R[s.k];const tr=document.createElement('tr');if(s.k===S1.strat)tr.className='sel';
  tr.innerHTML=`<td>${s.name}</td><td>${r.lifeTax===minTax?'<span class="best"></span>':''}${fmtK(r.lifeTax)}</td><td>${r.legacy.total===maxLeg?'<span class="best"></span>':''}${fmtK(r.legacy.total)}</td><td>${fmtK(r.end.R)}</td><td>${fmtK(r.end.I)}</td><td>${pct(r.peak)}</td>`;
  tr.addEventListener('click',()=>selectStrat(s.k));tb.appendChild(tr);});
}

/* ---------- legacy lens + notes ---------- */
function renderPer(){
 const p=S1.p,h=p.heirRate;const kids=S1.per==='kids';
 const rows=[{n:'Taxable',v:1,col:C.tax,d:'Step-up in basis wipes out the gain'},{n:'Tax-free',v:1,col:C.roth,d:'Comes out tax-free'},{n:'Tax-deferred',v:kids?1-h:1,col:C.ira,d:''},{n:'Annuity',v:kids?p.annBasisPct+(1-p.annBasisPct)*(1-h):1,col:C.ann,d:''}];
 $('#per').innerHTML=rows.map(r=>`<div class="per-row"><span class="lbl">${r.n}</span><span class="trk"><i style="width:0;background:${!kids&&r.n==='Tax-deferred'?C.gold:r.col}" data-w="${r.v*100}"></i></span><span class="val">$${r.v.toFixed(2)}</span></div>`).join('');
 requestAnimationFrame(()=>$$('#per i').forEach(i=>i.style.width=i.dataset.w+'%'));
 $('#perNote').innerHTML=kids?`Taxable and Roth dollars arrive whole. An inherited IRA is taxed at your heirs&rsquo; rate, usually in their peak earning years and within 10 years. Annuity gains get no step-up and are taxed as ordinary income.`:`A charity pays no income tax, so every bucket is worth a full dollar to it. That makes the IRA the bucket to give: it&rsquo;s worth the least to your kids. Before you die, QCDs from 70&frac12; do the same thing.`;
}
seg('perView',v=>{S1.per=v;renderPer();});
function renderHeirs(){
 const box=$('#heirs');const R=S1.res;let mx=0;STRATS.forEach(s=>{const L=R[s.k].legacy;mx=Math.max(mx,L.total+L.heirTax);});
 box.innerHTML=STRATS.map(s=>{const L=R[s.k].legacy;const segs=[[L.taxable,C.tax,'Taxable'],[L.roth,C.roth,'Roth'],[L.ira,C.ira,'IRA after their tax'],[L.annuity,C.ann,'Annuity after their tax'],[L.heirTax,'repeating-linear-gradient(135deg,#e0621e 0 5px,#f4a77a 5px 9px)','Heirs\u2019 tax']];
  return `<div class="hrow${s.k===S1.strat?' sel':''}" data-k="${s.k}"><div class="hn">${s.name}</div><div class="htrk">${segs.map(([v,c,n])=>v>0?`<i title="${n}: ${fmtK(v)}" style="background:${c}" data-w="${v/mx*100}"></i>`:'').join('')}</div><div class="hv"><b>${fmtK(L.total)}</b><span>their tax ${fmtK(L.heirTax)}</span></div></div>`;}).join('');
 requestAnimationFrame(()=>$$('#heirs i').forEach(i=>i.style.width=i.dataset.w+'%'));
 $$('#heirs .hrow').forEach(r=>r.addEventListener('click',()=>selectStrat(r.dataset.k)));
}
function renderNotes(){
 const p=S1.p,r=S1.res[S1.strat],y=r.year0,T=TAX[p.ty];const notes=[];
 if(p.married&&r.firstDeathAge){const tIdx=RATES.indexOf(p.target);notes.push({h:'The survivor years',p:`In this plan the survivor files single from about age ${r.firstDeathAge}. The top of ${pct(p.target)} drops from ${fmt$(T.MFJ.br[tIdx])} to ${fmt$(T.S.br[tIdx])} of taxable income, while the IRA is still there. Converting while both spouses are alive uses the wider brackets.`,warm:true});}
 const thr=T.irmaa[p.married?'MFJ':'S'];
 notes.push({h:'Medicare premiums, worth a look',p:`This year&rsquo;s income under ${STRATS.find(s=>s.k===S1.strat).name.toLowerCase()} is about ${fmtK(y.tax.magi)}. Medicare looks back two years: ${p.ty} premiums use ${T.irmaaBase} income, and surcharges start above ${fmtK(thr)} for ${p.married?'joint filers':'single filers'}. This year&rsquo;s choice would ${y.tax.magi>thr?'land above':'stay under'} that line for the premiums two years out.`});
 notes.push({h:'Where the cash reserve sits',p:'Interest on cash in a taxable account is ordinary income and raises the income Medicare looks at; even muni interest counts there. If the IRA is the first bucket you draw from, keeping the reserve inside the IRA keeps that interest off this year&rsquo;s return.'});
 notes.push({h:'Annuities and trusts',p:'Heirs get no step-up on annuity gains and pay ordinary income tax on them. Name a trust as beneficiary and it generally has to take the money out within five years, which is why this bucket usually ranks last for legacy.'});
 notes.push({h:p.st.name,p:p.st.note});
 notes.push({h:'Estate tax',p:p.stKey==='IL'?`Tax paid on conversions also leaves the estate. That matters most above the Illinois estate tax exemption (${fmtMil(T.estate.IL)} per person, not portable between spouses) or the federal one (${fmtMil(T.estate.fed)} per person in ${p.ty}). Not modeled here.`:`Tax paid on conversions also leaves the estate, which matters above the federal exemption (${fmtMil(T.estate.fed)} per person in ${p.ty}) or a state estate tax. Not modeled here.`});
 $('#notes').innerHTML=notes.map(n=>`<div class="note${n.warm?' warm':''}"><h4>${n.h}</h4><p>${n.p}</p></div>`).join('');
}

function renderAll1(mode='morph'){compute1();renderRiver();renderTable();renderPer();renderHeirs();renderNotes();renderFoot1();$('#f1Figs').textContent=figsLine(S1.p.ty);
 const pvFlow=typeof PV!=='undefined'&&PV.on&&PV.slides[PV.i]&&PV.slides[PV.i].id==='flow';
 renderFlow(pvFlow?'morph':mode);if(pvFlow)PV.bk=FD.steps.length-1;if(typeof PV!=='undefined'&&PV.on)pvRefresh();else howSync();}


/* inputs */
const upd1=debounce(()=>{RV.prev=null;renderAll1('morph');},380);
$$('#d1 .panel input, #d1 .panel select, #purchase, #purchaseSrc').forEach(i=>i.addEventListener('input',upd1));
['f1Filing','f1Year','otRet'].forEach(id=>seg(id,()=>{if(id==='f1Filing')toggleSpouse();upd1();}));
seg('target',()=>upd1());
$('#appetite').addEventListener('input',()=>{$('#appetiteO').textContent=$('#appetite').value+'%';upd1();});
$('#basisPct').addEventListener('input',()=>$('#basisPctO').textContent=$('#basisPct').value+'%');
$('#annBasis').addEventListener('input',()=>$('#annBasisO').textContent=$('#annBasis').value+'%');
$('#state').addEventListener('change',()=>{$('#otRow').style.display=$('#state').value==='OT'?'grid':'none';});
function toggleSpouse(){const m=segV('f1Filing')==='MFJ';$$('#d1 .spouse').forEach(e=>e.style.visibility=m?'visible':'hidden');}

function renderFoot1(){const ty=S1.p.ty;$('#foot1').innerHTML=`<p>The math uses simplified assumptions. Federal brackets, the standard deduction, the extra deduction at 65, the ${LAW.seniorYears[0]}&ndash;${LAW.seniorYears[1]} senior deduction, capital gains rates, the ${pctS(LAW.niit.rate)} net investment income tax and Social Security taxation use the published figures for ${TY_LIST.join(' and ')}. Later years assume brackets rise with inflation, the senior deduction ends after ${LAW.seniorYears[1]}, and the investment-tax and Social Security thresholds stay fixed.</p><p>Growth is a steady rate with no dividend drag. Required withdrawals use the IRS Uniform Lifetime Table on one combined IRA, starting at 73, or 75 for anyone born in 1960 or later. Conversion tax is paid from the taxable account. Taxable assets get a full step-up at the second death; the survivor keeps the larger Social Security benefit. Medicare surcharges, estate taxes and state exemptions aren&rsquo;t modeled. State rules are simplified to one flat rate.</p>${figsFoot(ty)}<p class="legal">${LEGAL}</p>`;}

/* ===================== DOOR 2 ===================== */
const PRIOS=[{k:'legacy',n:'Legacy for my kids'},{k:'early',n:'Retire early'},{k:'charity',n:'Giving to charity'},{k:'lowtax',n:'Lowest lifetime tax'},{k:'hedge',n:'Hedge against higher tax rates'}];
const S2={rank:['lowtax'],z:null,q:null,first:true};
const prioBox=$('#prio');
PRIOS.forEach(p=>{const b=document.createElement('button');b.type='button';b.className='chip';b.dataset.k=p.k;b.innerHTML=`<span class="rk"></span>${p.n}`;prioBox.appendChild(b);});
prioBox.addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;const k=b.dataset.k;const i=S2.rank.indexOf(k);if(i>=0)S2.rank.splice(i,1);else{if(S2.rank.length>=3)S2.rank.pop();S2.rank.push(k);}render2(false);});
function readQ(){const married=segV('f2Filing')==='MFJ',age=int('q_age'),a2=parseInt($('#q_age2').value,10),pay=mv('q_wages');
 const q={ty:+segV('f2Year'),filing:married?'MFJ':'S',age,age2:married?(isFinite(a2)?a2:age):null,retireAge:int('q_ret'),planAge:int('q_plan'),wages:pay,wages2:married?Math.min(pay,mv('q_wages2')):0,st:STATES[$('#q_state').value],stKey:$('#q_state').value,
 preBal:mv('q_pre'),rothBal:mv('q_rothB'),taxBal:mv('q_tax'),defMode:segV('q_defMode')||'max',defSet:mv('q_def'),rothShare:+$('#q_rothShare').value/100,employer:mv('q_emp'),otherSave:mv('q_other'),
 hsa:$('#q_hsa').checked,hsaCov:married?segV('q_hsaCov'):'self',backdoor:$('#q_backdoor').checked,mega:$('#q_mega').checked,keepTaxable:S2.rank.indexOf('early')===0,
 ss:mv('q_ss'),ssStart:int('q_ssStart'),target:+segV('q_target'),qcd:mv('q_qcd'),givers:married?+segV('q_givers'):1,growth:pv('q_growth'),infl:pv('q_infl'),heirRate:pv('q_heir'),offAge:(v=>isFinite(v)?v:null)(parseInt($('#q_off').value,10))};
 q.deferral=saveYear(q,0,'today').D;return q;}
/* show the spouse's fields only when married, the amount box only for a set amount, HSA coverage only when ticked */
function toggle2(){const m=segV('f2Filing')==='MFJ';$$('#d2 .sp2').forEach(e=>{if(e.classList.contains('hint'))e.hidden=!m;else e.style.visibility=m?'visible':'hidden';});
 $('#q_wagesL').textContent=m?'Household pay':'Pay';$('#q_def').hidden=segV('q_defMode')!=='set';$('#q_hsaCov').hidden=!($('#q_hsa').checked&&m);}
const andJoin=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+(a.length>2?',':'')+' and '+a[a.length-1];
const rankOf=k=>{const i=S2.rank.indexOf(k);return i<0?0:i+1;};

/* door 2 gauge + savings split */
function renderGauge(z,q,animate){
 const box=$('#gauge');const mx=Math.max(z.sweet*1.25,z.pre,z.roth,z.taxable)*1.04||1;
 const rows=[{k:'pre',n:'Pre-tax',s:'401(k), IRA',v:z.pre,col:C.ira,sweet:true},{k:'roth',n:'Roth',s:'Tax-free',v:z.roth,col:C.roth},{k:'taxable',n:'Taxable',s:'Brokerage',v:z.taxable,col:C.tax}];
 if(!box.dataset.built){box.innerHTML=rows.map(r=>`<div class="grow" data-k="${r.k}"><div class="gl">${r.n}<span>${r.s}</span></div><div class="gtrk"><div class="fill" style="background:${r.col}"></div>${r.sweet?'<div class="over"></div><div class="mark"><b></b></div>':''}</div><div class="gv"></div></div>`).join('');box.dataset.built=1;}
 const P=v=>Math.max(0,Math.min(100,v/mx*100))+'%';
 rows.forEach(r=>{const row=box.querySelector(`[data-k="${r.k}"]`),fill=row.querySelector('.fill');row.querySelector('.gv').textContent=fmtK(r.v);
  const set=()=>{if(r.sweet){fill.style.width=P(Math.min(r.v,z.sweet));const ov=row.querySelector('.over');ov.style.left=P(z.sweet);ov.style.width=P(Math.max(0,r.v-z.sweet));
    const mk=row.querySelector('.mark');mk.style.left=P(z.sweet);mk.querySelector('b').textContent='Sweet spot '+fmtK(z.sweet);}else fill.style.width=P(r.v);};
  if(animate){fill.style.transition='none';fill.style.width='0';const ov=row.querySelector('.over');if(ov){ov.style.transition='none';ov.style.width='0';}void fill.offsetWidth;fill.style.transition='';if(ov)ov.style.transition='';requestAnimationFrame(()=>requestAnimationFrame(set));}else set();});
 const nextRate=RATES[RATES.indexOf(q.target)+1]||.37;
 $('#gaugeSub').textContent=`Projected at ${q.retireAge}, in today’s dollars`;
 $('#gaugeFoot').innerHTML=z.pre<=z.sweet?`The dark line is the most pre-tax money you could take out or convert at ${pct(q.target)} or less from ${q.retireAge} to ${q.planAge}. You’re on pace for ${Math.round(z.pre/z.sweet*100)}% of it.`:`Past the dark line, pre-tax dollars come out at ${pct(nextRate)} or more. The striped part is the overshoot.`;
}
function renderPace(z,q){const box=$('#pace');if(!box)return;const y0=saveYear(q,0,'today'),lim=y0.preRoom,now=y0.pre;const need=Math.max(0,z.pacePerYear);
 const mx=Math.max(now,need,lim)*1.08||1;const P=v=>Math.min(100,v/mx*100)+'%';
 box.innerHTML=`<h4>Your pre-tax deferrals each year</h4><div class="prow"><span>Today</span><span class="ptrk"><i style="background:${C.ira}" data-w="${P(now)}"></i><span class="lim" style="left:${P(lim)}"></span></span><span class="pv2">${fmtK(now)}</span></div>
 <div class="prow"><span>Pace for the sweet spot</span><span class="ptrk"><i style="background:${C.gold}" data-w="${P(need)}"></i><span class="lim" style="left:${P(lim)}"></span></span><span class="pv2">${z.pacePerYear<=0?'Reached':fmtK(need)}</span></div>
 <div style="font-size:calc(11.5px*var(--fs));color:var(--ink-3);margin-top:4px">On top of your employer&rsquo;s ${fmtK(q.employer)}. Dashed line: this year&rsquo;s ${fmtK(lim)} of pre-tax deferral room.</div>`;
 requestAnimationFrame(()=>requestAnimationFrame(()=>box.querySelectorAll('.ptrk i').forEach(i=>i.style.width=i.dataset.w)));}
function renderNext(rt,q){
 const y0=saveYear(q,0,'today');const now0={pre:y0.pre+q.employer,roth:y0.roth,hsa:0,taxable:q.otherSave};const sug={pre:rt.pre,roth:rt.roth,hsa:rt.hsa,taxable:rt.taxable};
 $('#nextCap').textContent='Same dollars saved each year, split by the tax treatment.';
 const keys=[{k:'pre',n:'Pre-tax',col:C.ira},{k:'roth',n:'Roth',col:C.roth},{k:'hsa',n:'HSA',col:C.hsa},{k:'taxable',n:'Taxable',col:C.tax}].filter(x=>x.k!=='hsa'||sug.hsa>0);
 const bar=(lbl,o)=>{const tot=keys.reduce((t,x)=>t+o[x.k],0)||1;return `<div class="nb"><div class="nl"><b>${lbl}</b><span>${fmtK(tot)} a year</span></div><div class="nbar">${keys.map(x=>`<i style="background:${x.col}" data-w="${o[x.k]/tot*100}">${o[x.k]/tot>.13?fmtK(o[x.k]):''}</i>`).join('')}</div></div>`;};
 $('#nextBars').innerHTML=bar('Today',now0)+bar('Based on your priorities',sug)+`<div class="nkey">${keys.map(x=>`<span><i style="background:${x.col}"></i>${x.n}</span>`).join('')}</div>`;
 requestAnimationFrame(()=>requestAnimationFrame(()=>$$('#nextBars .nbar i').forEach(i=>i.style.width=i.dataset.w+'%')));
}

function route(z,q){
 const tIn=z.rateIn;let out=z.outNext;const heir=q.heirRate;const lr=rankOf('legacy'),hr=rankOf('hedge'),er=rankOf('early'),cr=rankOf('charity');
 if(lr===1)out=Math.max(out,heir);else if(lr===2)out=Math.max(out,(out+heir)/2);else if(lr===3)out=Math.max(out,out*.75+heir*.25);
 out+=hr===1?.05:hr===2?.03:hr===3?.02:0;
 let preShare=tIn>out+.02?1:(tIn<out-.02?0:.5);
 if(preShare===1&&hr===1)preShare=.7;else if(preShare===1&&hr===2)preShare=.85;
 /* this year's savings at that split; other savings fill the open accounts first (see saveYear) */
 const y0=saveYear(q,0,'today'),y=saveYear(q,0,'sweet',preShare>=1?Infinity:y0.preCap*preShare);
 return {pre:y.pre+y.iraPre+q.employer,roth:y.roth+y.iraRoth+y.iraBack+y.mega,hsa:y.hsa,taxable:y.oth,preShare,outEff:out,y};
}
function render2(animate){
 const q=readQ();S2.q=q;const z=sweetSpot(q);S2.z=z;renderFoot2(q);$('#f2Figs').textContent=figsLine(q.ty);
  const doAnim=animate&&S2.first||animate==='force';if(animate)S2.first=false;
 renderGauge(z,q,!!doAnim);renderPace(z,q);renderPath(!!doAnim);
 const ratio=(1-z.outNext)/(1-z.rateIn);
 const ret=q.retireAge;
 $('#verdict').innerHTML=z.rateIn>z.outNext?`Each pre-tax dollar skips ${pctS(z.rateIn)} today and would come out at about ${pctS(z.outNext)}. Per dollar of take-home pay, the pre-tax route ends with roughly ${Math.round((ratio-1)*100)}% more to spend.`:`Each pre-tax dollar skips ${pctS(z.rateIn)} today but would come out at about ${pctS(z.outNext)}. At these rates, Roth dollars come out ahead.`;
 /* kpis */
 showNum($('#k2Sweet'),z.sweet,fmtK);$('#k2SweetS').textContent=`All drawn at ${pct(q.target)} or less, ages ${ret} to ${q.planAge}`;
 showNum($('#k2Pre'),z.pre,fmtK);$('#k2PreS').textContent=`${Math.round(z.pre/z.sweet*100)}% of the sweet spot, at age ${ret}`;
 const y0=saveYear(q,0,'today'),lim=y0.preRoom;
 if(z.pacePerYear<=0){$('#k2Pace').textContent='Already there';$('#k2PaceS').textContent='Extra pre-tax would land above your line';}
 else{showNum($('#k2Pace'),z.pacePerYear,fmtK);$('#k2PaceS').textContent=z.pacePerYear>lim?`A year, over this year’s ${fmtK(lim)} limit`:`A year, within this year’s ${fmtK(lim)} limit`;}
 showNum($('#k2Rmd'),z.rmd,fmtK);$('#k2RmdS').textContent=`At ${z.rmdAge} if untouched, lands in the ${pct(z.rmdBr)} bracket`;
 {const Y=TAX[q.ty];$('#q_defHint').textContent=q.defMode==='set'?(q.defSet>y0.dMax+1?`More than this year’s ${fmt$(y0.dMax)} limit, so ${fmt$(y0.dMax)} is used.`:`This year’s limit: ${fmt$(y0.dMax)}.`)
  :`This year: ${fmt$(y0.D)}. The ${q.ty} limit is ${fmt$(Y.k401)} a person, plus ${fmt$(Y.catchup)} from 50 (${fmt$(Y.superCatch)} at 60 to 63).`;}
 /* rate in / out */
 const pre1=z.pre1k,roth1=z.roth1k,mx1=Math.max(pre1,roth1);
 $('#rio').innerHTML=`
  <div class="rio-row"><div class="top"><span>Tax skipped today, per pre-tax dollar</span><b class="num">${pctS(z.rateIn)}</b></div><div class="trk"><i style="width:0;background:${C.ira}" data-w="${z.rateIn/.5*100}"></i></div></div>
  <div class="rio-row"><div class="top"><span>Tax on the way out, next dollar</span><b class="num">${pctS(z.outNext)}</b></div><div class="trk"><i style="width:0;background:${C.gold}" data-w="${z.outNext/.5*100}"></i></div></div>
  <div class="rio-row"><div class="top"><span>Average if you fill to the sweet spot</span><b class="num">${pctS(z.avgOut)}</b></div><div class="trk"><i style="width:0;background:${C.taxL}" data-w="${z.avgOut/.5*100}"></i></div></div>
  <div class="rio-cap">$1,000 of deferral today, spendable at ${ret} in today&rsquo;s dollars</div>
  <div class="rio-row"><div class="top"><span>Pre-tax, tax savings invested</span><b class="num">${fmt$(pre1)}</b></div><div class="trk"><i style="width:0;background:${C.ira}" data-w="${pre1/mx1*100}"></i></div></div>
  <div class="rio-row"><div class="top"><span>Roth</span><b class="num">${fmt$(roth1)}</b></div><div class="trk"><i style="width:0;background:${C.roth}" data-w="${roth1/mx1*100}"></i></div></div>`;
 requestAnimationFrame(()=>$$('#rio i').forEach(i=>i.style.width=Math.min(100,i.dataset.w)+'%'));
 $('#lifeEvent').innerHTML=`<b>One year without a paycheck</b> (a job change, a sabbatical, retiring early) opens room to convert ${fmt$(z.life.amt12)} at about ${pctS(z.life.tax12/z.life.amt12)} overall, or ${fmt$(z.life.amt22)} at about ${pctS(z.life.tax22/z.life.amt22)}. Putting money into Roth today costs ${pctS(z.rateIn)} at the margin.`;
 /* priorities */
 $$('.chip').forEach(c=>{const r=rankOf(c.dataset.k);c.classList.toggle('on',r>0);c.querySelector('.rk').textContent=r||'';c.setAttribute('aria-pressed',r>0?'true':'false');});
 const rt=route(z,q);renderNext(rt,q);S2.rt=rt;
 const R=[];const lr=rankOf('legacy'),er=rankOf('early'),cr=rankOf('charity'),hr=rankOf('hedge');
 const wt=lr?' (weighted toward your heirs&rsquo; rate)':'';
 R.push(rt.preShare>=.7?`You&rsquo;d skip ${pctS(z.rateIn)} going in and pay about ${pctS(rt.outEff)} coming out${wt}, so deferrals lean pre-tax.`:rt.preShare>0?`You&rsquo;d skip ${pctS(z.rateIn)} going in and pay about ${pctS(rt.outEff)} coming out${wt}. That&rsquo;s close enough to split deferrals between pre-tax and Roth.`:`The rate coming out, about ${pctS(rt.outEff)}${wt}, is at or above the ${pctS(z.rateIn)} you&rsquo;d skip today, so deferrals lean Roth.`);
 R.push(z.pre<z.sweet?`You&rsquo;re on pace for ${fmtK(z.pre)} pre-tax against a ${fmtK(z.sweet)} sweet spot, so more pre-tax still comes out at ${pct(q.target)} or less.`:`You&rsquo;re on pace for ${fmtK(z.pre)} pre-tax, past the ${fmtK(z.sweet)} sweet spot. Dollars above it come out above your ${pct(q.target)} line, starting with required withdrawals at ${z.rmdAge}.`);
 if(q.rothShare>=.5&&!lr&&z.rateIn>z.outNext+.05)R.push(`Legacy isn&rsquo;t in your top three, yet ${Math.round(q.rothShare*100)}% of your deferrals go Roth. Pre-tax and Roth grow at the same rate; the only difference is the tax rate on the way in versus out.`);
 if(lr)R.push(`Legacy is #${lr}: money you never spend gets taxed at your heirs&rsquo; ${pctS(q.heirRate)}, which narrows the gap in Roth&rsquo;s favor.`);
 if(er||ret<60)R.push(`Retiring at ${ret} leaves ${Math.max(0,q.ssStart-ret)} years before Social Security to draw or convert pre-tax money at low rates. Taxable savings bridge the years before 59&frac12; (or use the 401(k) rule of 55).`);
 if(cr){if(q.qcd>0){const z0=sweetSpot({...q,qcd:0});R.push(`Giving ${fmtK(q.qcd)} a year through QCDs from 70&frac12; sends IRA money to charity with no tax at all, which lifts the sweet spot by ${fmtK(z.sweet-z0.sweet)}.`);}else R.push('Add yearly giving on the left to see how QCDs from 70&frac12; widen the sweet spot: those dollars leave the IRA with no tax at all.');}
 if(hr)R.push('Hedging against higher future rates keeps part of the deferrals in Roth even when today&rsquo;s math leans pre-tax.');
 {const ry=rt.y,bits=[];if(ry.hsa)bits.push(`${fmtK(ry.hsa)} to the HSA`);if(ry.iraPre)bits.push(`${fmtK(ry.iraPre)} to deductible IRAs`);if(ry.iraRoth)bits.push(`${fmtK(ry.iraRoth)} to Roth IRAs`);if(ry.iraBack)bits.push(`${fmtK(ry.iraBack)} through backdoor Roth IRAs`);if(ry.mega)bits.push(`${fmtK(ry.mega)} after-tax into the 401(k), converted to Roth`);
  if(bits.length)R.push(`Other savings go to better accounts before taxable. This year that&rsquo;s ${andJoin(bits)}.`);}
 if(y0.forced>0)R.push(`Catch-ups have to go Roth for anyone whose pay last year was over ${fmtK(TAX[q.ty].rothCatch)}: ${fmtK(y0.forced)} of this year&rsquo;s deferrals.`);
 $('#reasons').innerHTML=R.map(x=>`<li>${x}</li>`).join('');
 if(typeof PV!=='undefined'&&PV.on)pvRefresh();else howSync();
}

/* door 2: saving path, year by year */
const PTH={W:1000,H:470,l:66,r:22,t:34,mid:252,b2:300,b:40,prev:null,anim:0,mode:'sweet'};
function savePath(q,z,mode){
 const r=(1+q.growth)/(1+q.infl)-1,rT=(1+q.growth-.006)/(1+q.infl)-1;const n=Math.max(0,q.retireAge-q.age),g=x=>Math.pow(1+r,x);
 const off=a=>q.offAge!=null&&a===q.offAge;let P=q.preBal,R=q.rothBal,T=q.taxBal,sw=null;const yrs=[];
 for(let t=0;t<n;t++){const age=q.age+t;let y=null,em=0,pre=0,roth=0,hsa=0,oth=0;
  if(!off(age)){em=q.employer;
   if(mode==='today')y=saveYear(q,t,'today');
   else{let fut=0;for(let s=t;s<n;s++)if(!off(q.age+s))fut+=q.employer*g(n-1-s);
    let want=Math.max(0,(z.sweet-(P*g(n-t)+fut))/g(n-1-t));if(want<1)want=0;
    y=saveYear(q,t,'sweet',want);if(sw==null&&y.pre<y.preCap-1)sw=age;}
   pre=y.pre+y.iraPre;roth=y.roth+y.iraRoth+y.iraBack+y.mega;hsa=y.hsa;oth=y.oth;}
  /* HSA money counts with Roth: it comes out untaxed for medical costs */
  const saved=(pre+hsa)*z.rateIn;P=P*(1+r)+pre+em;R=R*(1+r)+roth+hsa;T=T*(1+rT)+oth+saved;
  yrs.push({age,off:off(age),em,pre,roth,hsa,oth,saved,P,R,T,y});}
 return {yrs,P,R,T,sw,n,start:{P:q.preBal,R:q.rothBal,T:q.taxBal}};}
const R2who=x=>x.who==='you'?'you':'spouse';
function pathHead(){const q=S2.q,ps=S2.paths;if(!ps)return '';const p=ps[PTH.mode];
 if(PTH.mode==='today')return q.rothShare>=1?'Today: every deferral goes Roth':q.rothShare<=0?`Today: pre-tax every year until ${q.retireAge}`:`Today: ${Math.round((1-q.rothShare)*100)}% pre-tax, ${Math.round(q.rothShare*100)}% Roth`;
 if(p.sw==null)return `Pre-tax every year until ${q.retireAge}`;if(p.sw===q.age)return 'Pre-tax is on track; the next dollar goes Roth';return `Pre-tax through ${p.sw-1}, then the same dollars go Roth`;}
function renderPath(animate){
 const q=S2.q,z=S2.z;if(!q||!z)return;const ps={sweet:savePath(q,z,'sweet'),today:savePath(q,z,'today')};S2.paths=ps;const p=ps[PTH.mode],o=ps[PTH.mode==='sweet'?'today':'sweet'];
 const s=$('#pathSvg');s.innerHTML='';const {W,H,l,r,t,mid,b2,b}=PTH;const n=p.n;
 $('#pathTitle').textContent=pathHead();
 const any=f=>[ps.sweet,ps.today].some(pp=>pp.yrs.some(y=>y.y&&f(y.y)));
 $('#pathLegend').innerHTML=[['Employer match',C.iraL],[any(d=>d.iraPre>0)?'Pre-tax: 401(k) and IRA':'Pre-tax deferrals',C.ira],[any(d=>d.iraRoth+d.iraBack+d.mega>0)?'Roth: 401(k), IRA, after-tax':'Roth deferrals',C.roth],...(any(d=>d.hsa>0)?[['HSA',C.hsa]]:[]),['Taxable savings',C.tax]].map(x=>`<span><i style="background:${x[1]}"></i>${x[0]}</span>`).join('')+`<span><i style="background:repeating-linear-gradient(45deg,${C.tax} 0 3px,#dce8fa 3px 6px)"></i>Tax saved by pre-tax, invested</span><span><i style="background:${C.gold};height:3px;border-radius:0"></i>Sweet spot for pre-tax</span>`;
 if(!n){s.innerHTML='';const tx=el('text',{x:W/2,y:H/2,'text-anchor':'middle','font-family':'Archivo','font-size':18,fill:C.ink3},s);tx.textContent='Already at retirement age: nothing left to save toward.';$('#pathSum').innerHTML='';return;}
 const defs=el('defs',{},s);const pat=el('pattern',{id:'pthHatch',width:6,height:6,patternUnits:'userSpaceOnUse',patternTransform:'rotate(45)'},defs);el('rect',{width:6,height:6,fill:'#dce8fa'},pat);el('rect',{width:3,height:6,fill:C.tax},pat);
 const bw=(W-l-r)/n,XL=i=>l+bw*i,XC=i=>l+bw*(i+.5);
 /* scales shared by both paths so the toggle compares like for like */
 let topMx=0,barMx=0;[ps.sweet,ps.today].forEach(pp=>{topMx=Math.max(topMx,pp.start.P+pp.start.R+pp.start.T);pp.yrs.forEach(y=>{topMx=Math.max(topMx,y.P+y.R+y.T);barMx=Math.max(barMx,y.em+y.pre+y.roth+y.hsa+y.oth+y.saved);});});
 const sweetIn=z.sweet<=topMx*1.6;if(sweetIn)topMx=Math.max(topMx,z.sweet);topMx=niceMax(topMx*1.04);barMx=niceMax(barMx*1.06||1);
 const Yt=v=>mid-(mid-t)*v/topMx,Yb=v=>(H-b)-((H-b)-b2)*v/barMx;
 /* year off column */
 p.yrs.forEach((y,i)=>{if(!y.off)return;el('rect',{x:XL(i),y:t,width:bw,height:H-b-t,fill:'#eef1f7'},s);const tx=el('text',{x:XC(i),y:t-10,'text-anchor':'middle','font-family':'Archivo','font-size':12,fill:C.ink3},s);tx.textContent='Year off';});
 /* gridlines + axes */
 const ax=el('g',{},s);
 [[topMx,Yt,t,mid],[barMx,Yb,b2,H-b]].forEach(([mx,Y])=>{for(let k=0;k<=2;k++){const v=mx*k/2,yy=Y(v);el('line',{x1:l,x2:W-r,y1:yy,y2:yy,stroke:k?'#e9edf4':'#c7cedc','stroke-width':1},ax);const tx=el('text',{x:l-10,y:yy+4,'text-anchor':'end','font-family':'Archivo','font-size':11,fill:C.ink3},ax);tx.textContent=fmtK(v);}});
 const lbl=(x,y,txt,anchor='start')=>{const tx=el('text',{x,y,'text-anchor':anchor,'font-family':'Archivo','font-size':12.5,'font-weight':600,fill:C.ink},ax);tx.textContent=txt;return tx;};
 lbl(l+2,t-12,'What it grows to');lbl(l+2,b2-12,'What you save each year');
 const step=n>24?5:n>12?2:1;p.yrs.forEach((y,i)=>{if((y.age-q.age)%step&&i!==n-1)return;const tx=el('text',{x:XC(i),y:H-b+18,'text-anchor':'middle','font-family':'Archivo','font-size':11,fill:C.ink3},ax);tx.textContent=y.age;});
 const ta=el('text',{x:W-r,y:H-6,'text-anchor':'end','font-family':'Archivo','font-size':11.5,fill:C.ink4},ax);ta.textContent='Your age';
 /* balances: stacked areas, pre-tax at the bottom */
 const LAY=[['P',C.ira],['R',C.roth],['T',C.tax]];const areas=LAY.map(x=>el('path',{fill:x[1],opacity:.88},s));
 /* sweet spot line */
 if(sweetIn){const yy=Yt(z.sweet);el('line',{x1:l,x2:W-r,y1:yy,y2:yy,stroke:C.gold,'stroke-width':2.2,'stroke-dasharray':'7 5'},s);
  el('text',{x:l+8,y:yy-7,'font-family':'Archivo','font-size':13.5,'font-weight':600,fill:C.ink,stroke:'#fff','stroke-width':3.5,'paint-order':'stroke'},s).textContent=`Sweet spot for pre-tax, ${fmtK(z.sweet)}`;}
 else{el('text',{x:W-r,y:t-12,'text-anchor':'end','font-family':'Archivo','font-size':13.5,'font-weight':600,fill:C.ink},s).textContent=`Sweet spot for pre-tax: ${fmtK(z.sweet)}, above this scale`;}
 /* savings bars */
 const SEGS2=[['em',C.iraL],['pre',C.ira],['roth',C.roth],['hsa',C.hsa],['oth',C.tax],['saved','url(#pthHatch)']];
 const bars=p.yrs.map(()=>SEGS2.map(x=>el('rect',{x:0,width:Math.max(1,bw*.7),fill:x[1],y:Yb(0),height:0},s)));
 /* switch marker */
 if(PTH.mode==='sweet'&&p.sw!=null&&p.sw>q.age){const i=p.sw-q.age,x=XL(i);el('line',{x1:x,x2:x,y1:t-2,y2:H-b,stroke:C.ink,'stroke-width':1.2,'stroke-dasharray':'4 4',opacity:.55},s);
  const tx=el('text',{x:x+6,y:t+14,'font-family':'Archivo','font-size':12.5,'font-weight':600,fill:C.ink,stroke:'#fff','stroke-width':3.5,'paint-order':'stroke'},s);tx.textContent=`${p.sw}: pre-tax is on track, switch to Roth`;}
 const retT=el('text',{x:W-r,y:b2-12,'text-anchor':'end','font-family':'Archivo','font-size':12,fill:C.ink3},s);retT.textContent=`Saving stops at ${q.retireAge}`;
 /* where the limits change with age: catch-ups from 50, the larger catch-up at 60 to 63, back at 64; the HSA catch-up at 55 */
 {const ev=[];people(q).forEach(pp=>{const tag=pp.who==='you'?'':'Spouse ',add=(a,txt)=>{const i=a-pp.age;if(i>0&&i<n)ev.push({i,txt:tag+txt});};
   if(pp.pay>0){add(50,'50: catch-up');add(60,'60–63: larger catch-up');add(64,'64: catch-up steps back');}
   if(q.hsa&&(pp.who==='you'||(q.filing==='MFJ'&&q.hsaCov!=='self')))add(55,'55: HSA catch-up');});
  ev.sort((a,b)=>a.i-b.i);let end=-1e9;
  ev.forEach(e=>{const x=XL(e.i);el('line',{x1:x,x2:x,y1:mid+24,y2:H-b,stroke:C.ink3,'stroke-width':1,'stroke-dasharray':'2 4',opacity:.55},s);
   const w=e.txt.length*6.2;let tx=x+4,anchor='start';if(tx+w>W-r){tx=x-4;anchor='end';}const lo=anchor==='start'?tx:tx-w;
   if(lo>end+8){const t2=el('text',{x:tx,y:mid+19,'text-anchor':anchor,'font-family':'Archivo','font-size':11,fill:C.ink3},s);t2.textContent=e.txt;end=lo+w;}});}
 const draw=d=>{const pts=[d.start,...d.yrs];const xs=[l,...d.yrs.map((_,i)=>l+bw*(i+1))];let base=pts.map(()=>0);
  LAY.forEach(([k],li)=>{const top=pts.map((pt,i)=>base[i]+pt[k]);let dd=`M${xs[0]},${Yt(top[0])}`;for(let i=1;i<xs.length;i++)dd+=` L${xs[i]},${Yt(top[i])}`;for(let i=xs.length-1;i>=0;i--)dd+=` L${xs[i]},${Yt(base[i])}`;areas[li].setAttribute('d',dd+'Z');base=top;});
  d.yrs.forEach((y,i)=>{let acc=0;SEGS2.forEach(([k],j)=>{const rc=bars[i][j],v=y[k];rc.setAttribute('x',XC(i)-bw*.35);rc.setAttribute('y',Yb(acc+v));rc.setAttribute('height',Math.max(0,Yb(acc)-Yb(acc+v)));acc+=v;});});};
 const KS=['em','pre','roth','hsa','oth','saved','P','R','T'];const zero={start:{P:0,R:0,T:0},yrs:p.yrs.map(y=>({...y,em:0,pre:0,roth:0,hsa:0,oth:0,saved:0,P:0,R:0,T:0}))};
 const from=PTH.prev&&PTH.prev.yrs.length===n?PTH.prev:(animate?zero:p);
 cancelAnimationFrame(PTH.anim);const t0=performance.now(),ms=RM||from===p?0:850;
 const lerp=(A,B,k)=>({start:{P:A.start.P+(B.start.P-A.start.P)*k,R:A.start.R+(B.start.R-A.start.R)*k,T:A.start.T+(B.start.T-A.start.T)*k},yrs:B.yrs.map((y,i)=>{const a=A.yrs[i],o2={...y};KS.forEach(kk=>o2[kk]=a[kk]+(y[kk]-a[kk])*k);return o2;})});
 const tick=now=>{const k=ms?easeIO(Math.max(0,Math.min(1,(now-t0)/ms))):1;draw(lerp(from,p,k));if(k<1)PTH.anim=requestAnimationFrame(tick);};
 if(ms)PTH.anim=requestAnimationFrame(tick);else draw(p);PTH.prev=p;
 /* hover */
 const wrap=$('#pathWrap'),tip=$('#pathTip');const ov=el('rect',{x:l,y:t,width:W-l-r,height:H-b-t,fill:'transparent'},s);const hl=el('rect',{y:t,height:H-b-t,width:bw,fill:C.ink,opacity:0,'pointer-events':'none'},s);
 const mv=e=>{const pt=s.getBoundingClientRect();const x=(e.clientX-pt.left)/pt.width*W;const i=Math.max(0,Math.min(n-1,Math.floor((x-l)/bw)));const y=p.yrs[i];
  hl.setAttribute('x',XL(i));hl.setAttribute('opacity',.05);
  const row=(k,v,c)=>v>0?`<div class="r"><span><i style="display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:6px;background:${c}"></i>${k}</span><span>${fmtK(v)}</span></div>`:'';
  tip.innerHTML=`<b>Age ${y.age}${y.off?', year off':''}</b>`+(y.off?`<div style="opacity:.8;margin:2px 0 4px;max-width:230px">No paycheck: room to convert about ${fmtK(z.life.amt22)} to Roth at about ${pctS(z.life.tax22/z.life.amt22)} overall.</div>`:(d=>row('Pre-tax deferrals',d.pre,C.ira)+row('Traditional IRA, deductible',d.iraPre,C.ira)+row('Employer match',y.em,C.iraL)+row('Roth deferrals',d.roth,C.roth)+row('Roth IRA',d.iraRoth,C.roth)+row('Backdoor Roth IRA',d.iraBack,C.roth)+row('After-tax 401(k), to Roth',d.mega,C.roth)+row('HSA',d.hsa,C.hsa)+row('Taxable savings',d.oth,C.tax)+row('Tax saved, invested',y.saved,C.taxL)
    +`<div style="opacity:.75;margin-top:3px;max-width:250px">401(k) limit: ${d.R.ps.filter(x=>x.plan).map(x=>`${R2who(x)} ${fmtK(x.base+x.cu)}${x.cu?(x.age>=60&&x.age<=63?' (60–63 catch-up)':' (with catch-up)'):''}`).join(', ')||'no plan'}</div>`)(y.y))+
   `<div class="r" style="border-top:1px solid rgba(255,255,255,.2);margin-top:4px;padding-top:4px"><span>Pre-tax by year end</span><span>${fmtK(y.P)}</span></div><div class="r"><span>Roth</span><span>${fmtK(y.R)}</span></div><div class="r"><span>Taxable</span><span>${fmtK(y.T)}</span></div>`;
  const wr=wrap.getBoundingClientRect();tip.style.opacity=1;const tx=e.clientX-wr.left;tip.style.left=(tx>wr.width*.6?tx-tip.offsetWidth-14:tx+14)+'px';tip.style.top=Math.max(0,e.clientY-wr.top-40)+'px';};
 ov.addEventListener('mousemove',mv);ov.addEventListener('mouseleave',()=>{tip.style.opacity=0;hl.setAttribute('opacity',0);});
 /* summary */
 const ret=q.retireAge,tot=p.P+p.R+p.T||1,dl=(a,c)=>{const v=a-c;return Math.abs(v)<1000?'':`, ${v>0?'+':'−'}${fmtK(Math.abs(v))} vs ${PTH.mode==='sweet'?'today’s mix':'the sweet spot path'}`;};
 const swTxt=PTH.mode==='today'?(q.rothShare>=1?'Roth today':q.rothShare<=0?'Never':'Split today'):p.sw==null?`Not before ${ret}`:p.sw===q.age?'Now':`At ${p.sw}`;
 const y0=saveYear(q,0,'today');const swSub=PTH.mode==='today'?`${fmtK(y0.pre)} pre-tax, ${fmtK(y0.roth)} Roth this year`:p.sw==null?(p.P<z.sweet-1000?`Even full pre-tax lands ${fmtK(z.sweet-p.P)} short`:'Pre-tax fills it right at retirement'):`About ${p.sw-q.age} year${p.sw-q.age===1?'':'s'} of pre-tax, then Roth`;
 const preSub=Math.abs(p.P-z.sweet)<1500?'Right on the sweet spot':p.P<z.sweet?`${fmtK(z.sweet-p.P)} under the sweet spot`:`${fmtK(p.P-z.sweet)} past the sweet spot`;
 $('#pathSum').innerHTML=`<div class="ps"><div class="k">Switch deferrals to Roth</div><div class="v">${swTxt}</div><div class="s">${swSub}</div></div>
  <div class="ps"><div class="k">${dia(C.ira)}Pre-tax at ${ret}</div><div class="v">${fmtK(p.P)}</div><div class="s">${preSub}</div></div>
  <div class="ps"><div class="k">${dia(C.roth)}Roth at ${ret}</div><div class="v">${fmtK(p.R)}</div><div class="s">${Math.round(p.R/tot*100)}% of the total${dl(p.R,o.R)}</div></div>
  <div class="ps"><div class="k">${dia(C.tax)}Taxable at ${ret}</div><div class="v">${fmtK(p.T)}</div><div class="s">${Math.round(p.T/tot*100)}% of the total${p.yrs.some(y=>y.saved>0)?', with tax saved invested':''}</div></div>`;
}
seg('pathMode',v=>{PTH.mode=v;renderPath(false);if(typeof PV!=='undefined'&&PV.on)pvRefresh();});
const upd2=debounce(()=>render2(false),250);
$$('#d2 .panel input, #d2 .panel select').forEach(i=>i.addEventListener('input',upd2));
$('#q_rothShare').addEventListener('input',()=>{$('#q_rothShareO').textContent=$('#q_rothShare').value+'%';});
['f2Filing','f2Year','q_target','q_givers','q_defMode','q_hsaCov'].forEach(id=>seg(id,()=>{toggle2();render2(false);}));
['q_hsa','q_backdoor','q_mega'].forEach(id=>$('#'+id).addEventListener('change',toggle2));
const PRESETS={
 hi:{f2Filing:'MFJ',q_age:38,q_ret:55,q_plan:95,q_wages:1000000,q_state:'IL',q_pre:150000,q_rothB:400000,q_tax:300000,q_age2:36,q_wages2:0,q_defMode:'max',q_def:24500,q_hsa:true,q_hsaCov:'fam',q_backdoor:true,q_mega:false,q_rothShare:100,q_emp:15000,q_other:100000,q_ss:80000,q_ssStart:67,q_target:'0.24',q_qcd:0,q_growth:'7.0%',q_infl:'2.5%',q_heir:'37%',q_off:'',rank:['lowtax']},
 mid:{f2Filing:'MFJ',q_age:45,q_ret:63,q_plan:95,q_wages:300000,q_state:'IL',q_pre:600000,q_rothB:50000,q_tax:150000,q_age2:43,q_wages2:90000,q_defMode:'max',q_def:24500,q_hsa:false,q_hsaCov:'fam',q_backdoor:false,q_mega:false,q_rothShare:0,q_emp:12000,q_other:20000,q_ss:70000,q_ssStart:67,q_target:'0.22',q_qcd:0,q_growth:'7.0%',q_infl:'2.5%',q_heir:'32%',q_off:'',rank:['early','legacy']},
 late:{f2Filing:'MFJ',q_age:50,q_ret:62,q_plan:95,q_wages:400000,q_state:'IL',q_pre:2000000,q_rothB:100000,q_tax:400000,q_age2:52,q_wages2:0,q_defMode:'max',q_def:32500,q_hsa:false,q_hsaCov:'fam',q_backdoor:true,q_mega:true,q_rothShare:0,q_emp:15000,q_other:40000,q_ss:75000,q_ssStart:67,q_target:'0.22',q_qcd:0,q_growth:'7.0%',q_infl:'2.5%',q_heir:'32%',q_off:'',rank:['lowtax','legacy']}
};
$$('[data-preset]').forEach(b=>b.addEventListener('click',()=>{const P=PRESETS[b.dataset.preset];for(const k in P){if(k==='rank'){S2.rank=[...P.rank];continue;}
 if(['f2Filing','q_target','q_defMode','q_hsaCov'].includes(k)){setSeg(k,P[k]);continue;}const i=$('#'+k);if(!i)continue;if(typeof P[k]==='boolean'){i.checked=P[k];continue;}i.value=typeof P[k]==='number'&&i.classList.contains('money')?P[k].toLocaleString('en-US'):P[k];}
 $('#q_rothShareO').textContent=$('#q_rothShare').value+'%';toggle2();render2('force');}));
function renderFoot2(q){$('#foot2').innerHTML=`<p>The sweet spot is the value at retirement, in today&rsquo;s dollars, of what can be withdrawn or converted each year without crossing the chosen bracket, after the standard deduction and taxable Social Security, plus QCDs from 70&frac12; (limit ${fmt$(TAX[q.ty].qcd)} per person in ${q.ty}), through the plan age. Withdrawals before 59&frac12; assume the 401(k) rule of 55 or 72(t) payments.</p><p>&ldquo;Next dollar&rdquo; spreads the projected pre-tax balance evenly over retirement to find the bracket it lands in. The $1,000 test invests the pre-tax route&rsquo;s tax savings in a taxable account (0.6% yearly drag, gains taxed at 15% plus state). Future brackets are assumed to rise with inflation; current law only.</p>${figsFoot(q.ty)}<p class="legal">${LEGAL}</p>`;}

/* ===================== PRESENTATION ===================== */
const EZ='cubic-bezier(.16,1,.3,1)';
/* Animations running in the presentation. Next/Back wait until these finish (and the flow step settles). */
const PVA=new Set();let pvQ=null;
const A=(n,kf,o)=>{if(RM||!n||!n.animate)return null;const a=n.animate(kf,Object.assign({fill:'both',easing:EZ},o));
 if(PV.on){PVA.add(a);a.finished.catch(()=>{}).then(()=>{PVA.delete(a);pvDrain();});}return a;};
const pvSettled=()=>!PV.busy&&PVA.size===0&&!FD.busy;
function pvDrain(){if(!PV.on){pvQ=null;return;}if(pvQ&&pvSettled()){const f=pvQ;pvQ=null;f();}}
const pvIc=(p,s=14)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const PV={on:false,i:0,busy:false,slides:[],moved:[],scroll:0,door:'d1',bk:0};
const pvEl=document.createElement('div');pvEl.id='pv';pvEl.className='pv';pvEl.setAttribute('aria-hidden','true');pvEl.setAttribute('role','region');pvEl.setAttribute('aria-label','Presentation');
pvEl.innerHTML=`<header class="pv-top"><div class="pv-brand">A.A.I. <span>Research Intelligence</span></div>
  <button class="pv-chip" id="pvChip" type="button" aria-haspopup="dialog" aria-expanded="false" aria-label="Change the situation"></button>
  <div class="pv-tools"><button class="pv-tool" id="pvHowBtn" type="button" aria-pressed="false" title="Where the figures come from (H)">How it’s figured</button><button class="pv-tool opt" id="pvNotesBtn" type="button" aria-pressed="false" title="Presenter notes (N)">Notes</button><button class="pv-tool opt" id="pvFull" type="button" title="Full screen (F)">Full screen</button><button class="pv-tool pv-exit" id="pvExit" type="button" title="Back to the page (Esc)">Exit</button></div>
  <div class="pv-pop" id="pvPop" role="dialog" aria-label="Situation" hidden></div></header>
 <main class="pv-view" id="pvView" tabindex="-1"></main>
 <button class="pv-down" id="pvDown" type="button">More below &#8964;</button>
 <div class="pv-notes" id="pvNotes" aria-live="polite"></div>
 <footer class="pv-bar"><nav class="pv-rail" id="pvRail" aria-label="Screens"></nav><div class="pv-ctl"><button class="pv-nav prev pv-all" id="pvAll" type="button" hidden>Show all</button><button class="pv-nav prev" id="pvPrev" type="button" aria-label="Back">&lsaquo;</button><span class="pv-count" id="pvCount"></span><button class="pv-nav next" id="pvNext" type="button"><span id="pvNextL">Next</span> &rsaquo;</button></div></footer>`;
document.body.appendChild(pvEl);
const pvView=pvEl.querySelector('#pvView'),pvPop=pvEl.querySelector('#pvPop'),pvChip=pvEl.querySelector('#pvChip');
const words=t=>t.split(' ').map(w=>`<span class="pv-w"><span>${w}</span></span>`).join('');
const dia=c=>`<i style="background:${c}"></i>`;

function openHTML(door){
 if(door==='d1'){const need=fmtK(S1.p.need);
  return `<div class="pv-open"><div class="pv-eye">Tax-aware retirement income</div>
  <h2>${words('Which bucket pays,')}<em>${words('and who keeps the rest.')}</em></h2><span class="pv-hair" aria-hidden="true"></span>
  <p class="pv-lead">The same ${need} a year can cost very different amounts of tax depending on which accounts it comes from. The choice also decides what your heirs inherit, and how much of it they keep.</p>
  <div class="pv-chain"><svg aria-hidden="true"><path class="pv-thread" stroke="#7fcbff" stroke-opacity=".55" stroke-width="1.2" fill="none"/></svg>
  ${[['Your buckets','Taxable, tax-deferred, tax-free and annuity'],['What counts','Only some withdrawals count as income'],['Your line','The bracket you choose to fill up to'],['Where it goes','Tax, spending, or into Roth'],['What heirs keep','Each bucket lands differently']].map(n=>`<div class="pv-node"><span class="pv-dia"></span><h4>${n[0]}</h4><p>${n[1]}</p></div>`).join('')}</div></div>`;}
 return `<div class="pv-open"><div class="pv-eye">Saving with the exit in mind</div>
  <h2>${words('How much pre-tax')}<em>${words('is enough?')}</em></h2><span class="pv-hair" aria-hidden="true"></span>
  <p class="pv-lead">A pre-tax dollar skips tax today and pays it on the way out. What matters is the rate on each end, and how much you can draw before the rate on the way out starts to climb.</p>
  <div class="pv-chain"><svg aria-hidden="true"><path class="pv-thread" stroke="#7fcbff" stroke-opacity=".55" stroke-width="1.2" fill="none"/></svg>
  ${[['Rate in','What a pre-tax dollar saves today'],['Rate out','What it costs when it comes out'],['Your line','The bracket you’re willing to fill'],['The sweet spot','The most pre-tax you can draw at that line'],['Your priorities','Where the next dollar goes']].map(n=>`<div class="pv-node"><span class="pv-dia"></span><h4>${n[0]}</h4><p>${n[1]}</p></div>`).join('')}</div></div>`;
}
function tile(k,s,v,col,sv,src){const val=src?`<button type="button" class="pv-edit" data-src="${src}" aria-label="${k}: ${fmtK(v)}. Change it">${fmtK(v)}</button>`:fmtK(v);
 return `<div class="pv-tile"><div class="k">${col?dia(col):''}${k}</div><div class="s">${s}</div><div class="v" data-v="${v}">${val}</div>${sv?`<span class="sv">${sv}</span>`:''}</div>`;}
/* A dollar tile with a source field can be changed on the slide: click the amount, type (350k, 1.2m), Enter.
   Esc puts it back. The change goes to the page's own field, so every screen updates as if typed there. */
pvView.addEventListener('click',e=>{const b=e.target.closest('.pv-edit');if(!b)return;const src=$('#'+b.dataset.src);if(!src)return;
 const inp=document.createElement('input');inp.className='pv-tin';inp.inputMode='decimal';inp.setAttribute('aria-label',b.getAttribute('aria-label'));
 inp.value=Math.round(money(src.value)).toLocaleString('en-US');b.replaceWith(inp);inp.focus();inp.select();let done=false;
 const finish=apply=>{if(done)return;done=true;const t=inp.value.trim();
  if(apply&&t&&isFinite(parseFloat(t.replace(/[$,\s]/g,'')))){src.value=Math.round(money(t)).toLocaleString('en-US');src.dispatchEvent(new Event('input',{bubbles:true}));src.dispatchEvent(new Event('change',{bubbles:true}));}
  else if(inp.isConnected){inp.replaceWith(b);b.focus();}};
 inp.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();finish(ev.key==='Enter');}});
 inp.addEventListener('blur',()=>finish(true));});
function pctMix(s){return s>0&&s<.005?'<1%':Math.round(s*100)+'%';}
function mixHTML(items,lbl){const tot=items.reduce((t,x)=>t+x[1],0)||1;return `<div class="pv-mix"><p>${lbl}</p><div class="pv-mixbar">${items.filter(x=>x[1]>0).map(x=>{const s=x[1]/tot;return `<i class="${s>.09?'':s>=.022?'sm':'xs'}" style="width:${s*100}%;background:${x[2]}" title="${x[0]}: ${pctMix(s)}">${s>.09?`<b>${pctMix(s)}</b><span>${x[0]}</span>`:s>=.022?`<b>${pctMix(s)}</b>`:''}</i>`;}).join('')}</div></div>`;}
function standHTML(door){
 if(door==='d1'){const p=S1.p;return mixHTML([['Taxable',p.taxable,C.tax],['Tax-deferred',p.ira,C.ira],['Tax-free',p.roth,C.roth],['Annuity',p.annuity,C.ann]],'How the buckets split')+`<div class="pv-tiles" style="margin-top:18px">${tile('Spending need','After tax, per year',p.need,'','','need')}${tile('Social Security','Household, per year',p.ssA+p.ssB,C.ss)}${tile('Taxable',`${Math.round(p.basisPct*100)}% is cost basis`,p.taxable,C.tax,'','taxable')}${tile('Tax-deferred','IRA and 401(k)',p.ira,C.ira,'','ira')}${tile('Tax-free','Roth and HSA',p.roth,C.roth,'','roth')}${tile('Annuity','Nonqualified',p.annuity,C.ann,'','annuity')}</div>`;}
 const q=S2.q,z=S2.z;return mixHTML([['Pre-tax',z.pre,C.ira],['Roth',z.roth,C.roth],['Taxable',z.taxable,C.tax]],`Projected at ${q.retireAge}, today\u2019s dollars`)+`<div class="pv-tiles" style="margin-top:18px">${tile('Earned income','Household, per year',q.wages,'','','q_wages')}${tile('Pre-tax','Saved so far',q.preBal,C.ira,'','q_pre')}${tile('Roth','Saved so far',q.rothBal,C.roth,'','q_rothB')}${tile('Taxable','Saved so far',q.taxBal,C.tax,'','q_tax')}${tile('401(k) deferrals',q.defMode==='max'?'Maxed, this year':`${Math.round(q.rothShare*100)}% going Roth`,q.deferral,'','',q.defMode==='max'?'':'q_def')}${tile('Other savings','Per year',q.otherSave,'','','q_other')}</div>`;
}
const BUCKETS=[
 {n:'Taxable',key:'taxable',col:C.tax,out:'Only the gain is taxed, at 0%, 15% or 20%, plus 3.8% at higher incomes.',heirs:'The step-up in basis erases the gain.',watch:'Selling to pay other taxes adds gains to this year’s income.'},
 {n:'Tax-deferred',key:'ira',col:C.ira,out:'Every dollar is ordinary income, stacked into your brackets.',heirs:'Taxed at their rate, generally within 10 years.',watch:'Required withdrawals start at 73, or 75 if born in 1960 or later.'},
 {n:'Tax-free',key:'roth',col:C.roth,out:'Nothing counts as income once the rules are met.',heirs:'Tax-free, though most heirs must empty it within 10 years.',watch:'Getting money in costs tax today, through contributions or conversions.'},
 {n:'Annuity',key:'annuity',col:C.ann,out:'Gains come out first and are taxed as ordinary income.',heirs:'No step-up; the gains are taxed at their rate.',watch:'A trust named as beneficiary generally has five years to take it all out.'}];
function bucketsHTML(){const p=S1.p,tot=(p.taxable+p.ira+p.roth+p.annuity)||1;return `<ul class="pv-rules">${BUCKETS.map(b=>`<li><h4>${dia(b.col)}<span class="nm">${b.n}</span><span class="bal"><b>${fmtK(p[b.key])}</b><em>${pctMix(p[b.key]/tot)} of the total</em></span></h4><dl><dt>Coming out</dt><dd>${b.out}</dd><dt>To heirs</dt><dd>${b.heirs}</dd><dt>Watch for</dt><dd>${b.watch}</dd></dl></li>`).join('')}</ul>`;}
const STEPS1=[['Confirm the picture','Balances, cost basis and spending, checked against current statements.','Your advisor team'],['Run this year’s projection','Before year-end, so conversions and sales land in the bracket you intended.','Your CPA'],['Set the withdrawal plan','Which accounts fund each month, and when conversions happen.','Your advisor team'],['Revisit every year','Brackets, markets and law change, and so does the right amount to convert.','Your advisor team and CPA']];
const STEPS2=[['Check this year’s mix','How your 401(k) money splits between pre-tax and Roth today.','You and your advisor team'],['Set the split on purpose','The pre-tax or Roth choice lives in your plan’s payroll settings.','You'],['Plan the low-income years','Early retirement, a sabbatical or a job change opens low-cost conversions.','Your advisor team and CPA'],['Review every year','Income, goals and tax law move, and so does your sweet spot.','Your advisor team']];
function nextHTML(door){const ST=door==='d1'?STEPS1:STEPS2;
 return `<div class="pv-steps"><svg aria-hidden="true"><path class="pv-thread" stroke="#7fcbff" stroke-opacity=".55" stroke-width="1.2" fill="none"/></svg>${ST.map((s,i)=>`<div class="pv-step"><div class="n"><span class="pv-dia"></span><span class="t">0${i+1}</span></div><div class="card-in"><h4>${s[0]}</h4><p>${s[1]}</p><em>${s[2]}</em></div></div>`).join('')}</div>
 <div class="pv-save" id="pvSave"></div><div class="pv-cta"><button class="pv-nav prev" id="pvDone" type="button">Back to the full page</button></div><p class="pv-legal">${LEGAL}</p>`;}
function fillSave(door){const box=pvEl.querySelector('.pv-slide.on #pvSave')||pvEl.querySelector('#pvSave');if(!box)return;
 if(door==='d1'){const r=S1.res[S1.strat],b=S1.res.tf,nm=STRATS.find(s=>s.k===S1.strat).name;
  const d=(x,y,lowGood)=>{const v=x-y;if(Math.abs(v)<1000)return 'Same as taxable first';return (lowGood?v<0:v>0)?`${fmtK(Math.abs(v))} better than taxable first`:`${fmtK(Math.abs(v))} worse than taxable first`;};
  box.innerHTML=`<p>Today’s numbers: ${nm.toLowerCase()}</p><div class="pv-tiles">${tile('Tax this year','Federal and state',r.year0.tax.total,'',S1.strat==='tf'?'':d(r.year0.tax.total,b.year0.tax.total,true))}${tile('Moved to Roth','This year',r.year0.flows.conv,C.roth,'')}${tile('Lifetime tax','Today’s dollars',r.lifeTax,'',S1.strat==='tf'?'':d(r.lifeTax,b.lifeTax,true))}${tile('To heirs, after their tax','Today’s dollars',r.legacy.total,'',S1.strat==='tf'?'':d(r.legacy.total,b.legacy.total,false))}</div>`;}
 else{const z=S2.z;box.innerHTML=`<p>Today’s numbers</p><div class="pv-tiles">${tile('Sweet spot',`Drawn at ${pct(S2.q.target)} or less`,z.sweet,'#fff','')}${tile('Projected pre-tax',`At ${S2.q.retireAge}`,z.pre,C.ira,`${Math.round(z.pre/z.sweet*100)}% of the sweet spot`)}<div class="pv-tile"><div class="k">Rate in</div><div class="s">Skipped today</div><div class="v">${pctS(z.rateIn)}</div></div><div class="pv-tile"><div class="k">Rate out</div><div class="s">Next dollar, later</div><div class="v">${pctS(z.outNext)}</div></div></div>`;}

}
function slidesFor(door){
 if(door==='d1')return [
  {id:'open',short:'Opening',label:'Opening',custom:()=>openHTML('d1'),notes:'Most plans stop at how much to spend. This is about where it comes from, and what that choice does to the tax bill and to what your family keeps.'},
  {id:'stand',short:'Where you stand',label:'Where you stand',head:{t:()=>`${fmtK(S1.p.taxable+S1.p.ira+S1.p.roth+S1.p.annuity)} across four buckets, and ${fmtK(S1.p.need)} a year to fund`,l:()=>`${S1.p.married?`A married couple, ${S1.p.ageA} and ${S1.p.ageB}`:`Age ${S1.p.ageA}`}, in ${S1.p.st.name}. Change anything with the panel above and every screen updates.`},body:()=>standHTML('d1'),notes:'Is this roughly right? Click any amount to fix it now; every screen after this uses these numbers.'},
  {id:'buckets',short:'The buckets',label:'How each bucket is taxed',head:{t:()=>'Each bucket follows different rules',l:()=>'Coming out, passing to heirs, and the catch to watch for.'},body:bucketsHTML,build:{n:()=>4,get:()=>PV.bk,set:(k,anim)=>{PV.bk=k;pvEl.querySelectorAll('.pv-slide.on .pv-rules li').forEach((li,i)=>{li.classList.toggle('now',i===k);if(i<=k){li.style.visibility='';if(anim&&i===k)A(li,[{opacity:0,transform:'translateY(16px)',filter:'blur(5px)'},{opacity:1,transform:'none',filter:'blur(0)'}],{duration:650});}else li.style.visibility='hidden';});},all:()=>{const prev=PV.bk;PV.bk=3;let d=0;pvEl.querySelectorAll('.pv-slide.on .pv-rules li').forEach((li,i)=>{li.classList.remove('now');if(i>prev){li.style.visibility='';A(li,[{opacity:0,transform:'translateY(16px)',filter:'blur(5px)'},{opacity:1,transform:'none',filter:'blur(0)'}],{duration:650,delay:(d++)*120});}});}},notes:'Take these one at a time. Which of these surprises you?'},
  {id:'flow',short:'This year',label:'This year, step by step',head:{t:()=>`Where this year’s ${fmtK(S1.p.need)} comes from`,l:()=>'What counts as income, which brackets fill, and where the money ends up.'},move:[['#flowCard','.pv-body']],enter:()=>{renderFlow('hold');},
   build:{n:()=>FD.steps.length,get:()=>FD.at-1,set:(k,anim)=>{PV.bk=k;flowGo(k+1,anim);},all:()=>flowGo(FD.steps.length,'all')},notes:'Start with Social Security, then each account in turn. Ask: does this match how you’d want to draw it?'},
  {id:'ahead',short:'Years ahead',label:'The years ahead',head:{t:()=>'The same choice, every year until the plan ends',l:()=>'Bucket balances, or the income counted each year against your line. Today’s dollars.'},move:[['#riverSec','.pv-body']],enter:()=>{RV.prev=null;renderRiver();},notes:'Watch the survivor years: one person filing single, with the same IRA.'},
  {id:'heirs',short:'Your heirs',label:'What your heirs keep',head:{t:()=>'What each dollar is worth to the people you leave it to',l:()=>'The same dollar lands differently depending on the bucket it sits in.'},move:[['#legacySec .two','.pv-body']],enter:()=>{renderPer();renderHeirs();},notes:'Who are you planning for: the two of you, your kids, or a cause? The answer changes which bucket to spend first.'},
  {id:'consider',short:'Worth considering',label:'Worth considering',head:{t:()=>'A few things that move the answer',l:()=>'None of these are in the math above, and each can matter.'},move:[['#notesWrap','.pv-body']],notes:'Which of these applies to you?'},
  {id:'next',short:'Next steps',label:'What happens next',head:{t:()=>'One plan, carried out year by year',l:()=>'What happens after today, and who does each part.'},body:()=>nextHTML('d1'),enter:()=>fillSave('d1'),notes:'You’ll leave with this year’s plan and the numbers behind it.'}];
 return [
  {id:'open',short:'Opening',label:'Opening',custom:()=>openHTML('d2'),notes:'This is about the choice you make every paycheck: pre-tax or Roth.'},
  {id:'stand',short:'Where you stand',label:'Where you stand',head:{t:()=>`${fmtK(S2.q.preBal+S2.q.rothBal+S2.q.taxBal)} saved so far, ${fmtK(S2.q.deferral+S2.q.employer+S2.q.otherSave)} going in each year`,l:()=>`Age ${S2.q.age}, planning to retire at ${S2.q.retireAge}, in ${S2.q.st.name}.`},body:()=>standHTML('d2'),notes:'Is this roughly right? Click any amount to fix it; every screen after this uses these numbers.'},
  {id:'rate',short:'Rate in, out',label:'Rate in, rate out',head:{t:()=>`${pctS(S2.z.rateIn)} skipped today, about ${pctS(S2.z.outNext)} paid later`,l:()=>S2.z.rateIn>S2.z.outNext?`Per dollar of take-home pay, the pre-tax route ends with roughly ${Math.round(((1-S2.z.outNext)/(1-S2.z.rateIn)-1)*100)}% more to spend.`:'At these rates, Roth dollars come out ahead.'},move:[['#saverCard .cascade','.pv-body']],enter:()=>render2(false),notes:'Would you ever convert to Roth at your top bracket in retirement? Contributing Roth today is the same decision.'},
  {id:'sweet',short:'Sweet spot',label:'The sweet spot',head:{t:()=>`How much pre-tax is enough: about ${fmtK(S2.z.sweet)}`,l:()=>`The most you could take out or convert at ${pct(S2.q.target)} or less from ${S2.q.retireAge} to ${S2.q.planAge}. You\u2019re on pace for ${fmtK(S2.z.pre)}.`},move:[['#saverCard .gaugebox','.pv-body'],['#saverCard .kpis','.pv-body']],enter:()=>render2('force'),notes:'Where would you rather be: short of the line, or past it with required withdrawals pushing you up?'},
  {id:'path',short:'Saving path',label:'Your saving path',head:{t:()=>pathHead(),l:()=>`Saving until ${S2.q.retireAge}, with catch-ups as each age allows. Bars are each year\u2019s saving; the shaded areas are what it grows to. Today\u2019s dollars.`},move:[['#pathSec','.pv-body']],enter:()=>{PTH.prev=null;renderPath(true);},notes:'Once pre-tax is on track, where should the next dollar go: Roth, taxable, or something else you care about?'},
  {id:'prio',short:'Priorities',label:'What matters most',head:{t:()=>'What matters most to you?',l:()=>'Tap up to three, in order. The ranking changes where the next dollar goes.'},move:[['#prioSec .two','.pv-body']],notes:'If legacy isn’t near the top, what is the Roth money for?'},
  {id:'next',short:'Next steps',label:'What happens next',head:{t:()=>'Set the split on purpose',l:()=>'What happens after today, and who does each part.'},body:()=>nextHTML('d2'),enter:()=>fillSave('d2'),notes:'Small changes to the split each year add up to a very different mix at retirement.'}];
}
function chipFields(door){return door==='d1'?[{l:'Spending need',id:'need',t:'money'},{l:'Taxable',id:'taxable',t:'money'},{l:'Tax-deferred',id:'ira',t:'money'},{l:'Tax-free',id:'roth',t:'money'},{l:'Annuity',id:'annuity',t:'money'},{l:'State',id:'state',t:'select'},{l:'Heirs’ tax rate',id:'heir',t:'text'}]
 :[{l:'Your age',id:'q_age',t:'text'},...(segV('f2Filing')==='MFJ'?[{l:'Spouse’s age',id:'q_age2',t:'text'}]:[]),{l:'Retire at',id:'q_ret',t:'text'},{l:'Household pay',id:'q_wages',t:'money'},...(segV('f2Filing')==='MFJ'?[{l:'Spouse’s part of it',id:'q_wages2',t:'money'}]:[]),{l:'State',id:'q_state',t:'select'},...(segV('q_defMode')==='set'?[{l:'401(k) deferrals',id:'q_def',t:'money'}]:[]),{l:'Roth share of deferrals',id:'q_rothShare',t:'range'},{l:'Pre-tax saved',id:'q_pre',t:'money'},{l:'Roth saved',id:'q_rothB',t:'money'},{l:'Taxable saved',id:'q_tax',t:'money'},{l:'Other savings a year',id:'q_other',t:'money'}];}
function chipFill(){const d=PV.door;
 const parts=d==='d1'?[S1.p.married?'Married':'Single',S1.p.st.name,'Need '+fmtK(S1.p.need),'IRA '+fmtK(S1.p.ira)]:['Age '+S2.q.age,(S2.q.filing==='MFJ'&&S2.q.age2!=null?'Spouse '+S2.q.age2:'Pay '+fmtK(S2.q.wages)),'Retire at '+S2.q.retireAge,S2.q.st.name];
 pvChip.innerHTML=parts.map((t,i)=>`<span class="${i>1?'opt':''}">${t}</span>`).join('')+`<span class="ed">${pvIc('<path d="M4 20h4L19 9l-4-4L4 16z"/>')}</span>`;}
function buildPop(){const F=chipFields(PV.door);
 pvPop.innerHTML=`<div class="pv-pop-grid">${F.map(f=>{const src=$('#'+f.id);let inp;
  if(f.t==='select')inp=`<select class="in" data-src="${f.id}">${[...src.options].map(o=>`<option value="${o.value}"${o.value===src.value?' selected':''}>${o.textContent}</option>`).join('')}</select>`;
  else if(f.t==='range')inp=`<input type="range" data-src="${f.id}" min="${src.min}" max="${src.max}" step="${src.step}" value="${src.value}" style="width:100%;accent-color:#20338a">`;
  else inp=`<input class="in" data-src="${f.id}" value="${src.value}">`;
  return `<div><label>${f.l}</label>${inp}</div>`;}).join('')}</div><p>Every screen updates as you change these.</p>`;
 pvPop.querySelectorAll('[data-src]').forEach(i=>{const go=()=>{const s=$('#'+i.dataset.src);s.value=i.value;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}));};
  i.addEventListener(i.type==='range'?'input':'change',go);i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go();i.blur();}});});}
function pvBuild(door){
 PV.door=door;PV.slides=slidesFor(door);pvView.innerHTML='';
 PV.slides.forEach(sl=>{const d=document.createElement('div');d.className='pv-slide';d.dataset.id=sl.id;
  d.innerHTML=sl.custom?`<div class="pv-inner">${sl.custom()}</div>`:`<div class="pv-inner"><div class="pv-head"><div class="pv-eye"></div><h2 class="pv-title"></h2><p class="pv-lead"></p></div><div class="pv-body"></div></div>`;
  pvView.appendChild(d);sl.el=d;});
 pvEl.querySelector('#pvRail').innerHTML=PV.slides.map((sl,k)=>`<button class="pv-seg" data-k="${k}" type="button"><span class="l">${sl.short}</span><span class="b"><i></i></span></button>`).join('');
 pvEl.querySelectorAll('.pv-seg').forEach(t=>t.onclick=()=>pvGo(+t.dataset.k));
}
function pvMove(node,target){const ph=document.createComment('pv');node.parentNode.insertBefore(ph,node);target.appendChild(node);PV.moved.push([node,ph]);}
function pvRestore(){while(PV.moved.length){const [n,ph]=PV.moved.pop();ph.parentNode.replaceChild(n,ph);}}
function pvRefresh(){if(!PV.on)return;
 PV.slides.forEach((sl,k)=>{const eye=sl.el.querySelector('.pv-head > .pv-eye');if(eye)eye.textContent=`${String(k+1).padStart(2,'0')} · ${sl.label}`;
  if(sl.head){sl.el.querySelector('.pv-title').textContent=sl.head.t();sl.el.querySelector('.pv-lead').textContent=sl.head.l();}
  if(sl.body&&!sl.move){const b=sl.el.querySelector('.pv-body');b.innerHTML=sl.body();}});
 chipFill();const cur=PV.slides[PV.i];if(cur&&cur.id==='next')fillSave(PV.door);if(cur&&cur.id==='buckets')cur.build.set(PV.bk,false);pvBar();pvFit();pvGrow();howSync();}
function pvOverflow(){const v=pvView;pvEl.classList.toggle('can-scroll',v.scrollHeight-v.clientHeight-v.scrollTop>24);}
function pvBar(){requestAnimationFrame(pvOverflow);const n=PV.slides.length,sl=PV.slides[PV.i],b=sl.build,bn=b?b.n():0,bk=b?b.get():0;
 pvEl.querySelector('#pvCount').textContent=`${PV.i+1} / ${n}`;
 pvEl.querySelectorAll('.pv-seg').forEach((t,k)=>{t.classList.toggle('cur',k===PV.i);t.classList.toggle('done',k<PV.i);const f=t.querySelector('i');f.style.width=k<PV.i?'100%':k>PV.i?'0%':((b&&bn>1?(bk+1)/bn:1)*100)+'%';});
 const more=b&&bk<bn-1;pvEl.querySelector('#pvAll').hidden=!more;
 pvEl.querySelector('#pvNextL').innerHTML=more?`Next<span class="pv-bdots">${Array.from({length:bn},(_,i)=>`<i class="${i<=bk?'on':''}"></i>`).join('')}</span>`:(PV.i<n-1?`Next: ${PV.slides[PV.i+1].short}`:'Finish');
 pvEl.querySelector('#pvPrev').disabled=PV.i===0&&!(b&&bk>0);
 pvEl.querySelector('#pvNotes').innerHTML=`<b>Prompt</b>${sl.notes||''}`;}
function thread(box){if(!box)return null;const svg=box.querySelector('svg'),path=svg&&svg.querySelector('.pv-thread'),dots=[...box.querySelectorAll('.pv-dia')];if(!path||!dots.length||getComputedStyle(svg).display==='none')return null;
 const r=box.getBoundingClientRect(),c=e=>{const q=e.getBoundingClientRect();return [q.left+q.width/2-r.left,q.top+q.height/2-r.top];};const a=c(dots[0]),z=c(dots[dots.length-1]);path.setAttribute('d',`M${a[0]} ${a[1]} L${z[0]} ${a[1]}`);return path;}
/* Slide entrances end where the element sits anyway, so each one is released when it finishes.
   A finished animation left filling makes Chrome count the start position, so a slide that fills the window
   would show a scrollbar (about 15px) on a work PC. */
const AI=(n,kf,o)=>{const a=A(n,kf,o);if(a)a.finished.then(()=>{a.cancel();if(PV.on)pvOverflow();},()=>{});return a;};
function pvAnimIn(sl){
 if(sl.id==='open'){const el=sl.el;const path=thread(el.querySelector('.pv-chain'));if(RM)return;
  AI(el.querySelector('.pv-open > .pv-eye'),[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:800});
  el.querySelectorAll('.pv-open h2 > .pv-w > span').forEach((w,i)=>AI(w,[{opacity:0,transform:'translateY(110%)'},{opacity:1,transform:'none'}],{duration:800,delay:200+i*90}));
  const n1=el.querySelectorAll('.pv-open h2 > .pv-w').length;
  el.querySelectorAll('.pv-open h2 em .pv-w > span').forEach((w,i)=>AI(w,[{opacity:0,transform:'translateY(110%)'},{opacity:1,transform:'none'}],{duration:800,delay:200+n1*90+150+i*80}));
  const t1=200+n1*90+600;AI(el.querySelector('.pv-hair'),[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:600,delay:t1});
  AI(el.querySelector('.pv-open > .pv-lead'),[{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:700,delay:t1+100});
  if(path){const len=path.getTotalLength()||1;path.style.strokeDasharray=len;AI(path,[{strokeDashoffset:len},{strokeDashoffset:0}],{duration:1100,delay:t1+250,easing:'ease-in-out'});}
  el.querySelectorAll('.pv-node .pv-dia').forEach((d,i)=>AI(d,[{transform:'rotate(45deg) scale(0)'},{transform:'rotate(45deg) scale(1)'}],{duration:420,delay:t1+300+i*150,easing:'cubic-bezier(.34,1.8,.64,1)'}));
  el.querySelectorAll('.pv-node h4,.pv-node p').forEach((d,i)=>AI(d,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:420,delay:t1+350+i*80}));
  return;}
 if(RM)return;const head=sl.el.querySelectorAll('.pv-head > *'),body=sl.el.querySelector('.pv-body');
 head.forEach((h,i)=>AI(h,[{opacity:0,transform:'translateY(34px)',clipPath:'inset(0 0 100% 0)'},{opacity:1,transform:'none',clipPath:'inset(0 0 0 0)'}],{duration:900,delay:i*90}));
 AI(body,[{opacity:0,transform:'translateY(60px) scale(.985)'},{opacity:1,transform:'none'}],{duration:1050,delay:300});
 if(sl.id==='next'){const path=thread(sl.el.querySelector('.pv-steps'));sl.el.querySelectorAll('.pv-step').forEach((s,i)=>AI(s,[{opacity:0,transform:'translateY(30px)'},{opacity:1,transform:'none'}],{duration:700,delay:450+i*160}));
  if(path){const len=path.getTotalLength()||1;path.style.strokeDasharray=len;AI(path,[{strokeDashoffset:len},{strokeDashoffset:0}],{duration:1400,delay:450,easing:'ease-in-out'});}}
}
/* Fit a slide's chart to the window: the chart takes whatever height the slide has left, up to its own
   proportions (more would only add blank space inside it), and never below a readable minimum. A short
   window (1366×768, or zoomed in) then scrolls a little instead of squeezing the chart. */
/* [chart, its height-to-width ratio (none: the chart redraws to the box, between .17 and .46), smallest height] */
const PV_FIT={flow:['#flow',()=>FL.H/FL.W,280],ahead:['#river',null,170],path:['#pathSvg',()=>PTH.H/PTH.W,240]};
function pvFit(){if(!PV.on)return;const sl=PV.slides[PV.i],f=sl&&PV_FIT[sl.id];if(!f)return;const c=sl.el.querySelector(f[0]);if(!c)return;
 for(let pass=0;pass<3;pass++){const r=c.getBoundingClientRect();if(!r.width)return;
  const free=pvView.clientHeight-pvUsed(sl);if(Math.abs(free)<2)break;
  const h=Math.max(f[2],Math.min(r.height+free,r.width*(f[1]?f[1]():.46)));
  if(!f[1]){const H=Math.round(Math.max(170,Math.min(460,RV.W*h/r.width)));if(H!==RV.H){RV.H=H;renderRiver();}}
  c.style.height=Math.floor(h)+'px';}
 pvOverflow();}
/* Slides of cards and text grow their type into the room left on a tall window (half of an ultra-wide monitor), and
   shrink it a little on a short one, so the content fills the slide without scrolling. Capped both ways so
   nothing gets oversized or too small to read. */
function pvUsed(sl){const inner=sl.el.querySelector('.pv-inner'),body=inner.querySelector('.pv-body');let bot=0;
 [...body.children].forEach(k=>{const q=k.getBoundingClientRect();if(q.height)bot=Math.max(bot,q.bottom+(parseFloat(getComputedStyle(k).marginBottom)||0));});
 return bot-inner.getBoundingClientRect().top+(parseFloat(getComputedStyle(inner).paddingBottom)||0);}
function pvGrow(){if(!PV.on)return;const sl=PV.slides[PV.i];if(!sl||sl.id==='open'||PV_FIT[sl.id])return;
 const body=sl.el.querySelector('.pv-body');body.style.removeProperty('--fs');
 const base=parseFloat(getComputedStyle(body).getPropertyValue('--fs'))||1,room=pvView.clientHeight-8;
 const fits=f=>{body.style.setProperty('--fs',f.toFixed(3));return pvUsed(sl)<=room;};
 let lo=base*.88,hi=base*1.42;if(fits(hi)){pvOverflow();return;}if(!fits(lo)){pvOverflow();return;}
 for(let k=0;k<7;k++){const m=(lo+hi)/2;if(fits(m))lo=m;else hi=m;}fits(lo);pvOverflow();}
function pvShow(i,dir){const sl=PV.slides[i];PV.slides.forEach((s,k)=>s.el.classList.toggle('on',k===i));PV.i=i;pvView.scrollTop=0;
 if(sl.body&&!sl.move)sl.el.querySelector('.pv-body').innerHTML=sl.body();
 if(sl.enter)sl.enter();
 if(sl.build){PV.bk=dir>=0?0:sl.build.n()-1;sl.build.set(PV.bk,false);}
 pvRefreshHead(sl,i);pvBar();pvFit();pvGrow();pvAnimIn(sl);howSync();
 const d=sl.el.querySelector('#pvDone');if(d)d.onclick=pvExit;}
function pvRefreshHead(sl,k){const eye=sl.el.querySelector('.pv-head > .pv-eye');if(eye)eye.textContent=`${String(k+1).padStart(2,'0')} · ${sl.label}`;if(sl.head){sl.el.querySelector('.pv-title').textContent=sl.head.t();sl.el.querySelector('.pv-lead').textContent=sl.head.l();}}
function pvGo(i,dir){if(PV.busy||i===PV.i||i<0||i>=PV.slides.length)return;dir=dir||(i>PV.i?1:-1);pvPopClose();
 const out=PV.slides[PV.i].el.querySelector('.pv-inner');if(RM||!out.animate){pvShow(i,dir);return;}
 PV.busy=true;PVA.forEach(a=>{try{a.finish();}catch(e){}});const an=out.animate([{opacity:1,transform:'none'},{opacity:0,transform:`translateX(${-44*dir}px)`}],{duration:320,easing:'cubic-bezier(.5,0,.75,0)'});an.onfinish=()=>{PV.busy=false;pvShow(i,dir);queueMicrotask(pvDrain);};}
function pvNext(){if(!pvSettled()){pvQ=pvNext;return;}const b=PV.slides[PV.i].build;if(b&&b.get()<b.n()-1){b.set(b.get()+1,true);pvBar();return;}if(PV.i<PV.slides.length-1)pvGo(PV.i+1,1);else pvExit();}
function pvAll(){if(PV.busy)return;const b=PV.slides[PV.i].build;if(!b||b.get()>=b.n()-1)return;if(b.all)b.all();else b.set(b.n()-1,true);pvBar();}
function pvPrev(){if(!pvSettled()){pvQ=pvPrev;return;}const b=PV.slides[PV.i].build;if(b&&b.get()>0){b.set(b.get()-1,true);pvBar();return;}if(PV.i>0)pvGo(PV.i-1,-1);}
function pvEnter(at){if(PV.on)return;howClose();const door=$('#d2').classList.contains('on')?'d2':'d1';
 if(door==='d2')render2(false);
 PV.on=true;PV.busy=false;PV.scroll=window.scrollY;pvBuild(door);
 document.body.classList.add('presenting');
 PV.slides.forEach(sl=>(sl.move||[]).forEach(([sel,tgt])=>{const n=document.querySelector(sel);if(n)pvMove(n,sl.el.querySelector(tgt));}));
 pvEl.classList.add('on');pvEl.setAttribute('aria-hidden','false');PV.i=at||0;
 chipFill();pvShow(PV.i,1);A(pvEl,[{opacity:0},{opacity:1}],{duration:450,fill:'none'});pvView.focus({preventScroll:true});}
function pvExit(){if(!PV.on)return;PV.on=false;PV.busy=false;pvQ=null;PVA.clear();pvPopClose();howClose();pvRestore();
 Object.values(PV_FIT).forEach(f=>{const c=$(f[0]);if(c)c.style.height='';});
 pvEl.classList.remove('on','notes');pvEl.setAttribute('aria-hidden','true');document.body.classList.remove('presenting');
 try{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});}catch(e){}
 window.scrollTo(0,PV.scroll);
 if(PV.door==='d1'){RV.H=380;RV.prev=null;renderRiver();renderFlow('static');}else render2(false);
 $('#pvGo').focus({preventScroll:true});}
function pvPopOpen(){buildPop();pvPop.hidden=false;pvChip.setAttribute('aria-expanded','true');const f=pvPop.querySelector('input,select');if(f)f.focus();}
function pvPopClose(){if(pvPop.hidden)return;pvPop.hidden=true;pvChip.setAttribute('aria-expanded','false');}
let pvFS=false;try{pvFS=window.self===window.top&&!!document.fullscreenEnabled;}catch(e){}
if(!pvFS)pvEl.querySelector('#pvFull').hidden=true;
document.addEventListener('fullscreenchange',()=>{pvEl.querySelector('#pvFull').textContent=document.fullscreenElement?'Exit full screen':'Full screen';});
pvEl.querySelector('#pvNext').onclick=pvNext;pvEl.querySelector('#pvAll').onclick=pvAll;pvEl.querySelector('#pvPrev').onclick=pvPrev;pvEl.querySelector('#pvExit').onclick=pvExit;
pvEl.querySelector('#pvNotesBtn').onclick=()=>{const on=!pvEl.classList.contains('notes');pvEl.classList.toggle('notes',on);pvEl.querySelector('#pvNotesBtn').setAttribute('aria-pressed',on);};
pvEl.querySelector('#pvFull').onclick=()=>{if(!pvFS)return;try{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else document.documentElement.requestFullscreen().catch(()=>{});}catch(e){}};
pvChip.onclick=e=>{e.stopPropagation();pvPop.hidden?pvPopOpen():pvPopClose();};
document.addEventListener('click',e=>{if(PV.on&&!pvPop.hidden&&!e.target.closest('#pvPop,#pvChip'))pvPopClose();});
$('#pvGo').onclick=()=>pvEnter(0);
/* ---------- How it's figured ----------
   A side drawer that shows where each figure comes from, with this household's own numbers plugged in.
   One drawer serves the page and the presentation. In the presentation it follows the current slide, and the
   slide reflows to its left so nothing is hidden; on the page it opens from the "How it's figured" links.
   It's rebuilt whenever an input changes, so an edit on a slide shows in the working at once.
   `var`, not const: render calls can reach howSync() before this block has run. */
var HOW={open:false,topic:''};
const howEl=document.createElement('aside');howEl.className='how';howEl.id='how';howEl.tabIndex=-1;howEl.setAttribute('aria-labelledby','howT');howEl.setAttribute('aria-hidden','true');
howEl.innerHTML=`<header class="how-h"><div><div class="how-eb">How it’s figured</div><h2 id="howT"></h2><div class="how-tabs" id="howTabs" hidden></div></div><button type="button" class="how-x" aria-label="Close">&times;</button></header><div class="how-body" id="howBody"></div>`;
document.body.appendChild(howEl);
const pvHowBtn=pvEl.querySelector('#pvHowBtn');
const hR=(l,v,c='')=>`<div class="how-r${c?' '+c:''}"><span>${l}</span><b>${v}</b></div>`;
const hI=(k,v,p,rows,note)=>`<section class="how-i"><div class="how-k"><h3>${k}</h3>${v?`<b>${v}</b>`:''}</div>${p?`<p>${p}</p>`:''}${rows?`<div class="how-m">${rows}</div>`:''}${note?`<p class="how-n">${note}</p>`:''}</section>`;
const hT=(head,rows)=>`<table class="how-t"><thead><tr>${head.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const hS=(k,p,body)=>`<section class="how-i"><div class="how-k"><h3>${k}</h3></div>${p?`<p>${p}</p>`:''}${body}</section>`;
const hUL=L=>`<ul class="how-ul">${L.filter(Boolean).map(x=>`<li>${x}</li>`).join('')}</ul>`;
const realR=o=>(1+o.growth)/(1+o.infl)-1;
const growTxt=o=>`${pctS(realR(o))} a year after inflation`;
const neg=v=>'−'+fmt$(v);
const pctX=v=>(Math.round(v*10000)/100)+'%';
function howSrc(o,extra){const Y=TAX[o.ty];return `<footer class="how-src"><b>Where the figures come from</b><p>${o.ty} federal brackets, deductions and limits: ${Y.source}. Last checked ${fmtDate(Y.lastVerified)}.</p><p>Everything is in today’s dollars (${pctS(o.growth)} growth, ${pctS(o.infl)} inflation), with brackets and deductions assumed to rise with inflation. ${o.st.note}</p>${extra?`<p>${extra}</p>`:''}</footer>`;}
function brTxt(o,x){const T=TAX[o.ty][o.filing||(o.married?'MFJ':'S')],i=RATES.indexOf(x),lo=i>0?T.br[i-1]:0;return i<T.br.length?`the ${pct(x)} bracket runs from ${fmt$(lo)} to ${fmt$(T.br[i])}`:`the ${pct(x)} bracket starts at ${fmt$(lo)}`;}
const pickRows=(R,tests)=>[...new Set(tests.map(f=>R.findIndex(f)).concat([0,R.length-1]).filter(i=>i>=0))].sort((a,b)=>a-b);

/* door 2 */
function howD2Stand(){const q=S2.q,z=S2.z,d=z.det,ret=q.retireAge,n=Math.max(0,ret-q.age);
 const part=(lbl,bal,yr,what,gn,af,tot)=>hR(`${lbl} saved today, grown ${n} years`,fmt$(bal*gn))+hR(`Plus ${fmt$(yr)} a year of ${what}, grown the same way`,'+'+fmt$(yr*af))+hR(`${lbl} at ${ret}`,fmt$(tot),'tot');
 return {t:`Projected at ${ret}`,h:`<p class="how-p">Each bucket is today’s balance plus what goes in each year, all growing ${growTxt(q)} until ${ret}.</p>`
  +hI('Pre-tax',fmtK(z.pre),'',part('Pre-tax',q.preBal,d.preDef+q.employer,'pre-tax deferrals and employer money',d.gn,d.AF,z.pre))
  +hI('Roth',fmtK(z.roth),'',part('Roth',q.rothBal,d.rothDef,'Roth deferrals',d.gn,d.AF,z.roth))
  +hI('Taxable',fmtK(z.taxable),`Grows 0.6% a year slower than the other two, for the tax on its dividends and interest along the way.`,part('Taxable',q.taxBal,q.otherSave,'other savings',d.gT,d.AFT,z.taxable))
  +howSrc(q)};}
function howD2Rate(){const q=S2.q,z=S2.z,d=z.det,T=TAX[q.ty][q.filing],st=q.st,ret=q.retireAge,L=d.levelTax,n=Math.max(0,ret-q.age);
 const a=hI('Tax skipped today',pctS(z.rateIn),'A pre-tax dollar comes off the top of your pay, so it skips the tax on your last dollar earned.',
  hR('Earned income, household',fmt$(q.wages))+(d.preDef>0?hR('Less pre-tax deferrals',neg(d.preDef)):'')+hR('Less the standard deduction',neg(T.std))+hR('Taxable income',fmt$(d.wageTI),'sub')
  +hR(`Federal rate on the last dollar <i>(${brTxt(q,z.fedIn)})</i>`,pct(z.fedIn))
  +hR(st.deferDeduct?(st.ord?`${st.name} income tax, which deferrals skip too`:`${st.name} has no income tax`):`${st.name} taxes deferrals anyway`,'+'+pctX(z.stIn))
  +hR('Tax skipped on each pre-tax dollar',pctX(z.rateIn),'tot'),
  'Social Security and Medicare payroll taxes apply either way, so they’re left out. Uses the standard deduction, not itemized deductions.');
 const qL=Math.min(d.qcdLate,z.levelW);
 const b=hI('Tax on the way out, next dollar',pctS(z.outNext),`Your pre-tax money at ${ret}, taken out in equal amounts from ${ret} to ${q.planAge}, sits on top of Social Security. This is the rate on the last dollar of a typical year.`,
  hR(`Pre-tax projected at ${ret}`,fmt$(z.pre))+hR(`Taken out evenly over ${d.N} years, still growing ${growTxt(q)}`,fmt$(z.levelW)+' a year')
  +(qL>0?hR('Less what goes to charity through QCDs, never taxed',neg(qL)):'')
  +(q.ss>0?hR(`Plus the taxable part of ${fmt$(q.ss)} of Social Security`,'+'+fmt$(L.ssT)):'')
  +hR('Less deductions: standard, plus the 65-and-over amount',neg(L.ded))+hR('Taxable income',fmt$(L.ordTaxable),'sub')
  +hR(`Federal rate on the last dollar <i>(${brTxt(q,z.outNextFed)})</i>`,pct(z.outNextFed))
  +hR(st.retireExempt?`${st.name} doesn’t tax retirement withdrawals`:`${st.name} income tax`,'+'+pctX(z.outNext-z.outNextFed))
  +hR('Tax on the next dollar out',pctX(z.outNext),'tot'));
 const R=z.rows,pk=pickRows(R,[x=>x.ss>0,x=>x.qcd>0]);
 const c=hI('Average if you fill to the sweet spot',pctS(z.avgOut),`If every year from ${ret} to ${q.planAge} you take out exactly enough to reach the top of the ${pct(q.target)} bracket, this is the tax on all of it as a share of everything that comes out. Years before Social Security fill the lower brackets first, which pulls the average down.`,
  hT(['Age','Social Security','Out to your line','Tax on it','Rate'],pk.map(i=>{const x=R[i],o=x.W+x.qcd;return [x.age,x.ss?fmtK(x.ss):'–',fmtK(o),fmtK(x.wTax),pctS(o>0?x.wTax/o:0)];}))
  +hR(`Average over all ${R.length} years, each valued at age ${ret}`,pctS(z.avgOut),'tot'),
  `Later years count for less: money still in the account keeps growing ${growTxt(q)}, so each year is discounted at that rate.${q.qcd>0?' QCDs leave the IRA untaxed, which lowers the average.':''}`);
 const sideTax=Math.max(0,d.sideGain)*(.15+st.cg);
 const e=hI(`$1,000 saved today, spendable at ${ret}`,'',`Both routes grow the same way. The difference is when the tax is paid, and what the tax skipped today grows into.`,
  `<div class="how-sub">Roth</div>`+hR(`$1,000 grows ${n} years at ${growTxt(q)}`,fmt$(z.roth1k))+hR('Comes out tax-free',fmt$(z.roth1k),'tot')
  +`<div class="how-sub">Pre-tax</div>`+hR('$1,000 grows the same way',fmt$(z.roth1k))+hR(`Less ${pctS(z.outNext)} tax on the way out`,neg(z.roth1k*z.outNext))
  +hR(`Plus the ${fmt$(1000*z.rateIn)} of tax skipped today, invested in a taxable account that grows 0.6% a year slower (for tax on its dividends)`,'+'+fmt$(d.side))
  +hR(`Less tax on that account’s gain: 15% federal${st.cg?` and ${pctS(st.cg)} ${st.name}`:''}`,neg(sideTax))
  +hR('Pre-tax route, total',fmt$(z.pre1k),'tot'));
 const lf=z.life;
 const f=hI('One year without a paycheck',pctS(lf.tax12/lf.amt12),'With no wages that year, the standard deduction and the low brackets are open for Roth conversions.',
  hR('Standard deduction',fmt$(T.std))+hR(`Plus the 10% and 12% brackets, to ${fmt$(T.br[1])} of taxable income`,'+'+fmt$(T.br[1]))+hR('Room to convert at 12% or less',fmt$(lf.amt12),'sub')
  +hR(`Tax on it${st.retireExempt?` <i>(${st.name} doesn’t tax conversions)</i>`:` <i>(federal and ${st.name})</i>`}`,fmt$(lf.tax12))+hR('Overall rate',pctS(lf.tax12/lf.amt12),'tot')
  +hR(`Going on to the top of 22% (${fmt$(T.br[2])}) opens ${fmt$(lf.amt22)}, with ${fmt$(lf.tax22)} of tax`,pctS(lf.tax22/lf.amt22)));
 return {t:'Rate in, rate out',h:a+b+c+e+f+howSrc(q)};}
function howD2Sweet(){const q=S2.q,z=S2.z,d=z.det,T=TAX[q.ty][q.filing],Y=TAX[q.ty],ret=q.retireAge,n=Math.max(0,ret-q.age);
 const R=z.rows,pk=pickRows(R,[x=>x.age>=65,x=>x.ss>0,x=>x.qcd>0]);
 const a=hI('Sweet spot',fmtK(z.sweet),`The most pre-tax money you could have at ${ret} and still take all of it out at ${pct(q.target)} or less by ${q.planAge}. Each year’s room is the top of the ${pct(q.target)} bracket (${fmt$(z.top)} of taxable income), plus that year’s deductions, less the taxable part of Social Security once it starts.${q.qcd>0?` Giving through QCDs from 70½ (up to ${fmt$(Y.qcd)} from each IRA) leaves untaxed, so it adds room.`:''}`,
  hT(['Age','Social Security','Room to your line',q.qcd>0?'Giving':''].filter(Boolean),pk.map(i=>{const x=R[i];const r=[x.age,x.ss?fmtK(x.ss):'–',fmtK(x.W)];if(q.qcd>0)r.push(x.qcd?fmtK(x.qcd):'–');return r;}))
  +hR(`All ${R.length} years added up, each valued at age ${ret}`,fmt$(z.sweet),'tot'),
  `Each year is discounted at ${pctS(d.r)}, since money waiting in the account keeps growing.`);
 const b=hI(`Projected pre-tax at ${ret}`,fmtK(z.pre),'',
  hR('Pre-tax saved today',fmt$(q.preBal))+hR(`Grown ${n} years at ${growTxt(q)}`,fmt$(q.preBal*d.gn))
  +hR(`Plus ${fmt$(d.preDef)} of pre-tax deferrals and ${fmt$(q.employer)} from your employer each year, grown the same way`,'+'+fmt$((d.preDef+q.employer)*d.AF))
  +hR(`Projected at ${ret}`,fmt$(z.pre),'tot'));
 const c=!isFinite(z.pacePerYear)?'':z.pacePerYear<=0?hI('Pre-tax pace to get there','Already there',`Today’s balance and the employer money still to come grow past the sweet spot by ${ret}.`):
  hI('Pre-tax pace to get there',fmtK(z.pacePerYear),'',
   hR('Sweet spot',fmt$(z.sweet))+hR('Less what today’s balance and employer money grow to',neg(z.sweet-z.gap))+hR('Still to save',fmt$(z.gap),'sub')
   +hR(`Divided by ${d.AF.toFixed(1)}: what $1 saved each year until ${ret} grows to`,'÷ '+d.AF.toFixed(1))+hR('Pre-tax deferrals a year',fmt$(z.pacePerYear),'tot'),
   `The ${q.ty} limit on 401(k) deferrals is ${fmt$(Y.k401)} per person, plus ${fmt$(Y.catchup)} at 50 and over. “Ways to save pre-tax,” on the priorities screen, lists the other places pre-tax money can go.`);
 const dv=divisor(z.rmdAge);
 const e=hI('First required withdrawal',fmtK(z.rmd),`Left alone, pre-tax money has a yearly minimum to take out from ${z.rmdAge}${z.rmdAge===75?' (75 for anyone born in 1960 or later)':''}.`,
  hR(`Pre-tax at ${ret}, left untouched`,fmt$(z.pre))+hR(`Grown to age ${z.rmdAge}`,fmt$(z.balAtRmd))+hR(`Divided by ${dv}, the IRS Uniform Lifetime Table factor at ${z.rmdAge}`,'÷ '+dv)
  +hR('First required withdrawal',fmt$(z.rmd),'tot')+hR(`Added to ${fmt$(q.ss)} of Social Security, its last dollar is taxed at`,pct(z.rmdBr)));
 return {t:'The sweet spot',h:a+b+c+e+howSrc(q)};}
function howD2Path(){const q=S2.q,z=S2.z,ps=S2.paths,sp=ps&&ps.sweet,Y=TAX[q.ty];
 const v=!sp||!sp.n?'':sp.sw==null?`Pre-tax to ${q.retireAge}`:sp.sw===q.age?'Roth from now':`Switch at ${sp.sw}`;
 const open=[q.hsa?'the HSA':'',q.keepTaxable?'':(q.backdoor?'IRAs (Roth directly when income allows, otherwise the backdoor)':'IRAs, when income allows'),q.mega&&!q.keepTaxable?'after-tax 401(k) money converted to Roth':''].filter(Boolean);
 return {t:'Your saving path',h:hI('Where each year’s savings go',v,'',hUL([
  `401(k) deferrals: ${q.defMode==='set'?`${fmt$(q.defSet)} a year, up to each year’s limit`:'the most each person with pay can put in that year'}. The ${q.ty} limit is ${fmt$(Y.k401)} a person, plus a catch-up of ${fmt$(Y.catchup)} from 50 (${fmt$(Y.superCatch)} at 60 to 63, then back to ${fmt$(Y.catchup)}). Catch-ups go Roth for anyone paid over ${fmt$(Y.rothCatch)} the year before.`,
  `Pre-tax deferrals go first, until the pre-tax bucket is on pace to reach the sweet spot (${fmtK(z.sweet)}) by ${q.retireAge}, counting the employer money still to come. After that, the same deferral dollars go Roth, and the pre-tax balance keeps growing on its own.`,
  'Employer money always goes pre-tax.',
  q.otherSave>0?`Other savings (${fmt$(q.otherSave)} a year) fill ${open.length?andJoin(open)+' first, and taxable gets the rest':'the taxable account'}.${q.keepTaxable?' With retiring early at #1, IRAs and after-tax 401(k) money are left out so the taxable account can bridge the years before 59½.':''}`:'',
  `The tax skipped by saving pre-tax (${pctS(z.rateIn)} of each dollar, HSA money included) is invested in the taxable account, so both routes cost the same take-home pay.`,
  q.hsa?'HSA money is counted with Roth: it comes out untaxed for medical costs.':'',
  q.filing==='MFJ'?'Both of you stop saving at your retirement age; each person’s limits follow their own age.':'',
  'A year off stops all saving that year, employer money included.',
  `“As you save today” keeps your current split (${Math.round((1-q.rothShare)*100)}% pre-tax, ${Math.round(q.rothShare*100)}% Roth, catch-ups Roth where required) and puts other savings in taxable, for comparison.`,
  `Limits are in today’s dollars, so they’re treated as rising with inflation. Balances grow ${growTxt(q)}; taxable grows 0.6% a year slower, for the tax on its dividends.`]))+howSrc(q)};}
function howD2Prio(){const q=S2.q,z=S2.z,rt=S2.rt||route(z,q),lr=rankOf('legacy'),hr=rankOf('hedge'),er=rankOf('early'),h=q.heirRate;
 let out=z.outNext,rows=hR('Tax on the next dollar out in retirement',pctS(out));
 if(lr){const nx=lr===1?Math.max(out,h):lr===2?Math.max(out,(out+h)/2):Math.max(out,out*.75+h*.25);rows+=hR(`Legacy is #${lr}, so your heirs’ ${pctS(h)} counts ${lr===1?'in full':lr===2?'for half':'for a quarter'}`,pctS(nx));out=nx;}
 if(hr){const add=hr===1?.05:hr===2?.03:.02;out+=add;rows+=hR(`Hedge is #${hr}: add ${Math.round(add*100)} points in case rates rise`,pctS(out));}
 rows+=hR('Rate coming out, as weighed',pctS(rt.outEff),'tot');
 const a=hI('The rate coming out, weighed by your priorities',pctS(rt.outEff),'Your ranking changes which rate counts. Money you never spend is taxed at your heirs’ rate, not yours, and a hedge adds a margin for higher rates later.',rows);
 const hedged=(hr===1&&rt.preShare===.7)||(hr===2&&rt.preShare===.85);
 const dec=z.rateIn>rt.outEff+.02?'more than 2 points above':z.rateIn<rt.outEff-.02?'more than 2 points below':'within 2 points of';
 const why=rt.preShare===1?'so deferrals go pre-tax':rt.preShare===0?'so deferrals go Roth':hedged?`so deferrals lean pre-tax, with ${Math.round((1-rt.preShare)*100)}% kept in Roth for the hedge`:'so deferrals split half and half';
 const ry=rt.y,roD=ry.roth;
 const b=hI('Where deferrals go',`${Math.round(rt.preShare*100)}% pre-tax`,`The ${pctS(z.rateIn)} skipped going in is ${dec} the ${pctS(rt.outEff)} coming out, ${why}.`,
  hR('401(k) deferrals, pre-tax',fmt$(ry.pre))+hR('Employer money, always pre-tax',fmt$(q.employer))+hR('Pre-tax in the 401(k) this year',fmt$(ry.pre+q.employer),'tot')
  +(roD>0?`<div class="how-sub">Also</div>`+hR(ry.forced>0?'401(k) deferrals, Roth (catch-ups Roth by rule)':'401(k) deferrals, Roth',fmt$(roD)):''));
 const c=q.otherSave>0?hI('Other savings',fmtK(q.otherSave)+' a year',q.keepTaxable?'With retiring early at #1, other savings stay in the taxable account (after any HSA money), which can be reached before 59½ without a penalty.'
   :'Money that’s already been taxed goes to the best account open to you first: the HSA, then IRAs (deductible while pre-tax is still wanted, otherwise Roth, directly or through the backdoor), then after-tax 401(k) money converted to Roth. Taxable gets the rest.',
  (ry.hsa?hR('HSA',fmt$(ry.hsa)):'')+(ry.iraPre?hR('Traditional IRA, deductible',fmt$(ry.iraPre)):'')+(ry.iraRoth?hR('Roth IRA, directly',fmt$(ry.iraRoth)):'')+(ry.iraBack?hR('Backdoor Roth IRA',fmt$(ry.iraBack)):'')+(ry.mega?hR('After-tax 401(k), to Roth',fmt$(ry.mega)):'')+hR('Taxable account',fmt$(rt.taxable),'tot')):'';
 return {t:'Your priorities',h:a+b+c+`<p class="how-p how-n" style="margin-top:14px">A rule of thumb for splitting this year’s savings, not an optimization: it compares the rate going in with the rate coming out, weighed by what you ranked.</p>`+howSrc(q)};}
function howD2Ways(){const q=S2.q,z=S2.z,Y=TAX[q.ty],ty=q.ty,rt=S2.rt||route(z,q),ry=rt.y,R=ry.R,fs=R.fs,ret=q.retireAge;
 const magi=ry.magi,rr=Y.rothIra[fs],rothF=phase(magi,rr),anyPlan=R.ps.some(p=>p.plan),two=R.ps.length>1;
 const nm=p=>p.who==='you'?(two?'You':'You'):'Your spouse';
 /* this year, at this year's limits */
 let rows='';
 R.ps.forEach(p=>{if(!p.plan){rows+=hR(`401(k): ${nm(p)}, ${p.age}`,'No pay, so no plan');return;}
  rows+=hR(`401(k) deferrals: ${nm(p)}, ${p.age}`,fmt$(p.base));
  if(p.cu)rows+=hR(`Catch-up at ${p.age}${p.cuRoth?`, Roth only (pay over ${fmtK(Y.rothCatch)})`:''}`,fmt$(p.cu));});
 rows+=hR('Employer money',fmt$(q.employer));
 const megaRoom=R.ps.reduce((t,p)=>t+(p.plan?Math.max(0,Y.dc-p.dBase-p.emp):0),0);
 rows+=hR(`After-tax 401(k), to Roth${q.mega?'':' (not ticked as offered)'}`,q.mega?fmt$(megaRoom):'—');
 rows+=hR(q.hsa?`HSA, ${R.fam?'family':'self-only'} coverage`:'HSA (with an HSA-eligible health plan only)',q.hsa?fmt$(R.hsa):'—');
 const iraTot=R.ps.reduce((t,p)=>t+p.ira,0);
 rows+=hR(`IRAs: ${R.ps.map(p=>`${two?(p.who==='you'?'yours':'your spouse’s')+' ':''}${fmt$(p.ira)}`).join(', ')}`,fmt$(iraTot));
 rows+=hR(`Roth IRA directly, at about ${fmtK(magi)} of income`,rothF>=1?'Full amount':rothF<=0?'Over the limit':`${Math.round(rothF*100)}% of it`);
 rows+=hR(`Backdoor Roth IRA${q.backdoor?'':' (not ticked)'}`,q.backdoor?(rothF>=1?'Direct works instead':fmt$(iraTot*(1-rothF))):'—');
 const dedF=R.ps.map(p=>p.plan?phase(magi,Y.iraDed[fs]):fs==='MFJ'&&anyPlan?phase(magi,Y.iraDed.sp):1);
 rows+=hR('Traditional IRA, deductible',dedF.every(f=>f<=0)?'Not at this income':dedF.every(f=>f>=1)?'Yes':'Partly');
 const a=hI('Open to you this year',fmtK(ry.D+q.employer+ry.hsa+ry.iraPre+ry.iraRoth+ry.iraBack+ry.mega)+' going in',
  `At ${ty} limits, given ${two?'each person’s':'your'} age and pay and the accounts ticked as open. Income for the IRA rules is pay less pre-tax deferrals and HSA money. The amount going in follows your priorities and the other savings you entered.`,rows);
 /* how it changes with age, until saving stops at retirement */
 const n=Math.max(0,ret-q.age),yrOf=(pp,aa)=>TY_NOW+(aa-pp.age),L=[];
 people(q).forEach(pp=>{const who=pp.who==='you'?'You':'Your spouse',in_=aa=>aa>pp.age&&aa-pp.age<n,at=aa=>`${aa} (${yrOf(pp,aa)})`;
  if(pp.pay>0){
   if(in_(50))L.push(`${who} ${pp.who==='you'?'reach':'reaches'} ${at(50)}: a catch-up of ${fmt$(Y.catchup)} a year in the 401(k), and ${fmt$(Y.iraCatch)} more in an IRA.`);
   else if(pp.age>=50&&pp.age<60)L.push(`${who} ${pp.who==='you'?'are':'is'} 50 or older, so the ${fmt$(Y.catchup)} catch-up applies now${in_(60)?'':pp.age<60&&n>0&&pp.age+n-1<60?', through retirement':''}.`);
   if(in_(60))L.push(`${who} ${pp.who==='you'?'reach':'reaches'} ${at(60)}: through 63 the catch-up is ${fmt$(Y.superCatch)} instead, then it steps back to ${fmt$(Y.catchup)} at 64.`);
   else if(pp.age>=60&&pp.age<=63)L.push(`${who} ${pp.who==='you'?'are':'is'} in the 60-to-63 window: a ${fmt$(Y.superCatch)} catch-up through 63${in_(64)?`, back to ${fmt$(Y.catchup)} at ${at(64)}`:''}.`);
   if(pp.age<50&&!in_(50))L.push(`${who==='You'?'Saving':'Your spouse’s saving'} ends at your retirement at ${ret}, before catch-ups start at 50.`);}
  else if(pp.who==='spouse'&&q.filing==='MFJ')L.push(`Your spouse has no pay entered, so no 401(k) of their own. They can still fund an IRA from your joint pay${pp.age<50&&in_(50)?`, with the ${fmt$(Y.iraCatch)} catch-up from ${at(50)}`:''}.`);
  if(q.hsa&&(pp.who==='you'||R.fam)){if(in_(55))L.push(`${who} ${pp.who==='you'?'reach':'reaches'} ${at(55)}: ${fmt$(Y.hsa.catch)} more a year into ${pp.who==='you'?'your':'their'} own HSA. HSA contributions stop with Medicare at 65.`);else if(pp.age>=55&&pp.age<65)L.push(`${who} ${pp.who==='you'?'are':'is'} 55 or older: ${fmt$(Y.hsa.catch)} more a year into ${pp.who==='you'?'your':'their'} own HSA.`);}});
 const b=hS('As the years go by',`Amounts are in today’s dollars; the limits are indexed to inflation.`,hUL(L.length?L:['No limit changes come before saving stops.']));
 const c=hS('Rules worth knowing','',hUL([
  `A direct Roth IRA contribution phases out between ${fmt$(rr[0])} and ${fmt$(rr[1])} of income${fs==='MFJ'?' for married couples filing jointly':''} in ${ty}.`,
  'The backdoor Roth IRA: a nondeductible IRA contribution, then converted to Roth. It works cleanly only with no other pre-tax IRA money (traditional, SEP or SIMPLE IRAs), because of the pro-rata rule; moving that money into a 401(k) first is a common fix.',
  `The mega backdoor: after-tax 401(k) contributions, converted to Roth inside the plan or rolled out. The plan has to allow both. The room is ${fmt$(Y.dc)} a person, less deferrals (not catch-ups) and employer money.`,
  `Catch-ups go Roth for anyone whose pay from that employer was over ${fmt$(Y.rothCatch)} the year before.`,
  `HSA: ${fmt$(Y.hsa.self)} self-only or ${fmt$(Y.hsa.fam)} family, plus ${fmt$(Y.hsa.catch)} at 55 and over into each person’s own HSA. Deductible going in, untaxed for medical costs at any age; after 65, other withdrawals are taxed like an IRA. Through payroll it also skips Social Security and Medicare tax.`]));
 const d=hS('Other places money can go','',hUL([
  `A 457(b) plan (state and local governments, some nonprofits) has its own ${fmt$(Y.k401)} limit, on top of a 401(k) or 403(b).`,
  'Nonqualified deferred compensation puts off part of a salary or bonus with no IRS limit. It’s the employer’s promise rather than a separate account, and the payout dates are hard to change.',
  `Self-employment income (consulting, board fees, a side business) can fund a SEP IRA or solo 401(k), with its own ${fmt$(Y.dc)} cap.`,
  'A cash balance plan, for business owners and some partnerships, takes in more as the owner gets older, set each year by an actuary.']));
 return {t:'Ways to save',h:a+b+c+d+howSrc(q,'Your CPA can confirm which apply to you.')};}

/* door 1 */
function howD1Flow(){const p=S1.p,k=S1.strat,r=S1.res[k],y=r.year0,f=y.flows,tx=y.tax,st=p.st,s=STRATS.find(x=>x.k===k);
 const gross=f.ss+f.pension+f.ira+f.sale+f.annGain+f.annBasis+f.roth,untaxed=f.roth+Math.max(0,f.sale-f.gains)+f.annBasis;
 let rows='';
 if(f.ss)rows+=hR(`Social Security of ${fmt$(f.ss)}: the taxable part`,fmt$(tx.ssT));
 if(f.pension)rows+=hR('Pension',fmt$(f.pension));
 if(f.ira)rows+=hR('IRA withdrawals',fmt$(f.ira));
 if(f.conv)rows+=hR('Roth conversion',fmt$(f.conv));
 if(f.annGain)rows+=hR('Annuity gains',fmt$(f.annGain));
 rows+=hR('Less deductions: standard, plus the 65-and-over amounts',neg(tx.ded))+hR('Ordinary taxable income',fmt$(tx.ordTaxable),'sub')
  +hR(`Federal tax on it, bracket by bracket <i>(the last dollar is in the ${pct(tx.marginal)} bracket)</i>`,fmt$(tx.fedOrd));
 if(f.gains>0)rows+=hR(`Long-term gains: ${fmt$(f.gains)} of the ${fmt$(f.sale)} sold, taxed at 0, 15 or 20% on top of the rest`,fmt$(tx.cgTax));
 if(tx.niit>0)rows+=hR(`Net investment income tax: 3.8% of gains above ${fmt$(LAW.niit[y.filing])} of income`,fmt$(tx.niit));
 if(tx.state>0)rows+=hR(`${st.name}${st.retireExempt?' <i>(gains only; IRA money and Social Security aren’t taxed)</i>':''}`,fmt$(tx.state));
 rows+=hR('Tax this year',fmt$(tx.total),'tot');
 const a=hI('Tax this year',fmtK(tx.total),`Under “${s.name}”: ${s.short}`,rows,untaxed>0?`Also drawn and not taxed: ${fmt$(untaxed)} from Roth, the cost basis of what was sold, and annuity principal.`:'');
 const b=hI('Share of income to tax',pctS(gross>0?tx.total/gross:0),'',hR('Tax this year',fmt$(tx.total))+hR('Divided by everything drawn to spend: Social Security, pension, IRA, sales, annuity and Roth','÷ '+fmt$(gross))+hR('Share of income to tax',pctS(gross>0?tx.total/gross:0),'tot'),'Roth conversions aren’t counted as money drawn, since they stay invested.');
 const base=k==='bc'?S1.res.bl:k==='fc'?S1.res.tf:null;let c;
 if(base&&f.conv>1){const bn=STRATS.find(x=>x.k===(k==='bc'?'bl':'tf')).name,extra=tx.total-base.year0.tax.total;
  c=hI('Cost to move each $1',Math.round(extra/f.conv*100)+'¢','',hR('Tax this year, with the conversion',fmt$(tx.total))+hR(`Tax under “${bn},” the same year without converting`,neg(base.year0.tax.total))+hR('Extra tax from converting',fmt$(extra),'sub')+hR(`Divided by the ${fmt$(f.conv)} moved to Roth`,'÷ '+fmt$(f.conv))+hR('Cost to move each $1',Math.round(extra/f.conv*100)+'¢','tot'),
   `Left in the IRA instead, that dollar is taxed at your heirs’ rate, ${pctS(p.heirRate)}, or at yours when you take it out.`);}
 else c=hI('Cost to move each $1','–','This strategy doesn’t convert. “Blended + convert” and “Full convert” show the cost of each dollar moved to Roth.');
 return {t:'This year’s tax',h:a+b+c+howSrc(p)};}
function howD1Ahead(){const p=S1.p,k=S1.strat,r=S1.res[k],s=STRATS.find(x=>x.k===k),lg=r.legacy,h=p.heirRate;
 const a=hI('Lifetime tax',fmtK(r.lifeTax),'',hUL([`Every year repeats “${s.name}”: ${s.short}`,`Balances grow ${growTxt(p)} (${pctS(p.growth)} growth, ${pctS(p.infl)} inflation), so every figure is in today’s dollars. Lifetime tax adds up each year’s tax.`,
  'Required withdrawals start at 73, or 75 for anyone born in 1960 or later, using the IRS Uniform Lifetime Table.',
  p.married?`The plan runs to ages ${p.leA} and ${p.leB}. After the first death, the survivor files single, keeps the larger Social Security benefit and spends ${Math.round(p.survPct*100)}% as much.`:`The plan runs to age ${p.leA}.`,
  'Tax on Roth conversions is paid from the taxable account.']));
 const b=hI('To heirs, after their tax',fmtK(lg.total),'What’s left when the plan ends, after your heirs’ tax.',
  hR('Taxable account: the step-up in basis wipes out the gain',fmt$(lg.taxable))+hR('Roth: passes whole',fmt$(lg.roth))
  +hR(`IRA of ${fmt$(lg.iraGross)}, less your heirs’ ${pctS(h)}`,fmt$(lg.ira))+(lg.annGross>0?hR(`Annuity of ${fmt$(lg.annGross)}, its gain taxed at ${pctS(h)}`,fmt$(lg.annuity)):'')
  +hR('To heirs, after their tax',fmt$(lg.total),'tot'));
 return {t:'The years ahead',h:a+b+howSrc(p)};}
function howD1Heirs(){const p=S1.p,h=p.heirRate,ab=p.annBasisPct;
 return {t:'What heirs keep',h:hI('Per $1 left to your children','',`Your heirs’ rate (${pctS(h)}) is your estimate of the bracket they’ll be in.`,
  hR('Taxable account: the step-up in basis wipes out the gain','$1.00')+hR('Roth: comes out tax-free','$1.00')+hR(`IRA: $1 less your heirs’ ${pctS(h)}`,'$'+(1-h).toFixed(2))
  +hR(`Annuity: the ${Math.round(ab*100)}% that’s principal passes whole; the gain is taxed at ${pctS(h)}`,'$'+(ab+(1-ab)*(1-h)).toFixed(2)),
  'An inherited IRA generally has to be emptied within 10 years, often during your heirs’ peak earning years. Annuity gains get no step-up.')
  +hI('Per $1 left to charity','$1.00','A charity pays no income tax, so every bucket is worth a full dollar to it. The IRA is worth the least to your children, which makes it the natural bucket to give.')+howSrc(p)};}
function howGen(door){const o=door==='d1'?S1.p:S2.q;
 return {t:'Assumptions behind every screen',h:hUL([`Every amount is in today’s dollars: ${pctS(o.growth)} growth and ${pctS(o.infl)} inflation, or ${growTxt(o)}. Tax brackets and deductions are assumed to rise with inflation.`,
  'Federal tax uses the ordinary brackets, with long-term gains stacked on top at 0, 15 or 20%, the 3.8% net investment income tax, and the rules for how much Social Security is taxed. Thresholds set in law and not raised for inflation shrink a little each year in today’s dollars.',
  'Uses the standard deduction, not itemized deductions.',
  door==='d1'?'The extra $6,000 deduction for each person 65 and over applies through 2028 under current law, and phases out at higher incomes.':'Taxable savings grow 0.6% a year slower than the other buckets, for the tax on dividends and interest.',
  door==='d1'?'Medicare premium surcharges (IRMAA) are a note to consider, not part of the math.':'',o.st.note])+howSrc(o)};}

const HOW_T={'d2-stand':howD2Stand,'d2-rate':howD2Rate,'d2-sweet':howD2Sweet,'d2-path':howD2Path,'d2-prio':howD2Prio,'d2-ways':howD2Ways,
 'd1-flow':howD1Flow,'d1-ahead':howD1Ahead,'d1-heirs':howD1Heirs,'d1-gen':()=>howGen('d1'),'d2-gen':()=>howGen('d2')};
const HOW_TABS={'d2-prio':['d2-prio','d2-ways'],'d2-ways':['d2-prio','d2-ways']},HOW_TL={'d2-prio':'How it’s figured','d2-ways':'Ways to save'};
function howSlideTopic(){const sl=PV.slides[PV.i],t=PV.door+'-'+(sl?sl.id:'');return HOW_T[t]?t:PV.door+'-gen';}
function howRender(){const o=HOW_T[HOW.topic]();$('#howT').textContent=o.t;const tabs=HOW_TABS[HOW.topic],tb=$('#howTabs');tb.hidden=!tabs;
 tb.innerHTML=tabs?tabs.map(t=>`<button type="button" data-t="${t}" aria-pressed="${t===HOW.topic}">${HOW_TL[t]}</button>`).join(''):'';
 const body=$('#howBody'),keep=body.scrollTop,same=body.dataset.t===HOW.topic;body.innerHTML=o.h;body.dataset.t=HOW.topic;body.scrollTop=same?keep:0;}
function howPlace(){howEl.classList.toggle('inpv',PV.on);howLayout();if(PV.on){const top=pvEl.querySelector('.pv-top').getBoundingClientRect().bottom,bar=pvEl.querySelector('.pv-bar').getBoundingClientRect().top;howEl.style.top=top+'px';howEl.style.bottom=Math.max(0,innerHeight-bar+8)+'px';}else{howEl.style.top='';howEl.style.bottom='';}}
/* In the presentation the slide moves left of the drawer when at least 1150px is left for it; in a narrower window
   (1366 wide, or zoomed in) the drawer sits over the slide instead, so wide charts aren't squeezed. */
function howLayout(){const want=PV.on&&HOW.open&&innerWidth-howEl.offsetWidth>=1150;if(pvEl.classList.contains('howon')===want)return false;
 pvEl.classList.toggle('howon',want);if(PV.on){pvFit();pvGrow();pvOverflow();}return true;}
function howOpen(topic){HOW.topic=topic&&HOW_T[topic]?topic:PV.on?howSlideTopic():'d2-gen';HOW.open=true;howEl.classList.toggle('inpv',PV.on);howRender();howPlace();
 howEl.classList.add('on');howEl.setAttribute('aria-hidden','false');pvHowBtn.setAttribute('aria-pressed','true');
 if(pvEl.classList.contains('howon')){const s=pvView.querySelector('.pv-slide.on');if(s&&!RM)s.animate([{opacity:.4},{opacity:1}],{duration:320,easing:'ease-out'});}
 howEl.focus({preventScroll:true});}
function howClose(){if(!HOW.open)return;HOW.open=false;howEl.classList.remove('on');howEl.setAttribute('aria-hidden','true');pvHowBtn.setAttribute('aria-pressed','false');
 if(pvEl.classList.contains('howon')){pvEl.classList.remove('howon');if(PV.on){pvFit();pvGrow();pvOverflow();pvView.focus({preventScroll:true});}}}
function howToggle(topic){if(HOW.open&&(!topic||topic===HOW.topic))howClose();else howOpen(topic);}
/* keeps an open drawer current: follows the slide in the presentation, and redraws after any input change */
function howSync(){if(!HOW||!HOW.open)return;if(PV.on){const t=howSlideTopic(),tabs=HOW_TABS[t];if(!(t===HOW.topic||(tabs&&tabs.includes(HOW.topic))))HOW.topic=t;}howRender();howPlace();}
howEl.querySelector('.how-x').onclick=howClose;
$('#howTabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;HOW.topic=b.dataset.t;howRender();});
pvHowBtn.onclick=()=>howToggle();
const HOW_IC='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/></svg>';
$$('.how-link').forEach(b=>{b.insertAdjacentHTML('afterbegin',HOW_IC);b.addEventListener('click',()=>howOpen(b.dataset.how));});
window.addEventListener('resize',()=>{if(HOW.open)howPlace();});

document.addEventListener('keydown',e=>{const t=e.target,k=e.key,mod=e.metaKey||e.ctrlKey||e.altKey;
 const field=t&&t.closest?t.closest('input:not([type=range]),select,textarea'):null;
 if(!PV.on){if(HOW.open&&k==='Escape'&&!field){e.preventDefault();howClose();return;}if(!field&&!mod&&(k==='p'||k==='P')){e.preventDefault();pvEnter(0);}return;}
 if(field){if(k==='Escape'&&!t.classList.contains('pv-tin')){e.preventDefault();if(t.closest('#pvPop')){pvPopClose();pvChip.focus();}else t.blur();}return;}
 if(t&&t.type==='range'&&k.startsWith('Arrow'))return;
 if(k==='Escape'){e.preventDefault();if(!pvPop.hidden)pvPopClose();else if(HOW.open)howClose();else pvExit();return;}
 if(k==='ArrowRight'||k==='PageDown'||(k===' '&&!(t.closest&&t.closest('button')))){e.preventDefault();pvNext();}
 else if(k==='ArrowLeft'||k==='PageUp'){e.preventDefault();pvPrev();}
 else if(k==='Home'){e.preventDefault();pvGo(0,-1);}else if(k==='End'){e.preventDefault();pvGo(PV.slides.length-1,1);}
 else if(!mod&&(k==='n'||k==='N'))pvEl.querySelector('#pvNotesBtn').click();
 else if(!mod&&(k==='h'||k==='H'))howToggle();
 else if(!mod&&(k==='f'||k==='F'))pvEl.querySelector('#pvFull').click();
 else if(!mod&&(k==='a'||k==='A'))pvAll();},true);
pvView.addEventListener('scroll',pvOverflow,{passive:true});
pvEl.querySelector('#pvDown').onclick=()=>pvView.scrollBy({top:pvView.clientHeight*.7,behavior:RM?'auto':'smooth'});
let pvTx=0,pvTy=0,pvTskip=false;
pvView.addEventListener('touchstart',e=>{const p=e.touches[0];pvTx=p.clientX;pvTy=p.clientY;pvTskip=!!e.target.closest('input,select,svg');},{passive:true});
pvView.addEventListener('touchend',e=>{if(pvTskip)return;const p=e.changedTouches[0],dx=p.clientX-pvTx,dy=p.clientY-pvTy;if(Math.abs(dx)>70&&Math.abs(dy)<60)(dx<0?pvNext:pvPrev)();},{passive:true});
window.addEventListener('resize',()=>{if(!PV.on)return;pvFit();pvGrow();pvOverflow();const sl=PV.slides[PV.i];if(sl.id==='open')thread(sl.el.querySelector('.pv-chain'));if(sl.id==='next')thread(sl.el.querySelector('.pv-steps'));});

/* init */
toggleSpouse();toggle2();placePill();
/* pull the published figures; if a year is new or was checked more recently, redraw with it */
const FIG_PICKED={};['f1Year','f2Year'].forEach(id=>$('#'+id).addEventListener('click',e=>{if(e.target.closest('button'))FIG_PICKED[id]=true;}));
function figApply(){const list=Object.keys(TAX).map(Number).sort((a,b)=>a-b);TY_LIST.splice(0,TY_LIST.length,...list);
 const def=list.includes(TY_NOW)?TY_NOW:(TY_NOW<list[0]?list[0]:list[list.length-1]);
 ['f1Year','f2Year'].forEach(id=>{const cur=+segV(id),pick=FIG_PICKED[id]&&list.includes(cur)?cur:def;$('#'+id).innerHTML=list.map(y=>`<button type="button" data-v="${y}" aria-pressed="${y===pick}">${y}</button>`).join('');});
 renderAll1('static');if($('#d2').classList.contains('on'))render2(false);else{S2.q=readQ();S2.z=sweetSpot(S2.q);}}
async function figPull(){for(const u of FIG_URLS){try{const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),8000);
  const r=await fetch(u+'?d='+new Date().toISOString().slice(0,10),{signal:ac.signal,cache:'no-store'});clearTimeout(tm);
  if(!r.ok)continue;const f=await r.json();if(!f||f.schema!==1)continue;
  try{localStorage.setItem(FIG_KEY,JSON.stringify(f));}catch(e){}
  if(figMerge(f))figApply();return;}catch(e){}}}
document.fonts&&document.fonts.ready.then(placePill);
compute1();S2.q=readQ();S2.z=sweetSpot(S2.q);
renderAll1('static');
figPull();
})();
