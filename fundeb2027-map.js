/* Fundeb 2027 — atualização incremental da visualização.
 * Fonte: FNDE, Portaria Interministerial MEC/MF 14 de 29/12/2026.
 * Mantém a série anterior, escala e animações. Somente redes municipais.
 */
(function(){
'use strict';
const scriptURL=new URL(document.currentScript.src,document.baseURI);
const source='FNDE — Receita total prevista do Fundeb 2027 por ente federado (Portaria Interministerial MEC/MF nº 14, de 29/12/2026, publicada em 31/12/2026)';
const currency=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0,minimumFractionDigits:0});
const mapMoney2027=v=>v==null?'Sem dado':currency.format(v);
const isFundeb27=k=>k==='F27'||k==='C27';
const dot2027=(k,v,q)=>{const n=mapNiv(v,q);return n<0?'':`<i class="mp-dot" style="background:${MAP_COR[n]}" title="${mapNomes(k)[n]}"></i>`};
const coverageMap2027=G=>{const n=Object.keys(G.mun).length;return 'Malha municipal: '+nf0.format(n)+' contornos; 5.569 redes municipais com dados oficiais de 2027. '+(G.mun['5101837']?'Mato Grosso atualizado com a malha oficial IBGE 2025.':'Boa Esperança do Norte aparece apenas no ranking, pois não está na malha desta versão.')+' Distrito Federal e Fernando de Noronha não têm rede municipal nesta base.'};
const read=async path=>{const response=await fetch(new URL(path,scriptURL),{cache:'no-cache',credentials:'same-origin'});if(!response.ok)throw Error('HTTP '+response.status);return response.json()};
function install(data,geo){
 if(window.ASPFundeb2027)return;
 if(typeof RK==='undefined'||typeof MAP_IND==='undefined'||typeof S==='undefined'||typeof telaMapa!=='function')throw Error('Painel incompatível com atualização 2027');
 const keys=Object.keys(data),fields=['base','vaaf','vaat','vaar','total'],sums=new Map();
 if(keys.length!==5569)throw Error('Base incompleta: '+keys.length);
 for(const c of keys){
   if(!/^\d{7}$/.test(c)||c.startsWith('53')||c==='2605459')throw Error('Rede não municipal: '+c);
   const v=data[c],x=fields.map(k=>Math.round(v[k]*100));
   if(!fields.every(k=>Number.isFinite(v[k])&&v[k]>=0)||x[0]+x[1]+x[2]+x[3]!==x[4])throw Error('Total divergente: '+c);
   for(const u of [c.slice(0,2),'BR']){
     if(!sums.has(u))sums.set(u,{n:0,base:0,vaaf:0,vaat:0,vaar:0,total:0});
     const st=sums.get(u);st.n++;for(let i=0;i<5;i++)st[fields[i]]+=x[i];
   }
   Object.freeze(v);
 }
 if(sums.size!==27||sums.get('BR').total!==25857494924201)throw Error('Total nacional divergente');
 const result=v=>v==null?null:{n:v.n,...Object.fromEntries(fields.map(k=>[k,v[k]/100]))};
 const get=c=>Object.prototype.hasOwnProperty.call(data,String(c))?data[String(c)]:null;
 const sum=u=>result(sums.get(String(u)));
 const getAgg=c=>String(c).length===7?get(c):sum(c);
 const comp=v=>v==null?null:Math.round((v.vaaf+v.vaat+v.vaar)*100)/100;
 const G=mapGeo();
 if(geo&&geo.ano===2025&&geo.uf==='51'&&geo.municipios&&Object.keys(geo.municipios).length===142&&geo.municipios['5101837']&&typeof geo.contorno==='string'){
   const mt=Object.keys(geo.municipios);
   if(mt.every(c=>c.startsWith('51')&&get(c)&&typeof geo.municipios[c].g==='string')&&keys.filter(c=>c.startsWith('51')).length===142){
      for(const c of Object.keys(G.mun))if(c.startsWith('51'))delete G.mun[c];
      Object.assign(G.mun,geo.municipios);G.uf['51']=geo.contorno;
   }
 }
 for(const c of keys)if(!S.muns.has(c)){
   const n=G.mun[c]?.n||(c==='5101837'?'Boa Esperança do Norte':c);
   S.muns.set(c,{cod:c,nome:n,uf:UF[c.slice(0,2)]?.[1]||''});
 }
 window.ASPFundeb2027=Object.freeze({source, get,sum,coverage:Object.freeze({redes:keys.length,municipiosNoMapa:keys.filter(c=>G.mun[c]).length}),data:Object.freeze(data)});
 RK.F27={grupo:'fundeb',nome:'Fundeb – receita total prevista 2027 (rede municipal)',curto:'Fundeb previsto 2027',kind:'brl',get:c=>get(c)?.total??null,fonte:source};
 RK.C27={grupo:'fundeb',nome:'Complementação da União prevista 2027 (rede municipal)',curto:'Complementação 2027',kind:'brl',get:c=>comp(get(c)),fonte:source};
 // Replace the map selectors only; older ranking metrics remain available.
 const i1=MAP_IND.findIndex(x=>x[0]==='F26'),i2=MAP_IND.findIndex(x=>x[0]==='C26');
 if(i1>=0)MAP_IND.splice(i1,1,['F27','Fundeb total municipal 2027']);else MAP_IND.push(['F27','Fundeb total municipal 2027']);
 if(i2>=0)MAP_IND.splice(i2,1,['C27','Complementação da União 2027']);else MAP_IND.push(['C27','Complementação da União 2027']);
 MAP_VALOR.add('F27');MAP_VALOR.add('C27');
 const oldMapVal=mapVal;
 mapVal=function(k,c){if(k==='F27')return getAgg(c)?.total??null;if(k==='C27')return comp(getAgg(c));return oldMapVal(k,c)};
 // All state summaries are sums of municipal networks, including their federal supplements.
 // The Distrito Federal and Fernando de Noronha are absent in this municipal-only base.
 try{RKcache.clear()}catch(e){}
 telaMapa=function(){if(S.mapInd==='F26')S.mapInd='F27';if(S.mapInd==='C26')S.mapInd='C27';return telaMapa2027()};
 if(S.tab==='mapa'){
   const refresh=()=>{if(S.tab!=='mapa')return;if(S._mapBusy){setTimeout(refresh,150);return}render()};
   refresh();
 }
}
function telaMapa2027(){const G=mapGeo(),key=S.mapInd||'IDEB_AI',NV=mapNomes(key),def=RK[key],uf=S.mapUF||null,sel=S.mapSel||null,W=640,H=uf?620:600;
  /* efeito: montar o mapa ao entrar na aba ou trocar de nível; destacar ao escolher município; onda de cor ao trocar indicador */
  let fx=S.mapFx||null;if(S._vk!==S.tab+'|'+(S.cur||''))fx='intro';S.mapFx=null;if(reduz)fx=null;if(S._mapVBuf!==(uf||'BR')){S.mapVB=null;S._mapVBuf=uf||'BR'}
  const ufN=u=>UF[u]?.[0]||u,fv=v=>v==null?('Sem dado'):isFundeb27(key)?mapMoney2027(v):fmtRK(key==='IDEB_AI'||key==='IDEB_AF'?Math.round(v*10)/10:key==='COB'||key==='EFAT'||key==='PEAT'||key==='ICA25'?Math.round(v*10)/10:v,def.kind==='d7'&&uf==null?'num1':def.kind);
  const ufs=Object.keys(G.uf).sort();let q,vals,kvals,items;const fq=v=>MAP_ENQ[key]?nf1.format(v)+'× o potencial':fv(v);
  if(!uf){const all=ufs.map(u=>mapDec(G.uf[u]));const v=mapView(all.flat());vals=ufs.map(u=>mapVal(key,u));kvals=ufs.map(u=>mapK(key,u));q=mapClasses(kvals);
    items=ufs.map((u,i)=>({id:u,p:mapPath(all[i],v,W,H),v:vals[i],k:kvals[i],nome:ufN(u),attr:`data-mapuf="${u}"`,cls:'mp-s'}))}
  else{const cods=Object.keys(G.mun).filter(c=>c.startsWith(uf)),rs=cods.map(c=>mapDec(G.mun[c].g)),v=mapView(rs.flat());vals=cods.map(c=>mapVal(key,c));kvals=cods.map(c=>mapK(key,c));q=mapClasses(kvals);
    items=cods.map((c,i)=>({id:c,p:mapPath(rs[i],v,W,H),v:vals[i],k:kvals[i],nome:S.muns.get(c)?.nome||G.mun[c].n,attr:`data-mapmun="${c}"`,cls:'mp-m'+(c===sel?' on':'')+(c===S.cur?' cur':'')}))}
  if(sel){const k=items.findIndex(o=>o.id===sel);if(k>=0)items.push(items.splice(k,1)[0])} /* selecionado por cima */
  const st=o=>{if(fx==='ind')return ` style="--d:${Math.round(o.p.cx/W*520+o.p.cy/H*180)}ms"`;return ''};
  const shapes=items.map(o=>`<path d="${o.p.d}" class="${o.cls}" fill="${mapCor(o.k,q)}" ${o.attr}${st(o)} tabindex="0" role="button" aria-label="${esc(o.nome)}: ${esc(fv(o.v))}${mapNiv(o.k,q)>=0?' ('+NV[mapNiv(o.k,q)]+')':''}"><title>${esc(o.nome)} — ${esc(fv(o.v))}${mapNiv(o.k,q)>=0?' · '+NV[mapNiv(o.k,q)]:''}${o.id.length===7&&S.pop?.[o.id]?.p26?' · '+nf0.format(S.pop[o.id].p26)+' habitantes':''}</title></path>`).join('');
  const so=sel&&items.find(o=>o.id===sel),full=[0,0,W,H],asp=W/H;
  /* caixa de visão final: o estado inteiro, ou zoom no município escolhido */
  let alvo=full;if(so){let w=Math.min(W,Math.max(150,so.p.w*3.4,so.p.h*asp*3.4)),h=w/asp;alvo=[so.p.cx-w/2,so.p.cy-h/2,w,h]}
  const ini=fx==='intro'?[-W*.75,-H*.75,W*2.5,H*2.5]:fx==='enter'?[W*.06,H*.06,W*.88,H*.88]:(fx==='sel'||fx==='out')&&S.mapVB?S.mapVB:alvo;
  const anima=!reduz&&ini.join()!==alvo.join();S._mapAnim=anima?{ini,alvo}:null;if(!anima)S.mapVB=alvo;
  const kz=W/alvo[2],cxS=so?so.p.cx.toFixed(1):0,cyS=so?so.p.cy.toFixed(1):0;
  const rip=so&&fx==='sel'?`<g class="mp-rips">${['','r2','r3'].map(c=>`<circle cx="${cxS}" cy="${cyS}" r="${(36/kz).toFixed(1)}" class="mp-rip ${c}"/>`).join('')}</g>`:'';
  const pin=so?`<g class="mp-pin${fx==='sel'?' drop':''}" transform="translate(${cxS},${cyS}) scale(${(1/kz).toFixed(3)})"><g class="mp-pin-i"><path d="M0 0c-2-6-11-11-11-19a11 11 0 0122 0c0 8-9 13-11 19z"/><circle cy="-19" r="4.2"/></g></g>`:'';
  /* rótulos: nome do lugar sobre o mapa */
  const vNome=uf?ufN(uf):'Brasil',vVal=uf?mapVal(key,uf):isFundeb27(key)?mapVal(key,'BR'):null;
  let tags=`<div class="mp-title"><small>${uf?'Estado':'País'}</small><b>${esc(vNome)}</b><span>${uf?`${nf0.format(isFundeb27(key)?items.filter(o=>o.v!=null).length:items.length)} ${isFundeb27(key)?'redes municipais no mapa':'municípios no mapa'}${vVal!=null?' · '+esc(def.curto||def.nome)+' '+esc(fv(vVal)):''}`:` ${isFundeb27(key)?'26 estados com redes municipais · '+esc(fv(vVal)):'27 unidades da Federação'} · ${esc(def.curto||def.nome)}`}</span></div>`;
  if(so){const px=(so.p.cx-alvo[0])/alvo[2]*100,py=(so.p.cy-alvo[1])/alvo[3]*100,dir=px>58?'l':'r',nv=mapNiv(so.k,q);
    tags+=`<div class="mp-tag ${dir}" style="left:${px.toFixed(2)}%;top:${py.toFixed(2)}%;--c:${nv>=0?MAP_COR[nv]:'#999'}"><b>${esc(so.nome)}</b>${(()=>{const f=so.id.length===7?mapVal('F27',so.id):null;return `<span class="mp-pop">Fundeb previsto 2027: <em>${f!=null?esc(mapMoney2027(f)):'sem dado'}</em></span>`})()}${so.id.length===7&&S.pop?.[so.id]?.p26?`<span class="mp-pop">População: <em>${nf0.format(S.pop[so.id].p26)} habitantes</em> (IBGE, 2025)</span>`:''}</div>`}
  const leg=q?`<div class="mp-leg" aria-label="Legenda">${MAP_COR.map((c,i)=>`<span class="mp-lg"><i style="background:${c}"></i><span><b>${NV[i]}</b><small>${i===0?'até '+fq(q[0]):i===4?'acima de '+fq(q[3]):fq(q[i-1])+' a '+fq(q[i])}</small></span></span>`).join('')}<span class="mp-lg"><i class="mp-nd"></i><span><b>Sem dado</b></span></span></div>
    <p class="mp-leg-n">Cores pela posição entre ${uf?'os municípios do estado':'os estados'}: ${MAP_VALOR.has(key)?`vermelho = os 20% com os menores valores; amarelo = meio da lista; verde-escuro = os 20% com os maiores valores. ${isFundeb27(key)?'Receita estimada em reais, sem dividir por população':key==='F26'?'O valor mostrado é o Fundeb 2026 em reais; a faixa de cor vem do porte e do potencial da rede: Fundeb 2026 ÷ o que a rede receberia atendendo a população em idade escolar (DATASUS 2025) com as metas do novo PNE (creche 60% em tempo integral, pré-escola e a parte municipal do fundamental com metade em tempo integral), pelos fatores do Fundeb 2026. Faixa alta = recebe bem acima do seu porte; faixa baixa = recebe pouco para o porte e ainda tem Fundeb a captar':key==='FMAT'?'Valor por matrícula':'Valor em reais: depende do tamanho da rede'}, não é medida de desempenho.${!uf&&key!=='FMAT'?' Em cada estado, soma das redes municipais.':''}${key==='POT'?' Em cinza: municípios sem complementação VAAF ou VAAT.':''}`:'vermelho = os 20% com resultado mais baixo (precisam de mais atenção); amarelo = meio da lista; verde-escuro = os 20% com melhor resultado.'}</p>`:'';
  const crumbs=`<nav class="mp-crumb" aria-label="Navegação do mapa"><button type="button" data-mapuf="" class="${!uf?'on':''}">Brasil</button>${uf?`<span>›</span><button type="button" class="${!sel?'on':''}" data-mapuf="${uf}">${esc(ufN(uf))}</button>`:''}${sel?`<span>›</span><b>${esc(S.muns.get(sel)?.nome||G.mun[sel]?.n||sel)}</b>`:''}</nav>`;
  /* painel lateral */
  let side='';
  if(!uf){const L=ufs.map((u,i)=>({u,v:vals[i]})).filter(x=>x.v!=null).sort((a,b)=>b.v-a.v);
    side=`<h3>Brasil</h3>${isFundeb27(key)?`<p class="mp-big"><b class="num">${esc(fv(vVal))}</b><span>5.569 redes municipais · 26 estados</span></p>`:''}<p class="sub">${esc(def.nome)}. Valor de cada estado: ${key==='COB'?'atendimento em creche do estado':key==='EFAT'?'atendimento no fundamental do estado':key==='PEAT'?'atendimento na pré-escola do estado':['F26','C26','F27','C27','POT'].includes(key)?`soma das redes municipais do estado${key==='POT'?' com complementação VAAF ou VAAT':''}`:'média das redes municipais do estado'}. Toque num estado para ver os municípios.</p><ol class="mp-list">${L.map((x,i)=>`<li><button type="button" data-mapuf="${x.u}"><span>${i+1}º</span><b>${dot2027(key,mapK(key,x.u),q)}${esc(ufN(x.u))}</b><em>${esc(fv(x.v))}</em></button></li>`).join('')}</ol>`}
  else if(!sel){const R=ranking(key,uf),uv=mapVal(key,uf),cnt=[0,0,0,0,0];kvals.forEach(v=>{const n=mapNiv(v,q);if(n>=0)cnt[n]++});const tot=cnt.reduce((a,b)=>a+b,0)||1;
    side=`<h3>${esc(ufN(uf))}</h3><p class="mp-big"><b class="num">${esc(fv(uv))}</b><span>${key==='COB'?'atendimento em creche do estado':key==='EFAT'?'atendimento no fundamental do estado':key==='PEAT'?'atendimento na pré-escola do estado':['F26','C26','F27','C27','POT'].includes(key)?'soma das redes municipais':'média das redes municipais'} · ${nf0.format(R.n)} municípios com dado</span></p>
    <div class="mp-bar" role="img" aria-label="Municípios por faixa: ${cnt.map((n,i)=>NV[i]+' '+n).join(', ')}">${cnt.map((n,i)=>n?`<i style="background:${MAP_COR[i]};flex:${n}" title="${NV[i]}: ${n}"></i>`:'').join('')}</div>
    <div class="mp-bar-l">${cnt.map((n,i)=>`<span><i style="background:${MAP_COR[i]}"></i>${NV[i]} <b>${n}</b></span>`).join('')}</div>
    <h4>Maiores resultados</h4><ol class="mp-list">${R.L.slice(0,5).map(x=>`<li><button type="button" data-mapmun="${x.cod}"><span>${ord(x.pos)}</span><b>${dot2027(key,mapK(key,x.cod),q)}${esc(x.nome)}</b><em>${esc((isFundeb27(key)?mapMoney2027(x.v):fmtRK(x.v,def.kind)))}</em></button></li>`).join('')}</ol>
    ${R.n>10?`<h4 class="mp-h-r">Menores resultados</h4><ol class="mp-list">${R.L.slice(-5).map(x=>`<li><button type="button" data-mapmun="${x.cod}"><span>${ord(x.pos)}</span><b>${dot2027(key,mapK(key,x.cod),q)}${esc(x.nome)}</b><em class="r">${esc((isFundeb27(key)?mapMoney2027(x.v):fmtRK(x.v,def.kind)))}</em></button></li>`).join('')}</ol>`:''}
    <div class="rk-dl no-print"><button type="button" class="btp" data-rkdl="pdf" data-rkkey="${key}" data-rkesc="${uf}">Baixar ranking (PDF)</button><button type="button" class="bts" data-rkdl="xlsx" data-rkkey="${key}" data-rkesc="${uf}">Excel</button></div>`}
  else{const nome=S.muns.get(sel)?.nome||G.mun[sel]?.n||sel,p=posicao(key,sel,uf),inds=MAP_IND.filter(([k])=>RK[k]&&((k!=='IDEPIM'&&k!=='SELO25')||sel.startsWith('22'))&&(key!=='POT'||['F27','C27','FMAT'].includes(k)));
    /* nível de cada indicador do município, pela mesma régua (municípios do estado) */
    const nivK=k=>{const L=ranking(k,uf).L.map(x=>MAP_ENQ[k]?mapK(k,x.cod):x.v);return mapNiv(MAP_ENQ[k]?mapK(k,sel):RK[k].get(sel),mapClasses(L))};
    const nv=mapNiv(mapK(key,sel),q);
    side=`<h3>${esc(nome)}</h3><p class="sub">${esc(ufN(uf))}${p?` · ${ord(p.pos)} de ${nf0.format(p.n)} no estado em ${esc(RK[key].curto)}`:''}</p>
    ${nv>=0?`<p class="mp-sel-niv" style="--c:${MAP_COR[nv]}"><i></i>${esc(RK[key].curto)}: <b>${NV[nv]}</b></p>`:''}
    <ul class="mp-ind">${inds.map(([k,n])=>{const v=RK[k].get(sel),pp=posicao(k,sel,uf),nk=v==null?-1:nivK(k);return `<li class="${k===key?'on':''}" style="${nk>=0?'--c:'+MAP_COR[nk]:''}"><span>${esc(n)}</span><b>${v==null?'Sem dado':esc((isFundeb27(k)?mapMoney2027(v):fmtRK(v,RK[k].kind)))}</b><small>${pp?ord(pp.pos)+' de '+nf0.format(pp.n):''}${nk>=0?` · <em>${mapNomes(k)[nk]}</em>`:''}${MAP_ENQ[k]&&fundPot(sel)?` · ${nf1.format(fundPot(sel).x)}× o potencial pelo porte`:''}</small></li>`}).join('')}</ul>
    ${S.muns.has(sel)?`<button type="button" class="btp mp-open" data-mapopen="${sel}">Abrir o painel de ${esc(nome)}</button>`:'<p class="nota">Município sem dados no painel.</p>'}`}
  return `<div class="dg-top"><h2 class="sec" style="margin-top:0">Mapa da educação</h2></div>
  <p class="sub rk-sub">Toque num estado para ver os municípios e num município para ver os dados e abrir o painel dele.</p>
  <div class="filtros mp-ind-sel" role="group" aria-label="Indicador do mapa">${MAP_IND.map(([k,n])=>`<button type="button" data-mapind="${k}" aria-pressed="${k===key}">${n}</button>`).join('')}</div>
  ${crumbs}
  <div class="mp-wrap${fx?' fx-'+fx:''}"><div class="mp-fshead"><div class="mp-fslogo" aria-hidden="true"><i></i><div><b>A S Silva Consultoria</b><small>Painel Educacional · Mapa da educação</small></div></div><div class="mp-fsnav"><div class="filtros mp-fsind" role="group" aria-label="Indicador do mapa (tela cheia)">${MAP_IND.map(([k,n])=>`<button type="button" data-mapind="${k}" aria-pressed="${k===key}">${n}</button>`).join('')}</div>${crumbs}</div></div><div class="mp-map painel"><div class="mp-stage"><svg viewBox="${ini.map(n=>+n.toFixed(2)).join(' ')}" class="mp-svg${alvo[2]<W*.98?' zoomed':''}" data-w="${W}" data-h="${H}" style="--ar:${(W/H).toFixed(4)}" role="group" aria-label="Mapa ${uf?'dos municípios de '+esc(ufN(uf)):'do Brasil'} — ${esc(def.nome)}">${shapes}${rip}${pin}</svg><div class="mp-tags${anima?'':' show'}" aria-hidden="true">${tags}</div><div class="mp-zoom no-print" role="group" aria-label="Zoom do mapa"><button type="button" data-mapzoom="in" aria-label="Aproximar">+</button><button type="button" data-mapzoom="out" aria-label="Afastar">−</button><button type="button" data-mapzoom="reset" aria-label="Ver o mapa inteiro" title="Ver o mapa inteiro">⤢</button><button type="button" class="mp-fsbt" data-mapfull="1" aria-label="Tela cheia" title="Tela cheia (Esc para sair)"><svg class="fs-on" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg><svg class="fs-off" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></div><p class="mp-dica">Pince com dois dedos para aumentar ou diminuir; arraste para mover.</p></div>${leg}</div><aside class="mp-side painel">${side}</aside></div>
  <p class="fonte">Indicador: ${esc(def.fonte)}. ${MAP_FONTE}. ${coverageMap2027(G)} As cores comparam cada lugar com os demais do mesmo mapa (cinco faixas com o mesmo número de lugares); não são uma nota oficial.</p>`}

async function start(){
 try{
  const [d,g]=await Promise.all([read('fundeb2027.json'),read('fundeb2027-geo-mt.json').catch(e=>{console.warn('[Fundeb 2027] malha MT indisponível:',e);return null})]);
  install(d,g);
 }catch(e){console.error('[Fundeb 2027] atualização não aplicada:',e);window.ASPFundeb2027Erro=String(e)}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
