/* ===================== YEARLY FIGURES =====================
   Every figure that changes from year to year lives in TAX, keyed by tax year. Each year carries
   its source and the date it was last checked against that source; the page shows both.
   Keep past years. Add the next year when the IRS publishes it (usually October or November).
   This block is meant to move into a shared figures file later, so keep it self-contained.
   br: tops of the 10%, 12%, 22%, 24%, 32% and 35% brackets (taxable income; 37% above).
   std: standard deduction. add: extra deduction per person at 65+. cg0/cg15: where the 0% and 15% gains rates end.
   senior: the 2025–2028 deduction for people 65+ (amount per person, phase-out rate, phase-out start).
   irmaa: where Medicare's first surcharge starts, on income from irmaaBase.
   k401/catchup/superCatch: 401(k) deferral, 50+ catch-up, 60–63 catch-up. rothCatch: wages above which catch-ups go Roth.
   ira: IRA contribution limit. qcd: qualified charitable distribution limit per person.
   estate: federal exemption per person; IL: Illinois exemption per person (not portable).
   dc: most a defined-contribution plan can take in per person per employer, §415(c) (catch-ups on top).
   iraCatch: IRA catch-up at 50+. iraDed: income range where a traditional IRA deduction phases out when covered
   by a workplace plan (S, MFJ), and for a spouse who isn't covered but whose spouse is (sp).
   hsa: HSA limits for self-only and family coverage, and the 55+ catch-up (set in law, not indexed).
   rothIra: income range where a direct Roth IRA contribution phases out (S, MFJ). */
const TAX={
 2026:{source:'IRS Rev. Proc. 2025-32, Notice 2025-67 and Rev. Proc. 2025-19 (HSA); CMS 2026 Medicare premium fact sheet; senior deduction from P.L. 119-21; Illinois from 35 ILCS 405',lastVerified:'2026-12-14',
  MFJ:{br:[24800,100800,211400,403550,512450,768700],std:32200,add:1650,cg0:98900,cg15:613700},
  S:{br:[12400,50400,105700,201775,256225,640600],std:16100,add:2050,cg0:49450,cg15:545500},
  senior:{amt:6000,phase:.06,thr:{MFJ:150000,S:75000}},
  irmaa:{MFJ:218000,S:109000},irmaaBase:2024,
  k401:24500,catchup:8000,superCatch:11250,rothCatch:150000,ira:7500,qcd:111000,
  dc:72000,iraCatch:1100,iraDed:{S:[81000,91000],MFJ:[129000,149000],sp:[242000,252000]},rothIra:{S:[153000,168000],MFJ:[242000,252000]},hsa:{self:4400,fam:8750,catch:1000},
  estate:{fed:15000000,IL:4000000}},
 2027:{source:'IRS Rev. Proc. 2026-35, Notice 2026-66 and Rev. Proc. 2026-24 (HSA); CMS 2027 Medicare premium fact sheet; senior deduction from P.L. 119-21; Illinois from 35 ILCS 405',lastVerified:'2026-12-14',
  MFJ:{br:[25600,104050,218250,416650,529100,793650],std:33200,add:1700,cg0:102100,cg15:633600},
  S:{br:[12800,52025,109125,208325,264550,661375],std:16600,add:2100,cg0:51050,cg15:563200},
  senior:{amt:6000,phase:.06,thr:{MFJ:150000,S:75000}},
  irmaa:{MFJ:224000,S:112000},irmaaBase:2025,
  k401:25500,catchup:8500,superCatch:11750,rothCatch:155000,ira:7500,qcd:114000,
  dc:75000,iraCatch:1100,iraDed:{S:[83000,93000],MFJ:[133000,153000],sp:[250000,260000]},rothIra:{S:[158000,173000],MFJ:[250000,260000]},hsa:{self:4500,fam:9000,catch:1000},
  estate:{fed:15480000,IL:4000000}}
};
/* Set in law and not indexed, so they shrink in today's dollars over time. */
const LAW={niit:{rate:.038,MFJ:250000,S:200000},ss:{MFJ:[32000,44000],S:[25000,34000]},seniorYears:[2025,2028]};
/* =========================================================== */

/* ===== Tax + projection engine (real, today's-dollar terms) ===== */
const RATES=[.10,.12,.22,.24,.32,.35,.37];
const STATES={
 IL:{name:'Illinois',ord:.0495,cg:.0495,retireExempt:true,deferDeduct:true,note:'Illinois leaves IRA withdrawals, Roth conversions and Social Security untaxed, but taxes capital gains at 4.95%.'},
 PA:{name:'Pennsylvania',ord:.0307,cg:.0307,retireExempt:true,deferDeduct:false,note:'Pennsylvania leaves retirement withdrawals and conversions after 59½ untaxed, taxes gains at 3.07%, and gives no state deduction for 401(k) deferrals.'},
 WI:{name:'Wisconsin',ord:.065,cg:.065*.7,retireExempt:false,deferDeduct:true,note:'Wisconsin taxes IRA withdrawals and conversions (about 6.5% blended here) and 70% of long-term gains; Social Security is exempt.'},
 FL:{name:'Florida',ord:0,cg:0,retireExempt:true,deferDeduct:true,note:'Florida has no state income tax, so only federal tax moves.'},
 OT:{name:'Other state',ord:.05,cg:.05,retireExempt:false,deferDeduct:true,note:'Custom state: one flat rate, with your choice on whether retirement withdrawals are taxed.'}
};
const ULT={72:27.4,73:26.5,74:25.5,75:24.6,76:23.7,77:22.9,78:22.0,79:21.1,80:20.2,81:19.4,82:18.5,83:17.7,84:16.8,85:16.0,86:15.2,87:14.4,88:13.7,89:12.9,90:12.2,91:11.5,92:10.8,93:10.1,94:9.5,95:8.9,96:8.4,97:7.8,98:7.3,99:6.8,100:6.4,101:6.0,102:5.6,103:5.2,104:4.9,105:4.6};
const divisor=a=>ULT[Math.min(105,Math.max(72,a))];
const rmdStartAge=by=>by>=1960?75:73;

function bracketTax(ti,br){let t=0,lo=0;for(let i=0;i<=br.length;i++){const hi=i<br.length?br[i]:Infinity;if(ti>lo)t+=(Math.min(ti,hi)-lo)*RATES[i];lo=hi;}return t;}
function marginalRate(ti,br){for(let i=0;i<br.length;i++)if(ti<br[i])return RATES[i];return RATES[RATES.length-1];}
const ov=(a,b,lo,hi)=>Math.max(0,Math.min(b,hi)-Math.max(a,lo));

function ssTaxable(ss,other,filing,defl){
 if(ss<=0)return 0;
 const b1=LAW.ss[filing][0]/defl,b2=LAW.ss[filing][1]/defl;
 const prov=other+.5*ss;
 if(prov<=b1)return 0;
 if(prov<=b2)return Math.min(.5*ss,.5*(prov-b1));
 return Math.min(.85*ss,.85*(prov-b2)+Math.min(.5*ss,.5*(b2-b1)));
}

/* f: {wages,pension,ira,conv,annGain,gains,ss}; c: {ty,filing,n65,defl,seniorOK,st} */
function calcTax(f,c){
 const Y=TAX[c.ty],T=Y[c.filing],st=c.st;
 const wages=f.wages||0,pension=f.pension||0,ira=f.ira||0,conv=f.conv||0,annGain=f.annGain||0,gains=f.gains||0,ss=f.ss||0;
 const ordNonSS=wages+pension+ira+conv+annGain;
 const ssT=ssTaxable(ss,ordNonSS+gains,c.filing,c.defl);
 const agi=ordNonSS+ssT+gains;
 let ded=T.std+T.add*(c.n65||0);
 if(c.seniorOK&&c.n65>0&&Y.senior){const sd=Y.senior,thr=sd.thr[c.filing]/c.defl;ded+=c.n65*Math.max(0,sd.amt/c.defl-sd.phase*Math.max(0,agi-thr));}
 const ordInc=ordNonSS+ssT;
 const ordTaxable=Math.max(0,ordInc-ded);
 const taxableInc=Math.max(0,agi-ded);
 const cgTaxable=taxableInc-ordTaxable;
 const fedOrd=bracketTax(ordTaxable,T.br);
 const a=ordTaxable,b=ordTaxable+cgTaxable;
 const cgTax=.15*ov(a,b,T.cg0,T.cg15)+.20*ov(a,b,T.cg15,Infinity);
 const niit=LAW.niit.rate*Math.max(0,Math.min(gains,agi-LAW.niit[c.filing]/c.defl));
 let stTax=gains*st.cg;
 if(!st.retireExempt)stTax+=(ira+conv+pension)*st.ord;
 stTax+=annGain*st.ord+wages*st.ord;
 return {fed:fedOrd+cgTax,fedOrd,cgTax,niit,state:stTax,total:fedOrd+cgTax+niit+stTax,agi,magi:agi,ordTaxable,taxableInc,ssT,ded,
   marginal:marginalRate(ordTaxable,T.br),cgRate:(b>T.cg15?.20:(b>T.cg0?.15:0))};
}
/* gross ordinary income that sits at the top of bracket idx (for drawing the glass) */
function bracketTops(c,ded){const T=TAX[c.ty][c.filing];return T.br.map(x=>x+ded);}

function bisect(fn,lo,hi,it=48){for(let i=0;i<it;i++){const m=(lo+hi)/2;if(fn(m))lo=m;else hi=m;}return lo;}

/* ---------- Door 1: multi-year simulation ---------- */
const STRATS=[
 {k:'tf',name:'Taxable first',short:'Spend taxable money first; leave the IRA alone.'},
 {k:'bl',name:'Blended to need',short:'IRA covers spending up to your line; taxable covers the rest.'},
 {k:'bc',name:'Blended + convert',short:'Same spending, then convert what’s left below your line.'},
 {k:'fc',name:'Full convert',short:'Convert up to your line every year; live on taxable.'}
];

function simulate(p,strat){
 const st=p.st;const r=(1+p.growth)/(1+p.infl)-1;
 let V=p.taxable,B=p.taxable*p.basisPct,I=p.ira,R=p.roth,A=p.annuity,Ab=p.annuity*p.annBasisPct;
 const years=[];let lifeTax=0,peak=0,year0=null,shortfall=false,firstDeathAge=null,lifeConv=0;
 const married=p.married;
 for(let t=0;t<80;t++){
  const aA=p.ageA+t,aB=p.ageB+t;
  const aliveA=aA<=p.leA,aliveB=married&&aB<=p.leB;
  if(!aliveA&&!aliveB)break;
  const filing=(aliveA&&aliveB)?'MFJ':'S';
  if(married&&filing==='S'&&firstDeathAge===null)firstDeathAge=aA;
  const defl=Math.pow(1+p.infl,t);
  const n65=(aliveA&&aA>=65?1:0)+(aliveB&&aB>=65?1:0);
  const c={ty:p.ty,filing,n65,defl,seniorOK:(p.ty+t)<=LAW.seniorYears[1],st};
  const ssA=aliveA&&aA>=p.ssStartA?p.ssA:0,ssB=aliveB&&aB>=p.ssStartB?p.ssB:0;
  let ss=(aliveA&&aliveB)?ssA+ssB:Math.max(aA>=p.ssStartA?p.ssA:0,married&&aB>=p.ssStartB?p.ssB:0);
  if(!married)ss=ssA;
  let need=(filing==='MFJ'||!married)?p.need:p.need*p.survPct;
  if(t===0)need+=p.purchase;
  const ownerAge=aliveA&&aliveB?Math.max(aA,aB):(aliveA?aA:aB);
  const by=p.ty-(aliveA?p.ageA:p.ageB);
  const rmd=(ownerAge>=rmdStartAge(by)&&I>0)?I/divisor(ownerAge):0;
  const T=TAX[p.ty][filing];
  const tIdx=RATES.indexOf(p.target);
  const top=T.br[Math.min(tIdx,T.br.length-1)];
  const gf=()=>V>0?Math.max(0,1-B/V):0;
  const f={ss,pension:p.pension,ira:0,conv:0,annGain:0,annBasis:0,gains:0,sale:0,roth:0};
  const tax=()=>calcTax(f,c);
  const net=()=>f.ss+f.pension+f.ira+f.sale+f.annGain+f.annBasis+f.roth-calcTax(f,c).total;
  const room=()=>{const left=I-f.ira-f.conv;if(left<=0)return 0;const base=calcTax(f,c);if(base.ordTaxable>=top)return 0;
    return bisect(x=>{f.ira+=x;const o=calcTax(f,c).ordTaxable;f.ira-=x;return o<=top;},0,Math.min(left,top*3+1e5));};
  const src={
   taxable:{cap:()=>Math.max(0,V-f.sale),add:a=>{f.gains+=a*gf();f.sale+=a;},sub:a=>{f.sale-=a;f.gains-=a*gf();}},
   ira:{cap:()=>Math.max(0,I-f.ira-f.conv),add:a=>{f.ira+=a;},sub:a=>{f.ira-=a;}},
   iraTo:{cap:()=>room(),add:a=>{f.ira+=a;},sub:a=>{f.ira-=a;}},
   annuity:{cap:()=>Math.max(0,A-f.annGain-f.annBasis),add:a=>{const g=Math.max(0,Math.min(a,(A-Ab)-f.annGain));f.annGain+=g;f.annBasis+=a-g;},sub:a=>{const b=Math.min(a,f.annBasis);f.annBasis-=b;f.annGain-=a-b;}},
   roth:{cap:()=>Math.max(0,R-f.roth),add:a=>{f.roth+=a;},sub:a=>{f.roth-=a;}}
  };
  const fund=(order,goal)=>{for(const k of order){if(net()>=goal-0.5)return true;const s=src[k];const cap=s.cap();if(cap<=0)continue;
     s.add(cap);if(net()<goal){continue;}s.sub(cap);
     const a=bisect(x=>{s.add(x);const n=net();s.sub(x);return n<goal;},0,cap);s.add(Math.min(cap,a+0.5));return true;}
   return net()>=goal-1;};
  f.ira=Math.min(rmd,I);
  if(t===0&&p.purchase>0&&(p.purchaseSrc==='roth'||p.purchaseSrc==='taxable')){const s=src[p.purchaseSrc];s.add(Math.min(s.cap(),p.purchase));}
  let ok=true;
  const conv=()=>{const x=room()*p.appetite;f.conv+=Math.max(0,Math.min(x,I-f.ira-f.conv));};
  if(strat==='tf'){ok=fund(['taxable','ira','annuity','roth'],need);}
  else if(strat==='bl'){ok=fund(['iraTo','taxable','ira','annuity','roth'],need);}
  else if(strat==='bc'){ok=fund(['iraTo','taxable','ira','annuity','roth'],need);
    if(V-f.sale>0){conv();ok=fund(['taxable','ira','annuity','roth'],need);
      const o=tax().ordTaxable;if(o>top+1&&f.conv>0){f.conv=Math.max(0,f.conv-(o-top));
        const n=net();if(n>need+1){/*trim the sale back*/const s=src.taxable;const a=bisect(x=>{s.sub(x);const nn=net();s.add(x);return nn>=need;},0,f.sale);s.sub(a);} }}}
  else if(strat==='fc'){if(V>0)conv();ok=fund(['taxable','iraTo','ira','annuity','roth'],need);}
  if(!ok)shortfall=true;
  const tx=tax();
  const excess=Math.max(0,net()-need);
  const yr={t,ageA:aA,ageB:aB,filing,need,ss,rmd:Math.min(rmd,I),flows:{...f},tax:tx,top,startBal:{V,B,I,R,A,Ab},excess,ded:tx.ded,brTops:T.br.map(x=>x+tx.ded)};
  if(t===0)year0=yr;
  lifeTax+=tx.total;peak=Math.max(peak,tx.marginal);lifeConv+=f.conv;
  /* move money */
  const saleBasis=V>0?f.sale*(B/V):0;V-=f.sale;B-=saleBasis;
  I-=f.ira+f.conv;R+=f.conv-f.roth;
  A-=f.annGain+f.annBasis;Ab-=f.annBasis;
  V+=excess;B+=excess;
  if(V<1){V=0;B=0;}if(I<1)I=0;if(R<1)R=0;if(A<1){A=0;Ab=0;}
  yr.endBal={V,I,R,A};
  V*=1+r;I*=1+r;R*=1+r;A*=1+r;
  yr.growBal={V,I,R,A};
  years.push(yr);
 }
 const h=p.heirRate;
 const legacy={taxable:V,roth:R,ira:I*(1-h),annuity:A-Math.max(0,A-Ab)*h,iraGross:I,annGross:A};
 legacy.total=legacy.taxable+legacy.roth+legacy.ira+legacy.annuity;
 legacy.heirTax=I*h+Math.max(0,A-Ab)*h;
 return {years,year0,lifeTax,peak,legacy,shortfall,firstDeathAge,lifeConv,end:{V,I,R,A}};
}

/* ---------- Door 2: the pre-tax sweet spot ---------- */
/* ===== Saving room, year by year (today's dollars; limits are treated as rising with inflation) =====
   q.wages is household pay; q.wages2 is the spouse's part of it. Anyone with pay has a workplace plan.
   Catch-ups follow each person's age in each year; saving stops for both at q.retireAge (your age). */
const phase=(m,r)=>m<=r[0]?1:m>=r[1]?0:(r[1]-m)/(r[1]-r[0]);
function people(q){const m=q.filing==='MFJ',p2=m?Math.max(0,Math.min(q.wages,q.wages2||0)):0;
 const ps=[{who:'you',age:q.age,pay:Math.max(0,q.wages-p2)}];if(m)ps.push({who:'spouse',age:q.age2!=null?q.age2:q.age,pay:p2});return ps;}
function roomYear(q,t){
 const Y=TAX[q.ty],fs=q.filing==='MFJ'?'MFJ':'S';
 const ps=people(q).map(p=>{const age=p.age+t,plan=p.pay>0,cu=!plan?0:age>=60&&age<=63?Y.superCatch:age>=50?Y.catchup:0;
  return {...p,age,plan,base:plan?Math.min(Y.k401,p.pay):0,cu:Math.max(0,Math.min(cu,p.pay-Y.k401)),cuRoth:plan&&cu>0&&p.pay>Y.rothCatch,ira:Y.ira+(age>=50?Y.iraCatch:0)};});
 const payT=ps.reduce((s,p)=>s+(p.plan?p.pay:0),0);ps.forEach(p=>{p.emp=p.plan&&payT>0?q.employer*p.pay/payT:0;});
 /* HSA: family or self-only limit, plus the 55+ catch-up for each person 55 to 64 with their own HSA; none from 65 (Medicare) */
 let hsa=0;const fam=fs==='MFJ'&&q.hsaCov!=='self';
 if(q.hsa&&ps[0].age<65){hsa=fam?Y.hsa.fam:Y.hsa.self;ps.forEach((p,i)=>{if((fam||i===0)&&p.age>=55&&p.age<65)hsa+=Y.hsa.catch;});}
 return {ps,hsa,fam,fs};}
/* One year of saving, t years from now.
   mode 'today': deferrals split as entered (catch-ups Roth where pay requires it); other savings go to taxable.
   mode 'sweet': pre-tax deferrals up to preWant, the rest Roth. Other savings then fill, in order: the HSA, IRAs
   (deductible while pre-tax is still wanted, else Roth directly or through the backdoor), after-tax 401(k) money
   headed to Roth (the mega backdoor), and taxable. q.keepTaxable leaves IRAs and the mega backdoor out. */
function saveYear(q,t,mode,preWant){
 const Y=TAX[q.ty],R=roomYear(q,t),fs=R.fs;let left=q.defMode==='max'?Infinity:Math.max(0,(q.defSet!=null?q.defSet:q.deferral)||0);
 R.ps.forEach(p=>{p.dBase=Math.min(p.base,left);left-=p.dBase;p.dCu=Math.min(p.cu,left);left-=p.dCu;});
 const D=R.ps.reduce((s,p)=>s+p.dBase+p.dCu,0),forced=R.ps.reduce((s,p)=>s+(p.cuRoth?p.dCu:0),0);
 const o={t,R,D,em:q.employer,preCap:D-forced,forced,preRoom:R.ps.reduce((s,p)=>s+p.base+(p.cuRoth?0:p.cu),0),dMax:R.ps.reduce((s,p)=>s+p.base+p.cu,0),
  pre:0,roth:0,hsa:0,iraPre:0,iraRoth:0,iraBack:0,mega:0,oth:0,magi:0};
 if(mode==='today'){o.pre=Math.min(o.preCap,D*(1-q.rothShare));o.roth=D-o.pre;o.oth=Math.max(0,q.otherSave);o.magi=Math.max(0,q.wages-o.pre);return o;}
 o.pre=Math.max(0,Math.min(o.preCap,preWant));o.roth=D-o.pre;
 let S=Math.max(0,q.otherSave);
 if(q.hsa&&R.hsa>0){o.hsa=Math.min(S,R.hsa);S-=o.hsa;}
 const magi=Math.max(0,q.wages-o.pre-o.hsa);o.magi=magi;
 if(!q.keepTaxable){
  let preLeft=Math.max(0,preWant-o.pre);const rothF=phase(magi,Y.rothIra[fs]),anyPlan=R.ps.some(x=>x.plan);
  R.ps.forEach(p=>{if(S<=0)return;let lim=Math.min(p.ira,S);
   const dedF=p.plan?phase(magi,Y.iraDed[fs]):fs==='MFJ'&&anyPlan?phase(magi,Y.iraDed.sp):1;
   const tr=Math.min(lim,preLeft,p.ira*dedF);if(tr>0){o.iraPre+=tr;S-=tr;lim-=tr;preLeft-=tr;}
   const dir=Math.min(lim,p.ira*rothF);if(dir>0){o.iraRoth+=dir;S-=dir;lim-=dir;}
   if(q.backdoor&&lim>0){o.iraBack+=lim;S-=lim;}});
  if(q.mega&&S>0){const room=R.ps.reduce((s,p)=>s+(p.plan?Math.max(0,Y.dc-p.dBase-p.emp):0),0);o.mega=Math.min(S,room);S-=o.mega;}
 }
 o.oth=S;return o;}

function sweetSpot(q){
 const st=q.st,ty=q.ty,filing=q.filing;
 const r=(1+q.growth)/(1+q.infl)-1, rT=(1+q.growth-.006)/(1+q.infl)-1;
 const n=Math.max(0,q.retireAge-q.age);
 const g=x=>Math.pow(1+r,x),AF=n>0?(g(n)-1)/r:0;
 const gT=Math.pow(1+rT,n),AFT=n>0?(gT-1)/rT:0;
 const T=TAX[ty][filing];
 /* where today's saving leads: deferrals follow each year's limits by age (or the set amount), split as entered */
 const y0=saveYear(q,0,'today'),preDef=y0.pre,rothDef=y0.roth;
 let pre=q.preBal*g(n),roth=q.rothBal*g(n);
 for(let t=0;t<n;t++){const y=t?saveYear(q,t,'today'):y0,f=g(n-1-t);pre+=(y.pre+q.employer)*f;roth+=y.roth*f;}
 const taxable=q.taxBal*gT+q.otherSave*AFT;
 /* rate in */
 const wageTI=Math.max(0,q.wages-preDef-T.std);
 const fedIn=marginalRate(wageTI,T.br);
 const stIn=st.deferDeduct?st.ord:0;
 const rateIn=fedIn+stIn;
 /* sweet spot: PV of what can come out at or below the line, retirement to plan age */
 const tIdx=RATES.indexOf(q.target),top=T.br[tIdx];
 const spouses=filing==='MFJ'?2:1;
 const qcdCap=TAX[ty].qcd*q.givers;
 let pv=0,taxPV=0,outPV=0,rows=[];
 const N=Math.max(1,q.planAge-q.retireAge+1);
 for(let k=0;k<N;k++){
  const age=q.retireAge+k;
  const c={ty,filing,n65:age>=65?spouses:0,defl:Math.pow(1+q.infl,q.retireAge-q.age+k),seniorOK:false,st};
  const ss=age>=q.ssStart?q.ss:0;
  const base={ss};
  const b0=calcTax(base,c);
  const W=b0.ordTaxable>=top?0:bisect(x=>calcTax({ss,ira:x},c).ordTaxable<=top,0,top*3+2e5);
  const t1=calcTax({ss,ira:W},c);
  const wTax=t1.total-b0.total;
  const qcd=age>=71?Math.min(q.qcd,qcdCap):0;
  const d=Math.pow(1+r,k);
  pv+=(W+qcd)/d;taxPV+=wTax/d;outPV+=(W+qcd)/d;
  rows.push({age,W,qcd,ss,wTax,rate:W>0?wTax/W:0});
 }
 const sweet=pv;
 const avgOut=outPV>0?taxPV/outPV:0;
 /* where the projected pile actually lands: level withdrawal spread over retirement */
 let annuityDue=0;for(let k=0;k<N;k++)annuityDue+=1/Math.pow(1+r,k);
 const levelW=pre/annuityDue;
 const ssLate=q.ss;const cL={ty,filing,n65:spouses,defl:Math.pow(1+q.infl,Math.max(n,q.ssStart-q.age)),seniorOK:false,st};
 const qcdLate=Math.min(q.qcd,qcdCap);
 const levelTax=calcTax({ss:ssLate,ira:Math.max(0,levelW-qcdLate)},cL);
 const outNextFed=levelTax.marginal;
 const outNext=outNextFed+(st.retireExempt?0:st.ord);
 /* required income if left alone until RMD age */
 const by=ty-q.age,rAge=rmdStartAge(by);
 const balAtRmd=pre*Math.pow(1+r,Math.max(0,rAge-q.retireAge));
 const rmd=balAtRmd/divisor(rAge);
 const rmdTax=calcTax({ss:q.ss,ira:Math.max(0,rmd-qcdLate)},cL);
 /* pace needed to land on the sweet spot */
 const gap=sweet-(q.preBal*g(n)+q.employer*AF);
 const pacePerYear=AF>0?gap/AF:Infinity;
 /* $1,000 test */
 const roth1k=1000*g(n);
 const side=1000*rateIn*gT;const sideGain=side-1000*rateIn;
 const sideNet=side-Math.max(0,sideGain)*(.15+st.cg);
 const pre1k=1000*g(n)*(1-outNext)+sideNet;
 /* life-event year */
 const cNow={ty,filing,n65:0,defl:1,seniorOK:false,st};
 const yr12=T.br[1]+T.std,yr22=T.br[2]+T.std;
 const life={amt12:yr12,tax12:calcTax({conv:yr12},cNow).total,amt22:yr22,tax22:calcTax({conv:yr22},cNow).total};
 /* det: the working behind the figures above, for the "How it's figured" drawer */
 return {pre,roth,taxable,sweet,rateIn,fedIn,stIn,avgOut,outNext,outNextFed,levelW,rmd,rmdAge:rAge,rmdBr:rmdTax.marginal,balAtRmd,pacePerYear,
   gap,roth1k,pre1k,sideNet,rows,life,n,top,annuityDue,
   det:{preDef,rothDef,wageTI,r,rT,gn:g(n),gT,AF,AFT,levelTax,qcdLate,rmdTax,side,sideGain,N}};
}

if(typeof module!=='undefined')module.exports={TAX,LAW,STATES,RATES,calcTax,simulate,sweetSpot,bracketTax,STRATS,ssTaxable,saveYear,roomYear,people,phase};
