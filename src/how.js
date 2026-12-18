/* ===================== How it's figured, for each door =====================
   Where each figure comes from, with the household's own numbers plugged in. The worked explanations are
   carried over from the earlier version; they read the current household through the small adapters below. */
const fmtK = money, pctS = pct, fmt$ = usd, fmtMil = v => '$' + (v / 1e6).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' million';
const S1 = { get p() { return P; }, get res() { return R1; }, get strat() { return ST.plan; } };
const S2 = { get q() { return Q; }, get z() { return Z; }, get rt() { return route(Z, Q); }, get paths() { return paths(); } };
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

/* the tab: topics down the side, the working on the right */
const HOW_TOPICS = { d1: [['d1-flow', 'This year'], ['d1-ahead', 'Years ahead'], ['d1-heirs', 'What heirs keep'], ['d1-gen', 'Assumptions']],
  d2: [['d2-stand', 'Where you stand'], ['d2-rate', 'Rate in, rate out'], ['d2-sweet', 'The sweet spot'], ['d2-path', 'Saving path'], ['d2-prio', 'Your priorities'], ['d2-ways', 'Ways to save'], ['d2-gen', 'Assumptions']] };
const HOW_FROM = { d1y: 'd1-flow', d1a: 'd1-ahead', d1h: 'd1-heirs', d2s: 'd2-stand', d2r: 'd2-rate', d2p: 'd2-path', d2w: 'd2-prio' };
const HW = { d1: 'd1-flow', d2: 'd2-stand' };
function figTable(door) {
  const ty = ST.ty, Y = TAX[ty], f = door === 'd1' ? (P.married ? 'MFJ' : 'S') : Q.filing, T2 = Y[f], fl = f === 'MFJ' ? 'married filing jointly' : 'single';
  const brs = RATES.map((rt, i) => [pct(rt), i < T2.br.length ? `${usd(i ? T2.br[i - 1] : 0)} to ${usd(T2.br[i])}` : `over ${usd(T2.br[i - 1])}`]);
  return `<section class="how-i"><div class="how-k"><h3>The ${ty} figures used here (${fl})</h3></div>${hT(['Bracket', 'Taxable income'], brs)}<div class="how-m">${hR('Standard deduction', usd(T2.std))}${hR('Added at 65, a person', usd(T2.add))}${hR('Gains taxed at 0% up to', usd(T2.cg0))}${hR('Gains taxed at 15% up to', usd(T2.cg15))}${hR('3.8% investment income tax starts above', usd(LAW.niit[f]) + ' (set in law, not indexed)')}${door === 'd2' ? hR('401(k) limit, a person', usd(Y.k401)) + hR('Catch-up from 50 · at 60 to 63', usd(Y.catchup) + ' · ' + usd(Y.superCatch)) + hR('IRA limit, a person', usd(Y.ira)) + hR('HSA, self · family', usd(Y.hsa.self) + ' · ' + usd(Y.hsa.fam)) : hR('Medicare surcharges start above', usd(Y.irmaa[f])) + hR('Gifts straight from an IRA, a year', usd(Y.qcd))}</div><p class="how-n">Sources: ${Y.source}. Last checked ${fmtDate(Y.lastVerified)}. The page looks for newer figures each time it opens.</p></section>`;
}
['d1', 'd2'].forEach(door => {
  const o = screen(door, {
    name: 'How it’s figured', id: door + 'f', panel: false,
    page: `<div class="head"><div><p class="eyebrow">How it’s figured</p><h2 id="${door}fTitle"></h2></div></div>
      <div class="how-wrap"><nav class="how-nav" id="${door}fNav" aria-label="Topics"></nav><article class="how-body" id="${door}fBody"></article></div>
      <p class="foot">${door === 'd1' ? 'Simplified on purpose: one flat state rate, the standard deduction, steady growth. Review any decision with your advisor team, your CPA and your estate attorney.' : 'Simplified on purpose: one flat state rate, the standard deduction, steady growth. Review any decision with your advisor team and your CPA.'} · <span class="legal"></span></p>`,
    render() {
      if (ST.from && HOW_FROM[ST.from] && HOW_FROM[ST.from].startsWith(door)) { HW[door] = HOW_FROM[ST.from]; ST.from = null; }
      const t = HW[door], r = HOW_T[t]();
      $(`#${door}fTitle`).innerHTML = r.t;
      $(`#${door}fNav`).innerHTML = HOW_TOPICS[door].map(([k2, n]) => `<button data-t="${k2}" aria-current="${k2 === t}">${n}</button>`).join('');
      $$(`#${door}fNav button`).forEach(b => b.onclick = () => { HW[door] = b.dataset.t; o.render(); $(`#${door}fBody`).scrollTop = 0; o.el.querySelector('.page').scrollTop = 0; });
      $(`#${door}fBody`).innerHTML = r.h + (t.endsWith('-gen') ? figTable(door) : '');
      o.el.querySelector('.legal').textContent = LEGAL;
    }
  });
});
