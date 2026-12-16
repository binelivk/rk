{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const store={get(k,d){try{const v=localStorage.getItem('rk-'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('rk-'+k,JSON.stringify(v))}catch(e){}}};
const NAMES={uvod:'Uvod in ISO/OSI',fiz:'Fizična plast',pov:'Povezavna plast',omr:'Omrežna plast'};
const PAGES={uvod:'uvod/',fiz:'fizicna/',pov:'povezavna/',omr:'omrezna/'};
const col=n=>{const s=document.createElement('span');s.style.color=`var(--${n})`;s.style.display='none';document.body.appendChild(s);const c=getComputedStyle(s).color;s.remove();return c};
const D=window.RK;

/* ---------- canvas helper ---------- */
function canvasDraw(cv,h,draw){
  const paint=()=>{const w=cv.clientWidth,dpr=window.devicePixelRatio||1;cv.width=w*dpr;cv.height=h*dpr;cv.style.height=h+'px';const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);draw(c,w,h)};
  const ro=new ResizeObserver(paint);ro.observe(cv);
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',paint);
  new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  return paint;
}
function axis(c,w,y,colr){c.strokeStyle=colr;c.lineWidth=1;c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}

/* ---------- quiz ---------- */
function quiz(el){
  const key=el.dataset.quiz; let pool;
  if(key==='all') pool=Object.keys(D.quiz).flatMap(k=>D.quiz[k].map(q=>[...q,k]));
  else pool=D.quiz[key].map(q=>[...q,key]);
  const size=+el.dataset.size||pool.length;
  let qs,i,score,wrong;
  const start=list=>{qs=shuffle(list).slice(0,size);i=0;score=0;wrong=[];show()};
  const show=()=>{
    if(i>=qs.length) return end();
    const [q,opts,why,ch]=qs[i]; const order=shuffle(opts.map((o,k)=>[o,k===0]));
    el.innerHTML=`<h2>${esc(el.dataset.title||'Preveri znanje')}</h2><div class="muted" style="color:#cfe0e8">Vprašanje ${i+1} od ${qs.length}${key==='all'?' · '+NAMES[ch]:''} · pravilnih: ${score}</div><div class="bar"><i style="width:${i/qs.length*100}%"></i></div>
    <div class="q">${esc(q)}</div><div class="opts">${order.map((o,k)=>`<button data-k="${k}">${esc(o[0])}</button>`).join('')}</div><div class="why" hidden></div><div class="nav2" hidden><button class="nx">${i+1<qs.length?'Naslednje vprašanje':'Rezultat'}</button></div>`;
    $$('.opts button',el).forEach(b=>b.onclick=()=>{
      const ok=order[b.dataset.k][1];
      $$('.opts button',el).forEach((x,k)=>{x.disabled=true;if(order[k][1])x.classList.add('ok')});
      if(!ok){b.classList.add('no');wrong.push(qs[i])}else score++;
      const w=$('.why',el);w.hidden=false;w.innerHTML=(ok?'<b>Pravilno.</b> ':'<b>Ni pravilno.</b> ')+esc(why);
      $('.nav2',el).hidden=false;$('.nx',el).focus();
    });
    $('.nx',el).onclick=()=>{i++;show()};
  };
  const end=()=>{
    const pct=Math.round(score/qs.length*100);
    const best=store.get('best-'+key,0); if(pct>best) store.set('best-'+key,pct);
    const msg=pct>=90?'Odlično, to snov obvladaš.':pct>=70?'Dobro. Pri napačnih si še enkrat poglej razlago.':pct>=50?'Na pol poti. Ponovi napačna vprašanja.':'Vrni se k snovi in poskusi znova.';
    el.innerHTML=`<h2>${esc(el.dataset.title||'Preveri znanje')}</h2><div class="bar"><i style="width:100%"></i></div><div class="score">${score} / ${qs.length}</div><p style="margin-top:10px">${pct} % · ${msg}${pct>best?' Nov osebni rekord!':''}</p>
    <div class="nav2">${wrong.length?'<button class="rw">Ponovi napačne ('+wrong.length+')</button>':''}<button class="ra">Začni znova</button></div>`;
    $('.ra',el).onclick=()=>start(pool);
    const rw=$('.rw',el); if(rw){const w=wrong.slice();rw.onclick=()=>start(w)}
  };
  start(pool);
}

/* ---------- flashcards ---------- */
function cards(el){
  const keys=(el.dataset.cards==='all'?Object.keys(D.cards):el.dataset.cards.split(','));
  let deck,i,known;
  el.innerHTML=`${keys.length>1?`<div class="row" style="margin-bottom:8px"><div><label for="fcSel">Poglavje</label><select id="fcSel"><option value="all">Vsa poglavja</option>${keys.map(k=>`<option value="${k}">${NAMES[k]}</option>`).join('')}</select></div></div>`:''}
  <div class="muted fcInfo"></div><div class="fc"><div class="card" tabindex="0" role="button" aria-label="Obrni kartico"><div class="face front"></div><div class="face back"></div></div></div>
  <div class="row"><button class="ghost fPrev">Nazaj</button><button class="fFlip">Obrni</button><button class="ghost fNo">Še ne znam</button><button class="red fYes">Znam</button><button class="ghost fMix">Premešaj</button></div>`;
  const card=$('.card',el);
  const build=sel=>{deck=shuffle((sel==='all'?keys:[sel]).flatMap(k=>D.cards[k]));i=0;known=0;show()};
  const show=()=>{
    card.classList.remove('flip');
    if(!deck.length){$('.front',el).textContent='Vse kartice znaš!';$('.back',el).textContent='Premešaj in ponovi še enkrat.';$('.fcInfo',el).textContent=`Znanih: ${known}`;return}
    i=(i+deck.length)%deck.length;
    $('.front',el).textContent=deck[i][0];$('.back',el).textContent=deck[i][1];
    $('.fcInfo',el).textContent=`Kartica ${i+1} od ${deck.length} · znanih: ${known} · klikni kartico, da jo obrneš`;
  };
  const flip=()=>card.classList.toggle('flip');
  card.onclick=flip;card.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();flip()}else if(e.key==='ArrowRight'){i++;show()}else if(e.key==='ArrowLeft'){i--;show()}};
  $('.fFlip',el).onclick=flip;$('.fPrev',el).onclick=()=>{i--;show()};
  $('.fNo',el).onclick=()=>{i++;show()};
  $('.fYes',el).onclick=()=>{if(deck.length){deck.splice(i,1);known++}show()};
  $('.fMix',el).onclick=()=>build($('#fcSel',el)?.value||'all');
  const s=$('#fcSel',el); if(s) s.onchange=()=>build(s.value);
  build(keys.length>1?'all':keys[0]);
}

/* ---------- facts ---------- */
function facts(el){
  const f=el.dataset.facts; const list=shuffle(D.facts.filter(x=>f==='all'||x[2]===f)); let i=0;
  const show=()=>{const x=list[i%list.length];el.innerHTML=`<b>Ali si vedel? · ${esc(x[0])}</b>${esc(x[1])}${list.length>1?' <button class="ghost" style="min-height:36px;padding:6px 12px;margin-top:8px;display:block">Nova zanimivost</button>':''}`;const b=$('button',el);if(b)b.onclick=()=>{i++;show()}};
  show();
}

/* ---------- stepper ---------- */
function stepper(el){
  const li=$$('li',el); let k=0;
  const bar=document.createElement('div');bar.className='row';bar.innerHTML='<button class="ghost sp">Nazaj</button><button class="sn">Naslednji korak</button><button class="ghost sr">Ponastavi</button>';
  el.appendChild(bar);
  const enc=$('.encap',el);const E=[['Podatki','#2e6f8e']],H=[['TCP','#7a4fb5'],['IP','#c46a00'],['Eth','#e3120b']];
  const show=()=>{li.forEach((l,j)=>{l.classList.toggle('on',j<=k);l.classList.toggle('cur',j===k)});
    if(enc){const parts=[...H.slice(0,Math.min(k,3)).reverse(),...E];if(k>=3)parts.push(['CRC','#e3120b']);enc.innerHTML=parts.map(p=>`<span style="background:${p[1]}">${p[0]}</span>`).join('')+(k>=4?'<span style="background:#121212">→ 0101100…</span>':'')}$('.sp',el).disabled=k===0;$('.sn',el).disabled=k===li.length-1};
  $('.sp',el).onclick=()=>{k--;show()};$('.sn',el).onclick=()=>{k++;show()};$('.sr',el).onclick=()=>{k=0;show()};show();
}

/* ---------- algorithms ---------- */
const A={
  crc(d,g){const n=g.length-1;const a=(d+'0'.repeat(n)).split('');const lines=[];
    for(let i=0;i<d.length;i++){if(a[i]==='1'){const before=a.join('');for(let j=0;j<g.length;j++)a[i+j]=a[i+j]===g[j]?'0':'1';lines.push({i,before,after:a.join('')})}}
    return{rem:a.slice(-n).join(''),lines,n}},
  stuff(s){let o='',c=0,marks=[];for(const b of s){o+=b;c=b==='1'?c+1:0;if(c===5){marks.push(o.length);o+='0';c=0}}return{o,marks}},
  ones:s=>[...s].filter(c=>c==='1').length,
  hamming(d,odd){const n=(()=>{let r=0;while((1<<r)<d.length+r+1)r++;return d.length+r})();const code=Array(n+1).fill(null);let k=0;
    for(let i=1;i<=n;i++)if(i&(i-1))code[i]=+d[k++];
    const rows=[];for(let p=1;p<=n;p<<=1){const cov=[];for(let i=1;i<=n;i++)if(i&p&&i!==p)cov.push(code[i]);const o=cov.filter(x=>x).length;code[p]=odd?(o%2?0:1):(o%2?1:0);rows.push([p,cov.join(', '),o,code[p]])}
    return{code:code.slice(1).join(''),rows,n}},
  checksum(ws){let s=0,steps=[];for(const w of ws){s+=w;if(s>0xffff){steps.push('prenos → +1');s=(s&0xffff)+1}}return{sum:s,cs:(~s)&0xffff}},
  ip2n:ip=>{const p=ip.trim().split('.').map(Number);if(p.length!==4||p.some(x=>!Number.isInteger(x)||x<0||x>255))return null;return((p[0]<<24)>>>0)+(p[1]<<16)+(p[2]<<8)+p[3]},
  n2ip:n=>[n>>>24,(n>>>16)&255,(n>>>8)&255,n&255].join('.'),
  bin32:n=>[n>>>24,(n>>>16)&255,(n>>>8)&255,n&255].map(x=>x.toString(2).padStart(8,'0')).join('.'),
  mask:p=>p===0?0:(0xffffffff<<(32-p))>>>0
};
const b16=n=>n.toString(2).padStart(16,'0');
const binOk=(s,len)=>/^[01]+$/.test(s)&&(!len||s.length<=len);

/* ---------- physical layer tools ---------- */
function sine(){const cv=$('#sine');if(!cv)return;
  const draw=canvasDraw(cv,220,(c,w,h)=>{const A1=+$('#sA').value,f=+$('#sF').value,ph=+$('#sP').value;
    $('#sAv').textContent=A1;$('#sFv').textContent=f;$('#sPv').textContent=ph;
    axis(c,w,h/2,col('line'));c.strokeStyle=col('mute');c.setLineDash([4,4]);c.beginPath();c.moveTo(0,h/2);c.lineTo(w,h/2);c.stroke();c.setLineDash([]);
    c.strokeStyle=col('red');c.lineWidth=3;c.beginPath();
    for(let x=0;x<=w;x++){const t=x/w;const y=h/2-A1*(h/2-14)/5*Math.sin(2*Math.PI*f*t+ph*Math.PI/180);x?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();
    c.fillStyle=col('mute');c.font='13px Inter,sans-serif';c.fillText('t = 0 … 1 s',8,h-8)});
  ['sA','sF','sP'].forEach(id=>$('#'+id).oninput=draw);
}
function modulation(){const cv=$('#mod');if(!cv)return;
  const draw=canvasDraw(cv,330,(c,w,h)=>{let bits=($('#modBits').value.replace(/[^01]/g,'')||'0').slice(0,16);
    const rows=[['Podatki',null],['ASK',0],['FSK',1],['PSK',2]],rh=h/4,lab=52,bw=(w-lab)/bits.length;
    c.font='13px Inter,sans-serif';
    rows.forEach(([name,t],r)=>{const y0=r*rh+rh/2,amp=rh*0.36;c.fillStyle=col('mute');c.fillText(name,4,y0+4);
      c.strokeStyle=col('line');c.lineWidth=1;for(let k=0;k<=bits.length;k++){c.beginPath();c.moveTo(lab+k*bw,r*rh+6);c.lineTo(lab+k*bw,(r+1)*rh-6);c.stroke()}
      c.strokeStyle=r?col('slate'):col('red');c.lineWidth=2;c.beginPath();
      for(let x=0;x<=w-lab;x++){const k=Math.min(bits.length-1,Math.floor(x/bw)),b=bits[k]==='1',tt=x/bw;let y;
        if(t===null){y=b?y0-amp:y0+amp;if(r===0&&k<bits.length&&x>0&&Math.floor((x-1)/bw)!==k){c.lineTo(lab+x,b?y0+amp:y0-amp)}c.fillStyle=col('ink')}
        else if(t===0)y=y0-(b?amp:amp*0.25)*Math.sin(2*Math.PI*3*tt);
        else if(t===1)y=y0-amp*Math.sin(2*Math.PI*(b?5:2)*tt);
        else y=y0-amp*Math.sin(2*Math.PI*3*tt+(b?Math.PI:0));
        x?c.lineTo(lab+x,y):c.moveTo(lab+x,y)}
      c.stroke();
      if(r===0){c.fillStyle=col('ink');[...bits].forEach((b,k)=>c.fillText(b,lab+k*bw+bw/2-4,r*rh+14))}
    })});
  $('#modBits').oninput=draw;
}
function sampling(){const cv=$('#samp');if(!cv)return;
  const draw=canvasDraw(cv,240,(c,w,h)=>{const f=+$('#spF').value,fs=+$('#spFs').value;$('#spFv').textContent=f;$('#spFsv').textContent=fs;
    const y=t=>h/2-(h/2-16)*Math.sin(2*Math.PI*f*t);
    c.strokeStyle=col('line');c.lineWidth=2;c.beginPath();for(let x=0;x<=w;x++){const v=y(x/w);x?c.lineTo(x,v):c.moveTo(x,v)}c.stroke();
    const pts=[];for(let n=0;n<=fs;n++){pts.push([n/fs*w,y(n/fs)])}
    c.strokeStyle=col('red');c.lineWidth=2.5;c.beginPath();pts.forEach(([a,b],k)=>k?c.lineTo(a,b):c.moveTo(a,b));c.stroke();
    c.fillStyle=col('red');pts.forEach(([a,b])=>{c.beginPath();c.arc(a,b,4.5,0,7);c.fill()});
    const ok=fs>=2*f;const o=$('#spOut');o.className=ok?'okbox':'badbox';
    o.innerHTML=ok?`f<sub>vz</sub> = ${fs} Hz ≥ 2 · ${f} Hz = ${2*f} Hz. Nyquistov pogoj je izpolnjen, signal je mogoče rekonstruirati.`:`f<sub>vz</sub> = ${fs} Hz &lt; 2 · ${f} Hz = ${2*f} Hz. Pride do <b>prekrivanja (aliasinga)</b>: vzorci opišejo napačen, počasnejši signal.`});
  ['spF','spFs'].forEach(id=>$('#'+id).oninput=draw);
}
function physCalcs(){
  const car=$('#carBtn');if(car){const go=()=>{const df=+$('#carDf').value,fm=+$('#carFm').value;$('#carOut').innerHTML=`<div class="big">B = 2 · (${df} + ${fm}) = ${2*(df+fm)} kHz</div><div class="muted">Komponente FM signala ležijo pri f<sub>c</sub> ± n · f<sub>m</sub>; Carson upošteva tiste, ki nosijo ~98 % moči.</div>`};car.onclick=go;go()}
  const am=$('#amBtn');if(am){const go=()=>{const fc=+$('#amFc').value,fm=+$('#amFm').value;$('#amOut').innerHTML=`<div class="big">B = ${2*fm} kHz</div>Stranska pasova: ${fc-fm} kHz in ${fc+fm} kHz.`};am.onclick=go;go()}
  const ny=$('#nyBtn');if(ny){const go=()=>{const f=+$('#nyF').value,b=+$('#nyB').value,fs=2*f;$('#nyOut').innerHTML=`<div class="big">f<sub>vz</sub> ≥ ${fs} Hz</div>${2**b} kvantizacijskih ravni · bitna hitrost ${fs} · ${b} = <b>${(fs*b).toLocaleString('sl-SI')} b/s</b> (en kanal).`};ny.onclick=go;go()}
  const as=$('#asBtn');if(as){const go=()=>{const d=+$('#asD').value,p=+$('#asP').value,s=+$('#asS').value,t=1+d+p+s;$('#asOut').innerHTML=`<div class="big">${d} / ${t} = ${(d/t*100).toFixed(1).replace('.',',')} %</div>1 začetni + ${d} podatkovnih + ${p} paritetni + ${s} končni.`};as.onclick=go;go()}
}

/* ---------- link layer tools ---------- */
function linkTools(){
  const bs=$('#bsBtn');if(bs){const go=()=>{const t=$('#bsIn').value.trim().toUpperCase().split(/\s+/).filter(Boolean);const o=t.flatMap(x=>x==='DLE'?['<span class="hl">DLE</span>','DLE']:[esc(x)]);
    $('#bsOut').innerHTML=`<div class="bits"><span class="hl2">DLE STX</span> ${o.join(' ')} <span class="hl2">DLE ETX</span></div><div class="muted">Rdeče: vrinjeni DLE. Modro: okvirni znaki.</div>`};bs.onclick=go;go()}
  const bt=$('#btBtn');if(bt){const go=()=>{const s=$('#btIn').value.replace(/\s/g,'');if(!binOk(s)){$('#btOut').innerHTML='<span class="bad">Vnesi samo 0 in 1.</span>';return}
    const {o,marks}=A.stuff(s);const html=[...o].map((b,k)=>marks.includes(k)?`<span class="hl">${b}</span>`:b).join('');
    $('#btOut').innerHTML=`<div class="bits"><span class="hl2">01111110</span> ${html} <span class="hl2">01111110</span></div><div class="muted">Vrinjenih ničel: ${marks.length}. Sprejemnik po petih enicah naslednjo 0 odstrani.</div>`};bt.onclick=go;go()}
  const pa=$('#parBtn');if(pa){const go=()=>{const s=$('#parIn').value.replace(/\s/g,'');if(!binOk(s)){$('#parOut').innerHTML='<span class="bad">Vnesi samo 0 in 1.</span>';return}const n=A.ones(s);
    $('#parOut').innerHTML=`Enic: <b>${n}</b> (${n%2?'liho':'sodo'})<div class="big">soda pariteta: ${n%2} · liha pariteta: ${1-n%2}</div>`};pa.onclick=go;go()}
  const cs=$('#csBtn');if(cs){const go=()=>{const a=$('#csA').value.replace(/\s/g,''),b=$('#csB').value.replace(/\s/g,'');if(!binOk(a,16)||!binOk(b,16)){$('#csOut').innerHTML='<span class="bad">Vnesi dve 16-bitni binarni števili.</span>';return}
    const x=parseInt(a,2),y=parseInt(b,2),raw=x+y,wrap=raw>0xffff?(raw&0xffff)+1:raw,cs=(~wrap)&0xffff;
    $('#csOut').innerHTML=`<pre class="bits" style="margin:0">  ${b16(x)}
+ ${b16(y)}
= ${raw.toString(2).padStart(raw>0xffff?17:16,'0')}${raw>0xffff?`
→ prenos prištejemo: ${b16(wrap)}`:''}
→ invertiramo:       <span class="hl">${b16(cs)}</span></pre><div class="muted" style="margin-top:8px">Prejemnik: ${b16(wrap)} + ${b16(cs)} = ${b16(wrap+cs)} → ${wrap+cs===0xffff?'same enice, pravilno':'napaka'}</div>`};cs.onclick=go;go()}
  const hm=$('#hmBtn');if(hm){const go=()=>{const s=$('#hmIn').value.replace(/\s/g,'');if(!binOk(s,16)){$('#hmOut').innerHTML='<span class="bad">Vnesi do 16 bitov.</span>';return}const odd=$('#hmPar').value==='odd';const r=A.hamming(s,odd);
    const cells=[...r.code].map((b,k)=>{const p=!((k+1)&k);return `<td style="text-align:center;${p?'background:var(--red);color:#fff':''}">${b}</td>`}).join('');
    $('#hmOut').innerHTML=`<div class="scroll"><table style="width:auto"><tr>${[...r.code].map((_,k)=>`<th style="text-align:center">${k+1}</th>`).join('')}</tr><tr>${cells}</tr></table></div>
    <table class="stack"><thead><tr><th>Paritetni bit</th><th>Upoštevani podatkovni biti</th><th>Št. enic</th><th>Vrednost</th></tr></thead><tbody>${r.rows.map(x=>`<tr><td>${x[0]}</td><td class="bits">${x[1]}</td><td>${x[2]}</td><td><b>${x[3]}</b></td></tr>`).join('')}</tbody></table>
    <div class="big bits">${r.code}</div><div class="muted">${odd?'Liha':'Soda'} pariteta · rdeče so paritetni biti na mestih potenc števila 2.</div>`};hm.onclick=go;go()}
  const cr=$('#crcBtn');if(cr){const go=()=>{const d=$('#crcD').value.replace(/\s/g,''),g=$('#crcG').value.replace(/\s/g,'');
    if(!binOk(d,32)||!binOk(g,17)||g[0]!=='1'||g.length<2){$('#crcOut').innerHTML='<span class="bad">Podatek in generator morata biti binarna; generator se začne z 1.</span>';return}
    const r=A.crc(d,g);let txt=`Generator stopnje ${r.n} → dodamo ${r.n} ničel: ${d}<span class="hl2">${'0'.repeat(r.n)}</span>\n\n`;
    r.lines.forEach(l=>{txt+=`  ${l.before}\n⊕ ${' '.repeat(l.i)}${g}\n= ${l.after}\n\n`});
    $('#crcOut').innerHTML=`<pre class="bits" style="margin:0 0 10px;font-size:14px">${txt}</pre><div class="big bits">CRC = <span class="hl">${r.rem}</span></div>Poslano: <span class="bits">${d}<span class="hl">${r.rem}</span></span>`};cr.onclick=go;go()}
}
function switchSim(){const el=$('#sw');if(!el)return;
  const H={A:1,B:2,C:3,D:4};let tab={};let log=[];
  const render=(lit={},msg='')=>{
    $('#swPorts').innerHTML=Object.entries(H).map(([h,p])=>`<div class="chip" style="text-align:center;${lit[p]==='in'?'background:var(--slate);color:#fff':lit[p]==='out'?'background:var(--red);color:#fff':''}">Vrata ${p}<br><b>${h}</b> · ${h.repeat(2)}:${h.repeat(2)}</div>`).join('');
    $('#swTab').innerHTML=Object.keys(tab).length?`<table><thead><tr><th>MAC</th><th>Vrata</th></tr></thead><tbody>${Object.entries(tab).map(([m,p])=>`<tr><td class="bits">${m.repeat(2)}:${m.repeat(2)}</td><td>${p}</td></tr>`).join('')}</tbody></table>`:'<p class="muted">Tabela je prazna.</p>';
    $('#swMsg').innerHTML=msg;
  };
  $('#swGo').onclick=()=>{const s=$('#swS').value,d=$('#swD').value;if(s===d){render({},'<span class="bad">Izvor in cilj morata biti različna.</span>');return}
    const sp=H[s];let lit={[sp]:'in'},msg='';const learned=!tab[s];tab[s]=sp;
    msg+=learned?`<b>Učenje:</b> zapišem ${s}${s}:${s}${s} → vrata ${sp}. `:`<b>Učenje:</b> ${s} že poznam (osvežim TTL). `;
    if(d==='*'){Object.values(H).forEach(p=>{if(p!==sp)lit[p]='out'});msg+='<b>Broadcast:</b> okvir pošljem na vsa ostala vrata.'}
    else if(tab[d]){if(tab[d]===sp)msg+='<b>Filtriranje:</b> cilj je na istih vratih, okvir zavržem.';else{lit[tab[d]]='out';msg+=`<b>Posredovanje:</b> ${d} je na vratih ${tab[d]}, pošljem samo tja.`}}
    else{Object.values(H).forEach(p=>{if(p!==sp)lit[p]='out'});msg+=`<b>Poplavljanje:</b> ${d} še ne poznam, okvir pošljem na vsa ostala vrata.`}
    render(lit,msg)};
  $('#swReset').onclick=()=>{tab={};render()};render();
}

/* ---------- network layer tools ---------- */
function subnet(){const b=$('#snBtn');if(!b)return;
  const go=()=>{const m=$('#snIp').value.trim().match(/^([\d.]+)\s*\/\s*(\d{1,2})$/);const n=m&&A.ip2n(m[1]);const p=m&&+m[2];
    if(n==null||!m||p>32){$('#snOut').innerHTML='<span class="bad">Vnesi naslov v obliki 10.217.123.7/20.</span>';return}
    const mk=A.mask(p),net=(n&mk)>>>0,bc=(net|(~mk>>>0))>>>0,hosts=p>=31?(p===31?2:1):2**(32-p)-2;
    const colorBin=x=>{const s=A.bin32(x);let k=0;return [...s].map(ch=>{if(ch==='.')return '.';const out=k<p?`<span style="color:var(--red);font-weight:700">${ch}</span>`:ch;k++;return out}).join('')};
    const priv=(n>>>24)===10||((n>>>20)===(172<<4|1))||((n>>>16)===(192<<8|168));
    $('#snOut').innerHTML=`<table class="stack"><thead><tr><th>Kaj</th><th>Desetiško</th><th>Binarno</th></tr></thead><tbody>
      <tr><td>Naslov</td><td>${A.n2ip(n)}</td><td class="bits">${colorBin(n)}</td></tr>
      <tr><td>Maska /${p}</td><td>${A.n2ip(mk)}</td><td class="bits">${colorBin(mk)}</td></tr>
      <tr><td>Omrežje</td><td><b>${A.n2ip(net)}/${p}</b></td><td class="bits">${colorBin(net)}</td></tr>
      <tr><td>Broadcast</td><td><b>${A.n2ip(bc)}</b></td><td class="bits">${colorBin(bc)}</td></tr></tbody></table>
      <div class="cols3"><div><div class="muted">Prva naprava</div><div class="big">${p<31?A.n2ip(net+1):'–'}</div></div><div><div class="muted">Zadnja naprava</div><div class="big">${p<31?A.n2ip(bc-1):'–'}</div></div><div><div class="muted">Število naprav</div><div class="big">${p<31?`2<sup>${32-p}</sup> − 2 = ${hosts.toLocaleString('sl-SI')}`:hosts}</div></div></div>
      <p class="muted" style="margin-top:10px">Rdeči biti so omrežni del. Omrežje = naslov AND maska; broadcast = same enice v delu naprave.${priv?' Naslov je <b>privaten</b>.':''}</p>`;
    const two=$('#snIp2').value.trim();if(two){const n2=A.ip2n(two);$('#snSame').innerHTML=n2==null?'<span class="bad">Drugi naslov ni veljaven.</span>':((n2&mk)>>>0)===net?`<div class="okbox">${esc(two)} je v <b>istem</b> podomrežju (${A.n2ip(net)}/${p}).</div>`:`<div class="badbox">${esc(two)} je v <b>drugem</b> podomrežju (${A.n2ip((n2&mk)>>>0)}/${p}). Potreben je usmerjevalnik.</div>`}else $('#snSame').innerHTML='';
  };b.onclick=go;$('#snIp').onkeydown=e=>{if(e.key==='Enter')go()};go();
}
function lpm(){const b=$('#lpmBtn');if(!b)return;
  const T=[['200.23.16.0',21,0],['200.23.24.0',24,1],['200.23.24.0',21,2],['0.0.0.0',0,3]];
  $('#lpmTab').innerHTML=`<table><thead><tr><th>Prefiks</th><th>Vmesnik</th></tr></thead><tbody>${T.map((t,k)=>`<tr id="lpm${k}"><td>${t[0]}/${t[1]}</td><td>${t[2]}</td></tr>`).join('')}</tbody></table>`;
  const go=()=>{const n=A.ip2n($('#lpmIp').value);if(n==null){$('#lpmOut').innerHTML='<span class="bad">Neveljaven naslov.</span>';return}
    let best=null;const res=T.map((t,k)=>{const mk=A.mask(t[1]);const ok=((n&mk)>>>0)===A.ip2n(t[0]);if(ok&&(!best||t[1]>best[1]))best=[k,t[1]];return ok});
    T.forEach((t,k)=>{const r=$('#lpm'+k);r.style.background=best&&best[0]===k?'var(--red)':res[k]?'var(--panel)':'';r.style.color=best&&best[0]===k?'#fff':''});
    $('#lpmOut').innerHTML=`<div class="bits">${A.bin32(n)}</div>Ujema se z: ${T.filter((_,k)=>res[k]).map(t=>'/'+t[1]).join(', ')}. Najdaljša predpona je /${best[1]} → <b>vmesnik ${T[best[0]][2]}</b>.`};
  b.onclick=go;$$('[data-lpm]').forEach(x=>x.onclick=()=>{$('#lpmIp').value=x.dataset.lpm;go()});go();
}
function frag(){const b=$('#frBtn');if(!b)return;
  const go=()=>{const L=+$('#frLen').value,M=+$('#frMtu').value,hdr=20;let data=L-hdr;const max=Math.floor((M-hdr)/8)*8;
    if(L<=M){$('#frOut').innerHTML=`<div class="okbox">Datagram (${L} B) je manjši od MTU (${M} B), fragmentacija ni potrebna.</div>`;return}
    if(max<=0||data<=0){$('#frOut').innerHTML='<span class="bad">Preveri vrednosti.</span>';return}
    const rows=[];let off=0;while(data>0){const d=Math.min(max,data);data-=d;rows.push([rows.length+1,d+hdr,d,data>0?1:0,off/8]);off+=d}
    $('#frOut').innerHTML=`<p>Podatkov: ${L-hdr} B · največ podatkov na fragment: ⌊(${M} − 20) / 8⌋ · 8 = <b>${max} B</b></p><table class="stack"><thead><tr><th>Fragment</th><th>length</th><th>podatkov</th><th>fragflag</th><th>offset</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td><b>${r[4]}</b></td></tr>`).join('')}</tbody></table><p class="muted">Offset = zamik podatkov / 8. Vsi fragmenti imajo isti id.</p>`};
  b.onclick=go;go();
}
function dijkstra(){const el=$('#dj');if(!el)return;
  const P={A:[50,150],B:[190,50],C:[190,250],D:[340,150],E:[480,250],F:[550,60]};
  const E=[['A','B',2],['A','C',5],['B','C',1],['B','D',4],['C','D',2],['C','E',6],['D','E',1],['D','F',5],['E','F',2]];
  const N=Object.keys(P);let snaps=[],k=0;
  const run=src=>{const dist={},prev={},done=new Set();N.forEach(n=>{dist[n]=Infinity;prev[n]='–'});dist[src]=0;snaps=[{dist:{...dist},prev:{...prev},done:[],cur:null,msg:`Začetek: cena do ${src} = 0, do ostalih ∞.`}];
    while(done.size<N.length){let u=null;N.forEach(n=>{if(!done.has(n)&&dist[n]<Infinity&&(u===null||dist[n]<dist[u]))u=n});if(!u)break;done.add(u);const ch=[];
      E.forEach(([a,b,w])=>{const v=a===u?b:b===u?a:null;if(!v||done.has(v))return;if(dist[u]+w<dist[v]){ch.push(`${v}: ${dist[v]===Infinity?'∞':dist[v]} → ${dist[u]+w}`);dist[v]=dist[u]+w;prev[v]=u}});
      snaps.push({dist:{...dist},prev:{...prev},done:[...done],cur:u,msg:`Iz vrste vzamem <b>${u}</b> (cena ${dist[u]}). ${ch.length?'Posodobim: '+ch.join(', ')+'.':'Nobene cene ne izboljšam.'}`})}
    snaps.push({...snaps[snaps.length-1],cur:null,msg:'Vrsta je prazna, algoritem je končan. Izberi cilj in poglej pot.',end:true});k=0;show()};
  const path=(s,t)=>{const p=[t];let x=t;while(s.prev[x]&&s.prev[x]!=='–'){x=s.prev[x];p.unshift(x)}return p};
  const show=()=>{const s=snaps[k];const tgt=$('#djT').value;const pth=s.end?path(s,tgt):[];
    const onPath=(a,b)=>pth.some((x,i)=>i&&((pth[i-1]===a&&x===b)||(pth[i-1]===b&&x===a)));
    const ink=col('ink'),line=col('mute'),red=col('red'),slate=col('slate'),card=col('card');
    $('#djG').innerHTML=E.map(([a,b,w])=>{const[x1,y1]=P[a],[x2,y2]=P[b];const tree=s.prev[b]===a||s.prev[a]===b;const hot=onPath(a,b);
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${hot?red:tree?slate:line}" stroke-width="${hot?6:tree?4:2}"/><rect x="${(x1+x2)/2-13}" y="${(y1+y2)/2-12}" width="26" height="24" rx="5" fill="${card}"/><text x="${(x1+x2)/2}" y="${(y1+y2)/2+5}" text-anchor="middle" font-size="15" font-weight="700" fill="${ink}">${w}</text>`}).join('')+
      N.map(n=>{const[x,y]=P[n];const d=s.done.includes(n),cu=s.cur===n;return `<circle cx="${x}" cy="${y}" r="24" fill="${cu?red:d?slate:card}" stroke="${cu?red:slate}" stroke-width="3"/><text x="${x}" y="${y+6}" text-anchor="middle" font-size="18" font-weight="700" fill="${cu||d?'#fff':ink}">${n}</text><text x="${x}" y="${y-32}" text-anchor="middle" font-size="13" fill="${ink}">${s.dist[n]===Infinity?'∞':s.dist[n]}</text>`}).join('');
    $('#djTab').innerHTML=`<table><thead><tr><th></th>${N.map(n=>`<th>${n}</th>`).join('')}</tr></thead><tbody><tr><td>Cena</td>${N.map(n=>`<td>${s.dist[n]===Infinity?'∞':s.dist[n]}</td>`).join('')}</tr><tr><td>Prejšnje</td>${N.map(n=>`<td>${s.prev[n]}</td>`).join('')}</tr></tbody></table>`;
    $('#djMsg').innerHTML=`Korak ${k} od ${snaps.length-1}: ${s.msg}${s.end?` <br>Pot ${$('#djS').value} → ${tgt}: <b>${pth.join(', ')}</b> (cena ${s.dist[tgt]}).`:''}`;
    $('#djPrev').disabled=k===0;$('#djNext').disabled=k===snaps.length-1};
  $('#djS').onchange=()=>run($('#djS').value);$('#djT').onchange=show;
  $('#djNext').onclick=()=>{k++;show()};$('#djPrev').onclick=()=>{k--;show()};$('#djEnd').onclick=()=>{k=snaps.length-1;show()};
  run('A');
  new MutationObserver(show).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
}

/* ---------- OSI stack (home) ---------- */
function osi(){const el=$('#osi');if(!el)return;
  const L=[[7,'Aplikacijska','sporočilo','storitve za aplikacije','HTTP, SMTP, DNS',null],[6,'Predstavitvena','','pretvorbe podatkov (UTF-8, tanki/debeli konec), kompresija, šifriranje','',null],[5,'Sejna','','vzpostavitev, upravljanje in zaključek sej','',null],
  [4,'Transportna','segment','komunikacija proces–proces, porti, segmentacija, zanesljiv prenos (TCP) ali hiter (UDP)','TCP, UDP',null],[3,'Omrežna','datagram','IP naslovi, usmerjanje in posredovanje med omrežji, best effort','IP, ICMP, IGMP, DHCP*','omr'],
  [2,'Povezavna','okvir','okvirjanje, MAC naslovi, zaznavanje napak (CRC), dostop do medija','Ethernet, WiFi, PPP, ARP','pov'],[1,'Fizična','biti','prenos bitov: signali, modulacija, mediji, konektorji','UTP, optika, radio','fiz']];
  el.innerHTML=`<div class="osi">${L.map((l,i)=>`<button data-i="${i}"><b>${l[0]}</b><span>${l[1]}</span><span class="pdu">${l[2]}</span></button>`).join('')}</div><div class="osiinfo" aria-live="polite"></div>`;
  const pick=i=>{$$('.osi button',el).forEach((b,j)=>b.classList.toggle('sel',j===i));const l=L[i];
    $('.osiinfo',el).innerHTML=`<b>${l[0]}. ${l[1]} plast</b>${l[2]?' · PDU: '+l[2]:''}<br>${l[3]}${l[4]?'<br>Primeri: '+l[4]:''}${l[5]?`<br><a href="${PAGES[l[5]]}">Odpri poglavje →</a>`:'<br><span style="opacity:.75">Še ni v zapiskih predavanj.</span>'}`};
  $$('.osi button',el).forEach(b=>b.onclick=()=>pick(+b.dataset.i));pick(4);
}
function progress(){$$('[data-prog]').forEach(el=>{const v=store.get('best-'+el.dataset.prog,0);el.innerHTML=`<div class="prog"><i style="width:${v}%"></i></div><div class="muted" style="margin-top:6px">${v?'Najboljši kviz: '+v+' %':'Kviza še nisi rešil'}</div>`})}

/* ---------- task generator ---------- */
function generator(){const el=$('#gen');if(!el)return;
  const rb=n=>Array.from({length:n},()=>Math.random()<.5?'0':'1').join('');
  const T={
    crc:()=>{const g=['101','1011','1101','10011','10101'][rnd(0,4)],d='1'+rb(rnd(5,8));const r=A.crc(d,g);return{q:`Izračunaj CRC za podatek <b class="bits">${d}</b> z generatorjem <b class="bits">${g}</b>.`,a:[r.rem],s:`Dodamo ${g.length-1} ničel, delimo z XOR. Ostanek = <b class="bits">${r.rem}</b>, poslano ${d}${r.rem}.`}},
    stuff:()=>{let d='';while(!/11111/.test(d))d=rb(rnd(12,18)).replace(/0{3,}/g,'0');const r=A.stuff(d);return{q:`Bitno vrivanje: kaj oddajnik pošlje za podatke <b class="bits">${d}</b> (brez zastavic)?`,a:[r.o],s:`Po vsakih petih zaporednih enicah vrinemo 0: <b class="bits">${r.o}</b>`}},
    parity:()=>{const d=rb(8),odd=Math.random()<.5,n=A.ones(d),p=odd?1-n%2:n%2;return{q:`Kolikšen je <b>${odd?'lihi':'sodi'}</b> paritetni bit za <b class="bits">${d}</b>?`,a:[String(p)],s:`Enic je ${n}. Pri ${odd?'lihi':'sodi'} pariteti mora biti skupno število enic ${odd?'liho':'sodo'}, zato je bit ${p}.`}},
    net:()=>{const p=rnd(18,29),n=((rnd(1,223)<<24)>>>0)+(rnd(0,255)<<16)+(rnd(0,255)<<8)+rnd(1,254),mk=A.mask(p),net=(n&mk)>>>0;return{q:`Kateri je omrežni naslov za <b>${A.n2ip(n)}/${p}</b>?`,a:[A.n2ip(net),A.n2ip(net)+'/'+p],s:`Maska ${A.n2ip(mk)}; naslov AND maska = <b>${A.n2ip(net)}</b>.`}},
    bc:()=>{const p=rnd(18,29),n=((rnd(1,223)<<24)>>>0)+(rnd(0,255)<<16)+(rnd(0,255)<<8)+rnd(1,254),mk=A.mask(p),bc=((n&mk)|(~mk>>>0))>>>0;return{q:`Kateri je broadcast naslov za <b>${A.n2ip(n)}/${p}</b>?`,a:[A.n2ip(bc)],s:`Del naprave (${32-p} bitov) nastavimo na same enice: <b>${A.n2ip(bc)}</b>.`}},
    hosts:()=>{const p=rnd(16,30);return{q:`Koliko naprav lahko naslovimo v podomrežju <b>/${p}</b>?`,a:[String(2**(32-p)-2)],s:`2<sup>${32-p}</sup> − 2 = <b>${2**(32-p)-2}</b>`}},
    hamming:()=>{const d=rb(rnd(4,8)),odd=Math.random()<.5,r=A.hamming(d,odd);return{q:`Zakodiraj <b class="bits">${d}</b> s Hammingovo kodo (<b>${odd?'liha':'soda'}</b> pariteta, paritetni biti na mestih 1, 2, 4, 8 …).`,a:[r.code],s:`Kodna beseda: <b class="bits">${r.code}</b> (paritetni biti: ${r.rows.map(x=>'p'+x[0]+'='+x[3]).join(', ')}).`}},
    carson:()=>{const df=rnd(2,15)*5,fm=rnd(1,6)*5;return{q:`FM: Δf = ${df} kHz, f<sub>m</sub> = ${fm} kHz. Kolikšna je pasovna širina v kHz?`,a:[String(2*(df+fm))],s:`B = 2 · (${df} + ${fm}) = <b>${2*(df+fm)} kHz</b>`}},
    frag:()=>{const L=rnd(25,60)*100,M=[1500,1492,576][rnd(0,2)],max=Math.floor((M-20)/8)*8,n=Math.ceil((L-20)/max);return{q:`Datagram ${L} B (20 B glava), MTU ${M} B. Kolikšen je offset <b>drugega</b> fragmenta?`,a:[String(max/8)],s:`Največ podatkov na fragment: ${max} B. Offset drugega = ${max} / 8 = <b>${max/8}</b>. Vseh fragmentov je ${n}.`}}
  };
  const label={crc:'CRC',stuff:'Bitno vrivanje',parity:'Pariteta',net:'Omrežni naslov',bc:'Broadcast',hosts:'Število naprav',hamming:'Hamming',carson:'Carson',frag:'Fragmentacija'};
  let cur,ok=store.get('gen-ok',0),all=store.get('gen-all',0);
  el.innerHTML=`<div class="row"><div><label for="genT">Vrsta naloge</label><select id="genT"><option value="mix">Mešano</option>${Object.keys(T).map(k=>`<option value="${k}">${label[k]}</option>`).join('')}</select></div><div style="flex:0 0 auto"><button class="red" id="genNew">Nova naloga</button></div></div>
  <div class="out" id="genQ" style="font-size:18px"></div><div class="row" style="margin-top:10px"><div><label for="genA">Tvoj odgovor</label><input id="genA" autocomplete="off" spellcheck="false"></div><div style="flex:0 0 auto"><button id="genChk">Preveri</button></div><div style="flex:0 0 auto"><button class="ghost" id="genSol">Pokaži rešitev</button></div></div><div id="genR"></div><p class="muted" id="genS"></p>`;
  const stat=()=>$('#genS').textContent=`Pravilno rešenih: ${ok} od ${all}`;
  const nw=()=>{const t=$('#genT').value,k=t==='mix'?Object.keys(T)[rnd(0,Object.keys(T).length-1)]:t;cur={...T[k](),k,done:false};$('#genQ').innerHTML=`<span class="muted">${label[k]}</span><br>${cur.q}`;$('#genA').value='';$('#genR').innerHTML='';$('#genA').focus()};
  const norm=s=>s.replace(/\s/g,'').replace(/khz$/i,'').toLowerCase();
  $('#genNew').onclick=nw;$('#genT').onchange=nw;
  $('#genChk').onclick=()=>{if(!cur)return;const good=cur.a.some(a=>norm(a)===norm($('#genA').value));if(!cur.done){all++;if(good)ok++;cur.done=true;store.set('gen-ok',ok);store.set('gen-all',all);stat()}
    $('#genR').innerHTML=good?`<div class="okbox"><b>Pravilno!</b> ${cur.s}</div>`:`<div class="badbox"><b>Ni pravilno.</b> Poskusi še enkrat ali poglej rešitev.</div>`};
  $('#genA').onkeydown=e=>{if(e.key==='Enter')$('#genChk').click()};
  $('#genSol').onclick=()=>{if(cur){if(!cur.done){all++;cur.done=true;store.set('gen-all',all);stat()}$('#genR').innerHTML=`<div class="badbox">${cur.s}</div>`}};
  nw();stat();
}

/* ---------- popup ---------- */
function popup(){const el=$('#pop');if(!el)return;let seen=false;try{seen=sessionStorage.getItem('rk-pop')}catch(e){}if(seen)return;
  const x=$('#popX'),c=$('#popC');let n=4;el.hidden=false;c.textContent=n;
  const close=()=>{el.hidden=true;try{sessionStorage.setItem('rk-pop','1')}catch(e){}};
  const t=setInterval(()=>{n--;if(n>0){c.textContent=n}else{clearInterval(t);c.textContent='';x.classList.add('show');x.focus()}},1000);
  x.onclick=close;document.addEventListener('keydown',e=>{if(e.key==='Escape'&&x.classList.contains('show'))close()});
}

/* ---------- init ---------- */
$$('[data-quiz]').forEach(quiz);$$('[data-cards]').forEach(cards);$$('[data-facts]').forEach(facts);$$('.steps').forEach(stepper);
sine();modulation();sampling();physCalcs();linkTools();switchSim();subnet();lpm();frag();dijkstra();osi();progress();generator();popup();
}
