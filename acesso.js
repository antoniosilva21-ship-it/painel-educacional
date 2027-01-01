/* Capa de acesso do Painel Educacional — A S Silva Consultoria
   Contas de usuário (criar conta, entrar, esqueci minha senha) por um servidor Google Apps Script.
   Enquanto API_URL tiver "COLE_AQUI", vale o acesso antigo: senha inicial e senha pessoal guardada no aparelho. */
(function(){
'use strict';
var API_URL='https://script.google.com/macros/s/AKfycbzCYm8CkJEp1Pfxc8gfcrOc-gWkp-2r4e-xYYnjq9fwxVdSDb-lKlvSDJHbdtENhYqd/exec';
var CAMPO_ACAO='acao';                 /* nome do campo que leva a ação no corpo do POST */
var TRANSICAO=API_URL.indexOf('COLE_AQUI')>=0;
var DIA=864e5, OFFLINE_MAX=7*DIA, REVALIDAR=12*36e5, TEMPO_LIMITE=20000;
var CHAVE='asp-conta-v1';              /* sessão com conta (token) */
var INI='cf516422c00ced62dc38e9f32bf03d1f5b785b57b5954d39b0135cf1796154a4';
var K='asp-acesso-v1', S='asp-sessao-v1';   /* chaves do acesso antigo (modo de transição) */
var d=document.documentElement;

/* ---------- utilidades ---------- */
function $(s,r){return (r||document).querySelector(s)}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function primeiroNome(n){n=String(n||'').trim().split(/\s+/)[0]||'';return n?n.charAt(0).toUpperCase()+n.slice(1):''}
function emailOk(e){return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)}
function hx(t){return crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)).then(function(b){return Array.from(new Uint8Array(b)).map(function(x){return x.toString(16).padStart(2,'0')}).join('')})}
function aoCarregar(fn){if(document.body){fn();return}var feito=false;var mo=new MutationObserver(function(){if(!feito&&document.body){feito=true;mo.disconnect();fn()}});mo.observe(document.documentElement,{childList:true});document.addEventListener('DOMContentLoaded',function(){if(!feito){feito=true;mo.disconnect();fn()}})}

/* ---------- sessão ---------- */
function lerSessao(){
 var v=null,onde=null;
 try{v=localStorage.getItem(CHAVE);if(v)onde='local'}catch(e){}
 if(!v){try{v=sessionStorage.getItem(CHAVE);if(v)onde='sessao'}catch(e){}}
 if(!v)return null;
 try{var o=JSON.parse(v);if(o&&o.t){o._onde=onde;return o}}catch(e){}
 return null}
function gravarSessao(o,manter){
 apagarSessao();var c={t:o.t,n:o.n||'',e:o.e||'',x:o.x||null,v:o.v||Date.now()};
 try{(manter?localStorage:sessionStorage).setItem(CHAVE,JSON.stringify(c))}catch(e){try{sessionStorage.setItem(CHAVE,JSON.stringify(c))}catch(e2){}}}
function atualizarSessao(o){var a=lerSessao();if(!a)return;var m=a._onde!=='sessao';
 if(o.n)a.n=o.n;if(o.e)a.e=o.e;a.v=Date.now();delete a._onde;gravarSessao(a,m)}
function apagarSessao(){try{localStorage.removeItem(CHAVE)}catch(e){}try{sessionStorage.removeItem(CHAVE)}catch(e){}}
function expirada(s){if(!s||!s.x)return false;var t=typeof s.x==='number'?s.x:Date.parse(s.x);return isFinite(t)&&t<Date.now()}

/* ---------- servidor ---------- */
function api(acao,dados){
 var corpo={};corpo[CAMPO_ACAO]=acao;for(var k in dados)if(Object.prototype.hasOwnProperty.call(dados,k))corpo[k]=dados[k];
 var ctl=typeof AbortController!=='undefined'?new AbortController():null;
 var tm=setTimeout(function(){if(ctl)ctl.abort()},TEMPO_LIMITE);
 function erro(rede){var x=new Error(rede?'rede':'falha');x.rede=rede;return x}
 return fetch(API_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(corpo),credentials:'omit',redirect:'follow',cache:'no-store',signal:ctl?ctl.signal:undefined})
  .then(function(r){
    clearTimeout(tm);if(!r.ok)throw erro(false);
    return r.json().then(function(j){if(!j||typeof j!=='object')throw erro(false);return j},function(){throw erro(false)})},
   function(){clearTimeout(tm);throw erro(true)})}
function txt(r){return r&&(r.mensagem||r.erro)||''}
/* erro passageiro do servidor: não apaga o token */
function passageiro(r){return r&&(r.codigo==='OCUPADO'||r.codigo==='ERRO_INTERNO')}
var MSG_REDE='Não foi possível falar com o servidor. Confira a internet e tente de novo.';
var MSG_FALHA='O servidor não respondeu como esperado. Tente de novo em alguns instantes.';

/* ---------- estilos ---------- */
var CSS=[
'html.asp-trava body>*:not(#asp-gate){visibility:hidden!important}',
'html.asp-trava,html.asp-trava body{overflow:hidden!important}',
'#asp-gate{--v1:#0a3d2e;--v2:#0a4f3b;--v3:#13624a;--ou:#e3b341;--ou2:#f2d27a;--cr:#f5f0e1;--tx:#13261f;--mu:#4c5f57;--bo:#c3d1ca;--er:#b3261e;--ok:#0f6b46;',
' position:fixed;inset:0;z-index:2147483646;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;color:var(--cr);',
' font:16px/1.5 "Public Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:radial-gradient(120% 90% at 0% 0%,#13624a 0%,rgba(19,98,74,0) 55%),radial-gradient(80% 70% at 100% 100%,#0d4a37 0%,rgba(13,74,55,0) 60%),linear-gradient(160deg,#0a4f3b 0%,#0a3d2e 55%,#082f24 100%)}',
'#asp-gate *,#asp-gate *::before,#asp-gate *::after{box-sizing:border-box}',
'#asp-gate .ac-arte{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:.9}',
'#asp-gate .ac-grade{position:relative;min-height:100%;display:grid;grid-template-columns:minmax(0,1.15fr) minmax(380px,480px);grid-template-areas:"lado card";align-content:center;column-gap:clamp(32px,5vw,88px);padding:clamp(28px,5vh,64px) clamp(24px,5vw,80px);max-width:1360px;margin:0 auto;align-items:start}',
'#asp-gate .ac-lado{grid-area:lado;position:sticky;top:clamp(28px,5vh,64px);align-self:start}',
'#asp-gate .ac-hero{grid-area:hero;padding-top:clamp(0px,2vh,24px)}',
'#asp-gate .ac-dest{grid-area:dest;align-self:start}',
'#asp-gate .ac-rod{grid-area:rod;font-size:13px;color:rgba(245,240,225,.62);padding-top:28px}',
'#asp-gate .ac-cartao{grid-area:card;align-self:center}',
'#asp-gate .ac-marca{display:flex;align-items:center;gap:14px;margin:0 0 clamp(24px,5vh,48px)}',
'#asp-gate .ac-logo{display:grid;place-items:center;width:52px;height:52px;border-radius:14px;background:linear-gradient(145deg,#f0c75a,#e3b341 55%,#c99a2e);color:var(--v1);font:800 28px/1 "Archivo",system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25),inset 0 1px 0 rgba(255,255,255,.45)}',
'#asp-gate .ac-marca strong{display:block;font:700 15px/1.2 "Archivo",system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#fff}',
'#asp-gate .ac-marca span{display:block;font-size:13px;color:rgba(245,240,225,.7)}',
'#asp-gate h1.ac-tit{font:800 clamp(38px,4.6vw,62px)/1.02 "Archivo",system-ui,sans-serif;font-stretch:108%;letter-spacing:-.025em;margin:0 0 10px;color:#fff}',
'#asp-gate h1.ac-tit em{font-style:normal;color:var(--ou)}',
'#asp-gate .ac-sub{font-size:clamp(16px,1.3vw,18px);line-height:1.45;color:rgba(245,240,225,.84);margin:0 0 clamp(14px,3vh,28px);text-wrap:balance}',
'#asp-gate .ac-vis{display:grid;grid-template-columns:minmax(0,1fr) minmax(120px,170px);gap:clamp(10px,1.6vw,22px);align-items:center;max-width:760px;margin:0 0 clamp(14px,3vh,28px)}',
'#asp-gate .ac-mapa{display:block;width:100%;height:auto;max-height:clamp(260px,54vh,470px);overflow:visible;filter:drop-shadow(0 18px 30px rgba(0,0,0,.28))}',
'#asp-gate .ac-uf{fill:rgba(245,240,225,.09);stroke:rgba(245,240,225,.42);stroke-width:1;stroke-linejoin:round;animation:asp-acende 10s ease-in-out infinite}',
'#asp-gate .ac-graf{display:grid;gap:10px}',
'#asp-gate .ac-gc{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:9px 12px 8px}',
'#asp-gate .ac-gc span{display:block;font:700 12px/1.2 "Public Sans",system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--ou2);margin-bottom:4px}',
'#asp-gate .ac-gc svg{display:block;width:100%;height:auto}',
'#asp-gate .ac-eixo{stroke:rgba(245,240,225,.25);stroke-width:1}',
'#asp-gate .ac-bar{fill:var(--ou);transform-box:fill-box;transform-origin:50% 100%;animation:asp-barra 3.6s ease-in-out infinite alternate}',
'#asp-gate .ac-bar:nth-child(odd){fill:rgba(245,240,225,.75)}',
'#asp-gate .ac-area{fill:rgba(227,179,65,.16)}',
'#asp-gate .ac-linha{fill:none;stroke:var(--ou);stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:100;stroke-dashoffset:0;animation:asp-linha 6s ease-in-out infinite}',
'#asp-gate .ac-ponto{fill:#fff;animation:asp-ponto 6s ease-in-out infinite}',
'#asp-gate .ac-anel0{fill:none;stroke:rgba(245,240,225,.18);stroke-width:7}',
'#asp-gate .ac-anel{fill:none;stroke:var(--ou);stroke-width:7;stroke-linecap:round;stroke-dasharray:68 100;animation:asp-anel 6s ease-in-out infinite}',
'#asp-gate .ac-tr1{fill:rgba(245,240,225,.75)}#asp-gate .ac-tr2{fill:rgba(227,179,65,.7)}',
'#asp-gate .ac-tr1,#asp-gate .ac-tr2{transform-box:fill-box;transform-origin:0 50%;animation:asp-trilho 3.6s ease-in-out infinite alternate}#asp-gate .ac-tr2{animation-delay:.6s}',
'#asp-gate .ac-dest ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,max-content));gap:10px}',
'#asp-gate .ac-dest li{display:inline-flex;gap:10px;align-items:center;padding:7px 14px 7px 7px;border-radius:999px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:#fff;font:600 14.5px/1.2 "Public Sans",system-ui,sans-serif}',
'#asp-gate .ac-ico{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:rgba(227,179,65,.14);color:var(--ou);border:1px solid rgba(227,179,65,.35)}',
'#asp-gate .ac-ico svg{width:17px;height:17px}',
/* cartão */
'#asp-gate .ac-cx{background:#fff;color:var(--tx);border-radius:22px;padding:30px 30px 24px;box-shadow:0 30px 80px rgba(0,0,0,.38),0 2px 0 rgba(255,255,255,.6) inset;position:relative}',
'#asp-gate .ac-cx::before{content:"";position:absolute;left:30px;right:30px;top:0;height:4px;border-radius:0 0 6px 6px;background:linear-gradient(90deg,var(--ou),#f2d27a,var(--ou))}',
'#asp-gate .ac-cx h2{font:800 24px/1.2 "Archivo",system-ui,sans-serif;margin:4px 0 4px;color:var(--v1);letter-spacing:-.01em}',
'#asp-gate .ac-cx .ac-lead{margin:0 0 18px;color:var(--mu);font-size:15px}',
'#asp-gate .ac-abas{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;background:#eef3f0;border-radius:12px;margin:0 0 22px}',
'#asp-gate .ac-abas button{min-height:42px;appearance:none;border:0;background:transparent;border-radius:9px;padding:10px 8px;font:700 15px/1.2 "Public Sans",system-ui,sans-serif;color:var(--mu);cursor:pointer;transition:background .2s,color .2s,box-shadow .2s}',
'#asp-gate .ac-abas button[aria-selected="true"]{background:#fff;color:var(--v1);box-shadow:0 1px 3px rgba(10,61,46,.18)}',
'#asp-gate .ac-abas button:hover{color:var(--v1)}',
'#asp-gate form{margin:0}',
'#asp-gate .ac-cp{margin:0 0 14px}',
'#asp-gate .ac-lin{display:grid;grid-template-columns:minmax(0,1fr) 96px;gap:12px}',
'#asp-gate .ac-lin2{display:block}',
'#asp-gate label.ac-r{display:block;font-weight:700;font-size:14px;margin:0 0 6px;color:var(--tx)}',
'#asp-gate .ac-ob{color:var(--er);font-weight:700}',
'#asp-gate input[type=text],#asp-gate input[type=email],#asp-gate input[type=password],#asp-gate select{width:100%;font:16px/1.3 "Public Sans",system-ui,sans-serif;color:var(--tx);padding:11px 12px;border:1.5px solid var(--bo);border-radius:10px;background:#fff;transition:border-color .15s,box-shadow .15s;min-height:46px}',
'#asp-gate select{appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%278%27%3E%3Cpath d=%27M1 1l5 5 5-5%27 fill=%27none%27 stroke=%27%230a4f3b%27 stroke-width=%272%27/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center;padding-right:34px}',
'#asp-gate input:hover,#asp-gate select:hover{border-color:#8fa69c}',
'#asp-gate input:focus,#asp-gate select:focus{outline:none;border-color:var(--v2);box-shadow:0 0 0 3px rgba(227,179,65,.55)}',
'#asp-gate [aria-invalid="true"]{border-color:var(--er)!important;background:#fffafa}',
'#asp-gate .ac-aj{display:block;font-size:12.5px;color:var(--mu);margin-top:5px}',
'#asp-gate .ac-se{position:relative}',
'#asp-gate .ac-se input{padding-right:84px}',
'#asp-gate .ac-se .ac-ver{position:absolute;right:6px;top:50%;transform:translateY(-50%);appearance:none;border:0;background:transparent;color:var(--v2);font:700 13px/1 "Public Sans",system-ui,sans-serif;padding:9px 8px;border-radius:8px;cursor:pointer}',
'#asp-gate .ac-se .ac-ver:hover{background:#eef3f0}',
'#asp-gate .ac-med{display:flex;align-items:center;gap:10px;margin-top:7px}',
'#asp-gate .ac-med .ac-b{flex:1;display:grid;grid-template-columns:repeat(4,1fr);gap:4px}',
'#asp-gate .ac-med .ac-b i{height:5px;border-radius:3px;background:#e3e9e6;transition:background .2s}',
'#asp-gate .ac-med[data-n="1"] .ac-b i:nth-child(-n+1){background:#c0392b}',
'#asp-gate .ac-med[data-n="2"] .ac-b i:nth-child(-n+2){background:#d98a1c}',
'#asp-gate .ac-med[data-n="3"] .ac-b i:nth-child(-n+3){background:#5f9e3a}',
'#asp-gate .ac-med[data-n="4"] .ac-b i{background:#0f6b46}',
'#asp-gate .ac-med span{font-size:12.5px;font-weight:700;color:var(--mu);min-width:62px;text-align:right}',
'#asp-gate .ac-ck{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.45;color:var(--tx);margin:4px 0 14px;cursor:pointer}',
'#asp-gate .ac-ck input{flex:none;width:20px;height:20px;margin:1px 0 0;accent-color:var(--v2);cursor:pointer}',
'#asp-gate .ac-ck input:focus-visible{outline:3px solid var(--ou);outline-offset:2px}',
'#asp-gate .ac-lgpd{font-size:13px;line-height:1.5;color:var(--mu);background:#f5f8f6;border:1px solid #e1e9e5;border-radius:10px;padding:11px 12px;margin:2px 0 10px}',
'#asp-gate .ac-lgpd a{color:var(--v2);font-weight:700}',
'#asp-gate .ac-msg{min-height:0;margin:0 0 12px;font-size:14px;font-weight:600;border-radius:10px}',
'#asp-gate .ac-msg:not(:empty){padding:10px 12px}',
'#asp-gate .ac-msg.ac-e:not(:empty){color:var(--er);background:#fdeceb;border:1px solid #f3c2be}',
'#asp-gate .ac-msg.ac-s:not(:empty){color:var(--ok);background:#e8f5ee;border:1px solid #bfe0cd}',
'#asp-gate .ac-bt{position:relative;display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:50px;appearance:none;border:0;border-radius:12px;background:linear-gradient(180deg,#0f5d45,#0a4f3b);color:#fff;font:700 16px/1.2 "Public Sans",system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 18px rgba(10,79,59,.28);transition:transform .15s,box-shadow .15s,filter .15s}',
'#asp-gate .ac-bt:hover{filter:brightness(1.08);box-shadow:0 8px 22px rgba(10,79,59,.34)}',
'#asp-gate .ac-bt:active{transform:translateY(1px)}',
'#asp-gate .ac-bt[disabled]{cursor:progress;filter:saturate(.6) brightness(.95)}',
'#asp-gate .ac-bt .ac-gi{display:none;width:18px;height:18px;border:2.5px solid rgba(255,255,255,.35);border-top-color:#fff;border-radius:50%;animation:asp-gira .8s linear infinite}',
'#asp-gate .ac-bt[aria-busy="true"] .ac-gi{display:inline-block}',
'#asp-gate .ac-ln{appearance:none;border:0;background:none;color:var(--v2);font:700 14px/1.3 "Public Sans",system-ui,sans-serif;text-decoration:underline;text-underline-offset:3px;padding:8px 4px;cursor:pointer;border-radius:6px}',
'#asp-gate .ac-ln:hover{color:var(--v1)}',
'#asp-gate .ac-pe{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 14px}',
'#asp-gate .ac-pe .ac-ck{margin:0}',
'#asp-gate .ac-cent{text-align:center;margin-top:10px}',
'#asp-gate .ac-seg{display:flex;align-items:center;gap:8px;justify-content:center;margin-top:16px;padding-top:14px;border-top:1px solid #e8eeeb;font-size:12.5px;color:var(--mu)}',
'#asp-gate .ac-seg svg{width:14px;height:14px;color:var(--v3)}',
'#asp-gate .ac-volta{display:inline-flex;align-items:center;gap:6px;margin:-4px 0 8px;padding-left:0}',
'#asp-gate .ac-passos{font:700 12px/1 "Public Sans",system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--v3);margin:0 0 6px}',
'#asp-gate input.ac-cod{letter-spacing:.5em;font:700 22px/1 ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;text-align:center;padding-left:.5em}',
'#asp-gate :focus-visible{outline:3px solid var(--ou);outline-offset:2px}',
'#asp-gate .ac-so{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
'#asp-gate.ac-carregando .ac-grade{display:none}',
'#asp-gate .ac-espera{display:none;position:absolute;inset:0;place-items:center;text-align:center}',
'#asp-gate.ac-carregando .ac-espera{display:grid}',
'#asp-gate .ac-espera p{margin:16px 0 0;color:rgba(245,240,225,.85);font-weight:600}',
'#asp-gate .ac-espera .ac-logo{margin:0 auto;animation:asp-pulsa 1.6s ease-in-out infinite}',
/* animações */
'@keyframes asp-sobe{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}',
'@keyframes asp-gira{to{transform:rotate(360deg)}}',
'@keyframes asp-pulsa{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}',
'@keyframes asp-acende{0%,14%,100%{fill:rgba(245,240,225,.09)}4%,9%{fill:rgba(227,179,65,.78)}}',
'@keyframes asp-barra{from{transform:scaleY(.55)}to{transform:scaleY(1)}}',
'@keyframes asp-linha{0%{stroke-dashoffset:100}45%,88%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}',
'@keyframes asp-ponto{0%,40%{opacity:0}48%,88%{opacity:1}100%{opacity:0}}',
'@keyframes asp-anel{0%{stroke-dasharray:0 100}45%,85%{stroke-dasharray:68 100}100%{stroke-dasharray:0 100}}',
'@keyframes asp-trilho{from{transform:scaleX(.6)}to{transform:scaleX(1)}}',
'#asp-gate .ac-an{animation:asp-sobe .7s cubic-bezier(.2,.7,.2,1) both}',
'#asp-gate .ac-an1{animation-delay:.05s}#asp-gate .ac-an2{animation-delay:.14s}#asp-gate .ac-an3{animation-delay:.23s}#asp-gate .ac-an4{animation-delay:.32s}#asp-gate .ac-an5{animation-delay:.18s}',
'#asp-gate .ac-painel{animation:asp-sobe .35s ease-out both}',
'@media (prefers-reduced-motion:reduce){#asp-gate *,#asp-gate *::before,#asp-gate *::after{animation:none!important;transition:none!important}#asp-gate .ac-bt[aria-busy="true"] .ac-gi{animation:asp-gira 1.6s linear infinite!important}}',
/* responsivo */
'@media (max-width:920px){#asp-gate .ac-grade{grid-template-columns:minmax(0,1fr);grid-template-areas:"hero" "vis" "card" "dest" "rod";grid-template-rows:auto;padding:22px 18px 28px;max-width:640px}',
' #asp-gate .ac-lado{display:contents}#asp-gate .ac-cartao{align-self:stretch;margin:0 0 24px}',
' #asp-gate .ac-hero{padding-top:0}#asp-gate .ac-marca{margin-bottom:22px}',
' #asp-gate .ac-hero{grid-area:hero}#asp-gate .ac-vis{grid-area:vis;margin:0 0 22px}#asp-gate .ac-dest{grid-area:dest}#asp-gate .ac-sub{margin-bottom:18px}#asp-gate .ac-mapa{max-height:360px}#asp-gate .ac-rod{text-align:center}}',
'@media (max-width:560px){#asp-gate .ac-dest ul{display:flex;flex-wrap:wrap;gap:8px}#asp-gate .ac-dest li{font-size:13.5px;padding:5px 12px 5px 5px}#asp-gate .ac-ico{width:28px;height:28px}',
' #asp-gate .ac-vis{grid-template-columns:minmax(0,1fr) 112px;gap:8px}#asp-gate .ac-mapa{max-height:320px}#asp-gate .ac-graf{gap:6px}#asp-gate .ac-gc{padding:6px 8px 5px;border-radius:10px}#asp-gate .ac-gc span{font-size:10.5px;margin-bottom:2px}',
' #asp-gate .ac-cx{padding:24px 18px 18px;border-radius:18px}#asp-gate .ac-cx::before{left:18px;right:18px}',
'#asp-gate .ac-logo{width:44px;height:44px;font-size:24px;border-radius:12px}',
' #asp-gate h1.ac-tit{font-size:clamp(32px,9.6vw,42px)}}',
'@media (max-width:370px){#asp-gate .ac-lin{grid-template-columns:minmax(0,1fr) 84px;gap:8px}#asp-gate .ac-abas button{font-size:14px}}',
/* botão de usuário */
'#asp-user{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:2147483645;display:flex;align-items:center;gap:2px;padding:3px 3px 3px 12px;border-radius:999px;background:rgba(10,61,46,.92);color:#f5f0e1;font:600 13px/1.2 "Public Sans",system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.22);backdrop-filter:blur(6px);opacity:.82;transition:opacity .2s}',
'#asp-user:hover,#asp-user:focus-within{opacity:1}',
'#asp-user .ac-ola{max-width:16ch;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-right:8px}',
'#asp-user button{appearance:none;border:0;border-radius:999px;background:#e3b341;color:#0a3d2e;font:700 13px/1 "Public Sans",system-ui,sans-serif;padding:7px 12px;cursor:pointer}',
'#asp-user button:hover{background:#f0c75a}',
'#asp-user button:focus-visible{outline:3px solid #fff;outline-offset:2px}',
'@media (min-width:1500px){#asp-user{left:auto;bottom:auto;top:10px;right:10px}}',
'@media print{#asp-user{display:none!important}}'
].join('\n');

/* ---------- ícones ---------- */
var IC={
 graf:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-7"/><path d="M16 7h4v4"/></svg>',
 esc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10l9-6 9 6"/><path d="M5 10v9h14v-9"/><path d="M10 19v-5h4v5"/><path d="M3 21h18"/></svg>',
 alvo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><path d="M21 3l-6.5 6.5"/></svg>',
 doc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>',
 cad:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
 set:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>'
};
/* fundo: malha de pontos e curvas suaves */
function arte(){
 return '<svg class="ac-arte" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">'+
  '<defs><pattern id="asp-pt" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.3" fill="#f5f0e1" fill-opacity=".09"/></pattern></defs>'+
  '<rect width="1440" height="900" fill="url(#asp-pt)"/>'+
  '<g fill="none" stroke="#f5f0e1" stroke-opacity=".06" stroke-width="1.2"><path d="M-40 760C220 690 360 820 620 760S1000 610 1480 700"/><path d="M-40 810C240 740 380 870 640 810S1020 660 1480 750"/><path d="M-40 860C260 790 400 920 660 860S1040 710 1480 800"/></g>'+
  '</svg>'}

/* mapa do Brasil (27 UFs), simplificado a partir da geometria do painel */
var MAPA={"w":600,"h":581,"p":{"11":"M167 273l4 1l4 6l12-1l5 3l4-3l2-6l3-3l0-4l4-4l-2-1l-1-5l-2-1l0-4l3-3l-1-4l-5 0l-2-2l-16 0l2-8l-2-4l1-5l-1-2l2-1l-3-6l2 0l-1-2l2-3l-4-3l-3 3l-3-2l-1-3l-2 1l0-4l-3 0l-3-5l-2-1l-10 0l-3 5l-2 0l0 4l-1 2l-2 1l0 3l-11 1l0 3l-3 3l-1 0l-1-3l-3 1l0 2l-2 0l-3 2l-2-2l-7-1l-1 4l-4 3l5 1l10-3l3 2l2-2l2 2l0 6l-2 5l2 6l-2 4l1 4l2 0l-1 3l2 0l1 4l3 0l0 2l1 0l1-1l0 2l3 0l0 2l3 3l5 0l2-2l7 4l2-1l6 6l2-1l3 2z","12":"M99 222l7 4l0 1l-6 4l-5 2l-4 5l-5-1l-3 5l-7 2l-1-2l-6-1l-10 0l-6 2l-3-2l-1 1l0-18l1-1l-1-2l1-2l-1 0l-9 8l-14 0l1-3l-2 0l0-4l-7-1l-7 0l3-4l1-3l-3-4l-2-1l0-2l-3-2l-2-5l-2-2l1-2l-4-3l1-1l-1-2l4-1l-1-3l17 7l37 4l20 18l22 9z","13":"M229 188l-1 4l-3 3l2 4l-3 9l2 0l-1 1l-46 0l-2-1l-4 3l-2-2l-1-3l-2 1l0-4l-3 0l-4-6l-11 0l-3 5l-2 0l0 4l-3 3l0 3l-10 0l-4 7l-1 0l-1-3l-3 1l0 2l-2 0l-3 2l-2-2l-7-1l-1 4l-4 3l-27-12l-20-18l-37-4l-17-7l2-5l7-4l-1-7l4-5l2-9l13-8l4-1l0 1l5-2l5 0l2-3l2 0l0-1l1 1l4-1l2 3l1-1l1 1l1-1l8-47l-3-5l1-2l-1-2l-6-5l0-11l6-1l2-1l2 1l3 0l-1-1l1-3l-2-2l-8-1l0-9l5-1l19 1l-1-2l0-2l4 2l3-3l2 0l3-3l2 5l2 3l1 8l3-1l8 7l3 0l3-2l4-2l2 2l-2 3l1 1l2-1l1-3l2 0l1-4l1 1l3-3l1 1l5-4l1 2l4-4l1-5l5-1l4-2l4 0l1 2l5 2l-2 5l3 2l3 7l-2 7l2 6l3 6l-1 3l0 2l-2 1l-1 0l0 1l7 5l1 4l4 1l3 2l-3-4l2-8l1-2l5-2l3 1l2 4l3 0l1-1l2-1l-1-3l5-11l17 0l0 9l2 1l1 4l3 3l2 3l2 2l2-2l1 4l8 5l4 0l2 3l4 2l-1 2l2 0l8-2l-5 6l1 0l-27 60l-3 3l0 3l4 4l1 3z","14":"M136 17l6 0l3 4l1-1l3 0l0-1l2 2l1-2l4 1l-1 1l4 4l2-2l1 1l0-6l3 1l1-3l5 2l2-2l1 1l2-2l3 0l1-2l3-1l0-1l4 0l2-3l4-3l-2-4l9-1l2 4l-1 4l-2 3l6 1l2 1l-1 3l3 4l-2 3l-3 2l1 3l-3 5l0 6l1 4l3 2l-1 5l2 1l-1 1l2 1l5 5l5 2l0 15l-17 0l-5 11l1 3l-2 1l-1 1l-3 0l-2-4l-3-1l-5 2l-1 2l-2 8l3 4l-3-2l-4-1l-1-4l-7-5l0-1l1 0l2-1l0-2l1-3l-3-6l-2-6l1-9l-5-7l2-5l-5-2l-1-2l-4 0l0-4l-5 1l-5-2l1-4l-3-5l0-7l-9-9l1-1l3 2z","15":"M372 152l6-5l3-1l4-7l3-3l1-4l5-8l0-3l1 0l-1-2l4-3l0-4l2-1l1-5l-2-1l3-2l1-9l-2 2l0-3l-1 3l1-4l-2 3l-1-2l0 1l-1-1l1-2l-2 2l0-1l-2 1l1-3l-2 2l0-1l-1 1l-1-3l-1 2l0-2l-1 1l-1-2l-1 2l0-2l-1 1l0-1l-1-1l-2 1l0-1l-2 0l-1 2l-1-3l-1 2l0-1l-1 2l-1-2l-1 2l-7-3l1-4l-7 0l-7-4l-4-5l-6 0l0-3l-1-2l-4 2l-4 6l-7 4l-7 10l0 4l-6 3l-1-1l-4-2l0-2l-2-1l1-4l-2 0l-1-4l-3-2l-4-8l1-5l-4-3l-1-3l1-2l-2 0l0-2l-2 1l0-1l-6-2l-1-2l-3-2l-5 0l-1-8l-3-4l-5 1l-1 1l-4 1l-4-2l-1 3l-1-1l0 2l3 3l0 2l-1 1l-7-2l-5 2l-3-1l-1-2l-2 2l-1-1l-4 4l-3 0l-3 1l0 2l-5-1l-1 2l-2 0l1 3l-3-1l-2 2l-1-1l0 24l2 1l1 4l3 3l0 2l4 3l2-2l1 4l8 5l4 0l2 3l4 2l-1 2l2 0l8-2l-5 6l1 0l-27 60l-3 3l0 3l4 4l8 16l-1 3l2 5l5 2l3 3l-1 1l4 1l1 2l94 7l2-8l5-6l2-1l5-10l1-5l-3-4l3-5l-1-4l8-4l3-5l1 0l0-3l2-1l-1-1l2-1l-1-3l2-2l-4-3l-5-1l8-6z","16":"M339 46l2 1l2 5l4 1l0 11l-2 4l-5 2l-4 6l-7 4l-7 10l0 4l-2 2l-3-1l-1 2l-1-1l-4-2l0-2l-2-1l1-4l-2 0l-1-4l-3-2l-4-8l1-5l-4-3l0-5l-2 0l0-2l-2 1l0-1l-3 0l-3-3l-3-2l-6-1l-1-6l-1-4l2 0l1 2l7 2l6-3l3 2l3-2l1 2l0 1l5 0l5-5l3-10l6-9l4-4l2-6l7 9l0 11l5 15l3-1z","17":"M383 174l1-2l-3-12l-4-1l-1-3l-4 1l-2-2l-6 3l5 1l4 3l-2 2l1 3l-2 1l1 1l-2 1l0 3l-1 0l-2 1l-1 4l-8 4l1 4l-3 5l3 4l-1 5l-5 10l-2 1l-5 6l-5 16l-3 4l0 6l-2 6l2 2l-1 2l1 2l-1 5l1 3l-1 3l1 3l2 1l2-5l3-2l-2 4l0 3l13 6l0-3l4-4l2 2l2-2l3 4l0 4l2-3l1 2l4-2l0 2l1-1l3 2l3 2l0-6l2 2l3 1l8-5l4 1l1-3l1 3l3-1l-3 0l1-5l2-2l-2 0l-1-2l-1-4l3-2l-3-1l1-4l4 0l-6-1l-2-4l5-5l1-4l5-3l2-3l0-1l-1 1l-9-1l-2-6l-2-1l2-3l-3-1l-3-6l-2 0l3-3l0-4l1-3l4-1l1-3l-2-3l-6 2l-7-9l-1 0l1-2l-2 0l-1-1l3-4l1-8z","21":"M375 150l3-3l3-1l4-7l3-3l1-5l5-7l0-3l1 0l-1-2l4-3l0-4l2-1l1-5l-2-1l3-2l0-6l2-3l1 3l1-3l-1 3l1-1l0 2l1-2l0 2l-1 0l2-3l0 5l2-3l0 2l1-1l0 1l1-1l-1 3l3-3l0 2l-2 2l2-1l-1 3l3-4l1 1l0-2l0 2l0-1l0 1l2 0l2-1l-1 2l1 0l0 1l2-1l-1 1l1-1l0 1l-2 0l0 1l2 0l-3 2l3-2l0 2l0-2l1 0l-1 2l2 0l-1 1l1-1l1 2l-1 2l2 1l0 3l1 2l4-2l-1 1l2 0l0 2l5-6l2 3l4 0l11 5l9 0l-1 2l1 2l-5 7l-5 0l-7 11l2 4l-1 5l2 6l0 2l-4 4l0 7l4 4l-2 5l-1 1l-6 1l-4-2l-5 1l-4 5l-4 2l-1 3l-2-1l-10 5l-4 14l-3 4l3 9l-2 11l-2-1l-5 0l-2-6l-2-1l2-3l-3-1l-3-6l-2 0l3-3l0-4l1-3l4-1l1-5l-3-1l-5 2l-7-9l-1 0l1-2l-2 0l-1-2l3-3l2-10l-2-11l-5-3l0-1l-5 0l-2-2l-6 3l11-8z","22":"M479 201l3-1l0-3l0-2l-1-1l0-2l-1-2l2-2l3-8l-5-3l-3-9l0-12l-5-5l1-3l-1-2l3-5l-1-2l-2-1l0-4l-1-1l1-3l-2-1l2-5l-1-2l-3 0l-4-3l-1 2l1 2l-2 3l-2 1l-1 3l-5 0l-7 11l2 4l-1 5l2 6l0 2l-4 4l0 7l4 4l-2 5l-1 1l-6 1l-4-2l-6 2l-3 4l-4 2l-1 3l-2-1l-9 5l-5 14l-3 4l3 9l-2 11l2 0l3-2l2 5l0 3l3 3l4 1l5-4l4-2l3 2l6-9l1-3l-2-1l-1-3l5-5l3 3l4-1l1 2l2 2l8-5l6-1l1-3l3-1l2-4l3-1l3-4l1 1l1-1l1-2z","23":"M486 120l6 1l9 5l9 7l2 1l7 7l6 6l4 1l1 2l-6 2l-7 15l-5 4l-2 3l2 0l-3 4l1 2l-2 1l2 2l-1 2l2 2l0 2l-6 6l-2 0l0-1l-9-7l-5 1l-2-1l-2 1l-2-1l2-7l-5-3l-3-9l0-12l-5-5l1-3l-1-2l3-5l-1-2l-2-1l0-4l-1-1l1-3l-2-1l2-5l-1-2l15-2z","24":"M541 174l3-2l0 2l3 0l1 1l5-1l7 2l3-1l-4-15l-3-4l-2-1l-6-2l-10 1l-4-2l-3 0l-1-2l-6 2l-7 15l-5 4l-1 2l2 0l-1 1l5 2l6-4l0-1l8-3l0 2l-4 6l0 2l3 0l0 2l4-2l0 2l2-1l2 3l3-2l-1-3l2 0l-1-3z","25":"M525 190l1-2l4-1l3 2l1 1l-3 2l0 2l-3 3l3 0l0 3l3 2l5-3l0-2l3-1l0-1l6 0l7-3l1-3l5 0l2 2l2 0l0-6l-2-10l-3 1l-7-2l-5 1l-1-1l-3 0l0-2l-3 1l-1 2l2 2l-2 0l1 3l-3 2l-2-3l-2 1l0-2l-4 2l0-2l-3 0l1-5l3-3l-1-2l-7 3l0 1l-6 4l-5-2l1-1l-2 0l1 1l-3 4l1 2l-2 3l2 0l-1 2l2 2l-2 5l2 2l3-1l1 2l3 0l7-5z","26":"M476 210l2 4l3 1l-2 4l2 1l4-2l2-5l4 0l1-3l3-1l0-2l4-2l2 3l7 1l2 3l1-2l1 0l0 2l3 1l1 4l7-7l1 2l3 0l3 4l2 0l2 2l1-2l5 1l5-2l-1-1l2-2l4-2l2 1l4-1l4 1l2-5l1-2l-1 0l1 0l2-6l0-6l-4-3l-2-1l-4 1l0 3l-7 3l-6 0l0 1l-3 1l0 2l-5 3l-3-2l0-3l-3 0l3-3l0-3l3-1l-4-3l-4 1l0 2l-8 5l-3 0l-1-2l-3 1l-2-2l-4 3l-2 0l0-2l-5-2l0-1l-4-2l-5 0l-2-1l-2 1l-2-1l-3 3l1 2l0 2l2 1l-1 5l-11 8l3 0l2 2z","27":"M519 215l4-5l1 2l3 0l3 4l2 0l2 2l1-2l4 1l6-2l-1-1l3-3l6 0l3-1l4 1l-18 24l-1-2l-1 1l-1-3l-4-2l-1-2l-18-8l0-2l3-2z","28":"M535 229l4 2l1 3l1-1l1 2l-6 3l-7 11l-3 1l-4 0l-3-2l1-3l-2-1l-2-3l0-3l6 0l-1-4l2-2l-1-5l-3-1l0-6l15 7l1 2z","29":"M501 208l7 1l2 3l2-2l0 2l3 1l1 6l3 1l0 6l3 1l1 5l-2 2l1 4l-3 1l-3-1l0 3l4 4l-1 3l3 2l4 0l3-1l-11 17l-4 5l-2 1l-2-1l-5 5l1 6l-1 1l1 3l-2 11l3 17l-5 20l1 8l-7 6l-1 4l-8-6l0-4l-6-4l2-8l3 0l1-1l-2-1l1-3l2 0l4-4l0-3l0-1l-4-2l-1-1l-5 0l-3-3l-5 2l-3 0l0-4l-7-6l-4 1l-1-1l-3 0l-8-6l-4 0l-5 2l-4-2l0-6l-7-1l-5 3l-6 5l-7 3l-2 2l-4 1l-1 2l-1-1l2-3l-1-3l1-6l1-1l-5-4l0-6l1-1l-1-3l3-2l-3 1l-1-1l1-4l2-1l-3 0l1-5l2-2l-2 0l-1-2l-1-4l3-2l-3-1l1-4l4 1l-6-2l-2-4l5-5l1-4l5-3l2-3l0-1l1-1l3 5l0 1l1 3l6 3l5-4l4-2l3 2l1-4l2 1l4-7l0-2l-2-1l-1-3l5-5l3 3l4-1l1 2l2 2l8-5l6-1l1-3l3-1l2-4l4 0l2 2l1 0l2 4l2 1l-2 4l2 1l4-2l2-5l4 0l1-3l3-1l0-2l4-2l2 3z","31":"M383 349l2-2l-1-3l2-3l-1-2l-3 0l0-2l6-6l-2-5l-3-2l2-7l7-2l-1-4l-1-1l2-3l-2-2l0-2l7-1l-1-3l1-2l3 4l4-1l0 2l-2 3l1 1l12-8l2 0l7-6l6-2l6 2l-2 5l5 2l6-3l3 1l7 6l4 0l1 1l4-1l7 6l0 4l9-1l2 2l5 0l1 1l4 2l0 1l0 3l-4 4l-2 0l-1 3l2 1l-4 1l-1 2l0 4l-1 2l6 4l0 4l-4-1l-3 2l-3-1l2 3l-4 0l-2 4l3 0l-1 3l2 2l-4 0l0 1l3 2l-1 1l2 2l0 4l-4 3l0 3l-2 1l-1 4l-5 0l-1 2l0 5l-2 4l-3 1l1 1l-4 8l2 2l-12 5l-2-1l-8 1l-19 6l-5 3l-1-1l-2 1l-1-2l0 2l-2 0l2 1l-1 2l-8 0l0-2l-2-1l1 0l0-2l-5-4l2-2l-2-1l2-1l-1-3l2-5l-2-2l-5 1l-3-8l2-3l-3-3l1-4l-3-3l-3 1l-3-1l-1 2l-1-1l-2 1l-2-1l0 1l-8 1l-1 4l-1-4l-4 2l-1-3l1-2l-4-1l-5 0l-9-2l-8 4l0-5l2-2l-1-2l2 0l0-3l4-2l4-6l4-2l3 1l4-2l2 2l3-4l3-1l2 1l8-1l5 3l7-5z","32":"M472 375l5-9l-2-4l1-1l-4-2l1-1l4 0l-2-2l1-3l-3 0l1-2l1-2l4 0l-1-3l2 1l3-2l4 1l8 5l-1 8l1 8l-2 4l-3 2l-6 13l-1 0l-2 3l-2 0l-2 6l-11-2l0-4l-3-2l1-4l0-1l1-3l5 0l2-4z","33":"M430 422l1 1l-2 1l-2-1l3-1zM426 419l3-1l1-3l-7 0l-2-3l15-5l8-1l2 1l12-5l-2-2l4-8l-1-1l3-1l2-3l2 2l0 4l11 3l-2 3l1 6l-3 3l-8 3l-3 3l0 3l1 0l-2 2l0 2l-5-1l-10 0l-1 0l2-3l-1-1l-3 2l2 1l-1 2l-3-1l2 1l-4 1l-6 0l1-1l5 1l-4-3l-6 3l0-1l-2 0l1-1l-1 0l-1 1l-3 1l-1 2l1 0l0 1l2-1l0 1l-1 1l-2 0l-2-2l1-4l5-1z","35":"M394 403l1 3l-2 1l2 1l-2 2l5 4l0 2l-1 0l2 1l0 2l8 0l1-2l-2-1l2 0l0-2l1 2l2-1l1 1l9-4l2 3l6 0l1 1l-1 2l-8 2l-1 4l2 2l-2 0l-3 3l-5 1l0 3l-7-1l-3 1l-2 3l-2-1l-6 4l-3 3l-11 7l-2 4l-3 2l2-1l-3-1l-1-3l-1 2l-1-2l-2 2l0-1l1-4l-1-1l-6 0l-5 0l2-5l-6-8l0-6l-1-4l-4-1l-1-3l-3 1l-6-1l-2 1l-2-2l-5-2l-7 0l-5-2l-2 2l-5-2l-2 1l-3-1l-2 2l1-3l7-4l6-7l0-3l2-1l1-2l0-3l4-3l0-4l4-5l4-1l1-3l7-4l7 2l11 1l-1 2l1 3l3-3l2 5l1-4l8-1l0-1l2 1l2-1l1 1l1-2l3 1l3-1l3 3l-1 4l3 3l-2 3l3 8l5-1l2 2l-2 5zM414 432l1 3l-3-1l2-2z","41":"M360 445l7 1l1 1l-2 4l1 1l2-2l1 2l1-2l1 3l3 1l-6 6l-3 5l-8 0l-6 4l-5-3l-4 1l-1-1l-1 1l-3-2l-2 4l-6 0l-2 1l-1 2l1 3l-2 1l-2-2l-5 0l-4-2l-8-2l-5 1l-3-2l-4 1l-3-3l-2-7l-3-1l0 1l0-2l-1 1l-3 0l-1 2l-2-2l-1-2l3-4l3-12l-2-3l4-3l2-7l3-2l2-6l9-6l4 1l2-1l5 2l2-2l5 2l7 0l5 2l2 2l2-1l6 1l3-1l1 3l4 1l1 4l0 6l6 8l-2 5l4-1z","42":"M311 472l8 2l5 0l2 2l2-1l-1-3l1-2l2-1l6 0l2-4l3 2l1-1l1 1l4-1l5 3l6-4l8 0l1 3l1 1l-3 7l1 1l0 5l2 0l-2 2l1 1l-1 2l3-1l1 1l-2 5l-2 1l-2 10l-8 5l-6 7l-3-2l-3 1l2 1l-2-1l3-2l0-5l2-3l2 0l-2-2l-5 0l0 1l-7-2l-4-6l-10-7l-4 0l-2-3l-2-1l-1 1l0-1l-2 1l-1-1l-4 1l-2-2l-2 1l-1-3l-4 3l-1-2l-1 0l0 1l-5 0l2-4l-1-4l2-6l5 0l3 2l5-1l4 2z","43":"M289 554l3 2l2 5l6 3l6-3l-1-1l1-2l2-1l-1 2l2 4l-2 3l-2 2l-2-2l-2 1l-2 4l-1-1l-1 2l0-1l-1 7l-1-1l0 2l0 1l2 1l9-7l4-6l3-8l3-3l0-1l-1 0l1-1l-1-1l-1 1l2 0l-2 0l2-1l-2-1l0-2l3-1l1-6l5 0l0-2l2-1l-1-2l2-1l0-4l2 3l-1-4l2-2l0 1l1-2l-3-1l0-4l1 3l3 1l0 2l2 0l0-1l3-1l1-1l1 4l-1 0l0-2l0 1l-1-1l0 6l-4 2l0 2l-3 1l-1 6l-2 1l-1-1l0 2l0-1l-3 3l-3 1l1 0l-1 1l-3-1l1 2l-1 3l3-3l7-4l7-7l8-11l4-10l5-7l-3-2l-3 1l2 1l-2-1l3-2l0-5l2-3l2 0l-2-2l-5 0l0 1l-7-2l-4-6l-10-7l-4 0l-2-3l-5 0l-1-1l-4 1l-2-2l-2 1l-1-3l-4 3l-1-2l-3 2l-5-1l-2 2l-1-1l-2 3l-2-1l-3 3l-2-1l-2 4l-2 0l0 1l-2 0l-3 4l-5 2l1 1l0 1l-3 0l0 1l-2 1l0 1l-4 3l-2 4l-2 1l-3 5l-12 11l2 1l4 0l2-3l4 0l11 11l0 4l5-2l2-2l5 7l2 1l1-1l2 2l4 1l2 3l7 4z","50":"M290 345l3 2l9 0l-1 1l0 3l5 1l-3 2l1 2l7 1l1 2l18 6l3 3l-2 4l1 6l-1 2l-4 1l-4 5l0 4l-4 3l0 3l-1 2l-2 1l0 3l-6 7l-16 11l-2 6l-3 2l-2 7l-3 2l-5-4l-6 3l-5-1l0-4l-2-3l0-4l-2-5l1-3l-3-6l-6 0l-2-3l-4 3l-1-1l-2 1l-3-1l-4 0l-4-2l-2 1l-3-2l1-2l-1 0l1-3l-1-2l2-3l-1-1l1-5l-1-1l1-1l-2 0l2-1l-1-1l-1 1l0-4l-3-4l5-3l-4-3l5-11l1-1l-1-1l3-10l2 0l-2-2l-3-8l1 0l0 2l4 3l5-3l5-6l4 0l5-2l14 7l4 0l4-3l4 3l3 0l1-2l5-4l0 6l-3 1l-1 2l1 1z","51":"M256 218l87 7l-6 12l0 6l-2 6l2 2l-1 2l1 2l-1 5l1 3l-1 3l1 3l2 1l-2 3l0 4l-3 6l0 5l-2 3l-2 9l-2 2l-1-1l-3 2l-2 1l0 5l-3 5l-5 1l-2 3l-5 3l1 4l-5 4l-3 7l-1 6l3 5l-6-1l0 1l-7-2l1-3l3-1l0-6l-5 4l-1 2l-4 0l-3-3l-4 3l-5 0l-12-7l-11 3l-4 5l-5 3l-4-3l0-3l-3-1l-2 1l-5-5l-1-7l2-3l0-3l-2 0l-25 0l-1-12l-4-6l4 0l0-7l-3-6l1-3l-1-3l-4-2l5-3l2-6l3-3l0-4l4-4l-2-1l-1-5l-2-1l0-4l3-4l-1-3l-5 0l-2-2l-16 0l2-8l-2-4l1-5l-1-2l2-1l-3-6l2 0l-1-2l2-3l-2-2l46 0l1-1l-2 0l3-9l-2-4l3-3l1-4l7 13l-1 3l2 5l5 2l3 3l-1 1l4 1l1 2l7 0z","52":"M371 312l0 5l14 0l-2 7l3 2l2 5l-5 6l-1-1l0 2l4 3l-2 3l1 3l-9 7l-5-3l-8 1l-2-1l-3 1l-3 4l-2-2l-4 2l-3-1l-4 2l-3 3l-1 3l-4 2l0 4l-4-3l-18-7l-1-2l-7-1l-1-2l3-2l-5-1l0-3l1-2l-3-4l1-6l3-7l5-4l-1-4l5-3l2-3l5-1l3-5l0-5l3-2l3 0l2-2l2-9l2-3l0-5l3-6l0-4l2-5l5-5l-2 4l0 3l13 6l1-3l3-4l2 2l2-2l3 4l0 4l2-3l1 2l4-2l0 2l1-1l3 2l3 2l0-6l3 3l10-5l4 1l1-3l1 3l3-1l-2 1l-1 4l1 1l3-1l-3 2l1 3l-1 3l1 3l-1 1l5 4l-1 1l-1 7l-3 1l-3-4l-1 2l1 3l-7 1l0 2l2 2l-2 3l1 1l1 4l-5 0l-2 2l-1-2l1-5l-2-1l-11 0l-1 3z","53":"M383 310l2 1l-1 4l1 2l-14 0l0-1l1-7l11 1z"}};
var ORDEM_UF=['22','23','29','31','35','15','13','52','41','43','21','26','24','25','27','28','17','51','50','33','32','42','11','12','14','16','53'];
function mapaSVG(){
 var h='';ORDEM_UF.forEach(function(u,i){if(MAPA.p[u])h+='<path class="ac-uf" style="animation-delay:'+(i*.37).toFixed(2)+'s" d="'+MAPA.p[u]+'"/>'});
 return '<svg class="ac-mapa" viewBox="0 0 '+MAPA.w+' '+MAPA.h+'" focusable="false">'+h+'</svg>'}
/* minigráficos decorativos: só forma, sem valores */
function graficos(){
 var bar='',hs=[18,24,22,30,36];hs.forEach(function(v,i){bar+='<rect class="ac-bar" style="animation-delay:'+(i*.18).toFixed(2)+'s" x="'+(6+i*22)+'" y="'+(44-v)+'" width="14" height="'+v+'" rx="3"/>'});
 return '<div class="ac-graf">'+
  '<div class="ac-gc"><span>IDEB</span><svg viewBox="0 0 120 48" focusable="false"><path class="ac-eixo" d="M2 45H118"/>'+bar+'</svg></div>'+
  '<div class="ac-gc"><span>Alfabetização</span><svg viewBox="0 0 120 48" focusable="false"><path class="ac-eixo" d="M2 45H118"/><path class="ac-area" d="M4 38L30 33L54 35L78 22L102 16L116 9V45H4Z"/><path class="ac-linha" pathLength="100" d="M4 38L30 33L54 35L78 22L102 16L116 9"/><circle class="ac-ponto" cx="116" cy="9" r="3.5"/></svg></div>'+
  '<div class="ac-gc"><span>Fundeb 2026</span><svg viewBox="0 0 120 48" focusable="false"><g transform="translate(26 24)"><circle class="ac-anel0" r="17"/><circle class="ac-anel" pathLength="100" r="17" transform="rotate(-90)"/></g><rect class="ac-tr1" x="56" y="14" width="56" height="6" rx="3"/><rect class="ac-tr2" x="56" y="28" width="40" height="6" rx="3"/></svg></div>'+
 '</div>'}

var UFS=['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
var FUNCOES=['Secretário(a) de Educação','Equipe técnica da Secretaria','Gestor(a) escolar','Coordenador(a) pedagógico(a)','Professor(a)','Consultor(a)','Outro'];

/* ---------- montagem da capa ---------- */
function montarCapa(){
 var g=$('#asp-gate');
 if(!g){g=document.createElement('div');g.id='asp-gate';document.body.appendChild(g)}
 g.className='';
 g.setAttribute('role','dialog');g.setAttribute('aria-modal','true');g.setAttribute('aria-labelledby','asp-tit');
 g.innerHTML=arte()+
 '<div class="ac-espera" role="status" aria-live="polite"><div><div class="ac-logo" aria-hidden="true">A</div><p>Verificando o seu acesso…</p></div></div>'+
 '<div class="ac-grade">'+
  '<div class="ac-lado"><header class="ac-hero">'+
   '<div class="ac-marca ac-an ac-an1"><div class="ac-logo" aria-hidden="true">A</div><div><strong>A S Silva Consultoria</strong><span>Gestão educacional para municípios</span></div></div>'+
   '<h1 class="ac-tit ac-an ac-an2" id="asp-tit">Painel <em>Educacional</em></h1>'+
   '<p class="ac-sub ac-an ac-an2">Dados da educação de todos os municípios do Brasil.</p>'+
  '</header>'+
  '<div class="ac-vis ac-an ac-an3" aria-hidden="true">'+mapaSVG()+graficos()+'</div>'+
  '<section class="ac-dest ac-an ac-an4" aria-label="O que o painel oferece"><ul>'+
   '<li><span class="ac-ico">'+IC.graf+'</span>IDEB e Alfabetização</li>'+
   '<li><span class="ac-ico">'+IC.esc+'</span>Censo e Fundeb 2026</li>'+
   '<li><span class="ac-ico">'+IC.alvo+'</span>PNE e PME</li>'+
   '<li><span class="ac-ico">'+IC.doc+'</span>Relatórios prontos</li>'+
  '</ul></section>'+
  '<footer class="ac-rod">© '+new Date().getFullYear()+' A S Silva Consultoria · CNPJ 48.315.053/0001-28 · Teresina – PI</footer></div>'+
  '<div class="ac-cartao ac-an ac-an5"><div class="ac-cx" id="asp-cx"></div></div>'+
 '</div>';
 return g}

function liberarTela(){
 var g=$('#asp-gate');if(g)g.remove();
 d.classList.remove('asp-trava')}

function travar(){d.classList.add('asp-trava')}

/* ---------- auxiliares de formulário ---------- */
function campoSenha(id,rot,auto,extra){
 return '<div class="ac-cp"><label class="ac-r" for="'+id+'">'+rot+'</label><div class="ac-se"><input id="'+id+'" type="password" autocomplete="'+auto+'" required'+(extra||'')+'><button type="button" class="ac-ver" aria-controls="'+id+'" aria-pressed="false">Mostrar</button></div></div>'}
function ligarOlhos(r){$$('.ac-ver',r).forEach(function(b){b.onclick=function(){var i=document.getElementById(b.getAttribute('aria-controls'));var v=i.type==='password';i.type=v?'text':'password';b.textContent=v?'Ocultar':'Mostrar';b.setAttribute('aria-pressed',v?'true':'false');b.setAttribute('aria-label',(v?'Ocultar':'Mostrar')+' senha')};b.setAttribute('aria-label','Mostrar senha')})}
function forca(s){if(!s)return 0;var n=0;if(s.length>=8)n++;if(s.length>=12)n++;if(/[a-z]/.test(s)&&/[A-Z]/.test(s))n++;if(/\d/.test(s)&&/[^A-Za-z0-9]/.test(s))n++;else if(/\d/.test(s)||/[^A-Za-z0-9]/.test(s))n+=.5;if(s.length<8)n=Math.min(n,1);return Math.max(1,Math.min(4,Math.round(n)))}
var ROT_FORCA=['','Fraca','Razoável','Boa','Forte'];
function medidor(inp,med){function at(){var n=forca(inp.value);med.setAttribute('data-n',n);$('span',med).textContent=inp.value?ROT_FORCA[n]:''}inp.addEventListener('input',at);at()}
function msg(f,t,tipo){var m=$('.ac-msg',f);m.className='ac-msg ac-'+(tipo||'e');m.textContent='';if(t){setTimeout(function(){m.textContent=t},30)}}
function invalido(f,campo,t){$$('[aria-invalid]',f).forEach(function(x){x.removeAttribute('aria-invalid')});
 if(campo){campo.setAttribute('aria-invalid','true');campo.focus()}msg(f,t,'e');return false}
function ocupado(f,sim,rot){var b=$('.ac-bt',f);if(!b)return;b.disabled=sim;b.setAttribute('aria-busy',sim?'true':'false');if(rot)$('.ac-tx',b).textContent=rot}
function botao(rot){return '<button type="submit" class="ac-bt" aria-busy="false"><span class="ac-gi" aria-hidden="true"></span><span class="ac-tx">'+rot+'</span></button>'}
var RODAPE='<p class="ac-seg">'+IC.cad.replace('<svg ','<svg width="14" height="14" ')+'Conexão protegida. Seus dados são tratados conforme a LGPD.</p>';

/* =========================================================
   MODO COM CONTAS (servidor)
   ========================================================= */
var estado={aba:'entrar',email:''};
function abaHTML(){return '<div class="ac-abas" role="tablist" aria-label="Acesso">'+
 '<button type="button" role="tab" id="asp-t-entrar" aria-controls="asp-p" aria-selected="'+(estado.aba==='entrar')+'" tabindex="'+(estado.aba==='entrar'?0:-1)+'">Entrar</button>'+
 '<button type="button" role="tab" id="asp-t-criar" aria-controls="asp-p" aria-selected="'+(estado.aba==='criar')+'" tabindex="'+(estado.aba==='criar'?0:-1)+'">Criar conta</button></div>'}

function render(aba,aviso,focar){
 estado.aba=aba||estado.aba;var cx=$('#asp-cx');if(!cx)return;
 var corpo='';
 if(estado.aba==='entrar')corpo=telaEntrar();
 else if(estado.aba==='criar')corpo=telaCriar();
 else if(estado.aba==='esq1')corpo=telaEsq1();
 else if(estado.aba==='esq2')corpo=telaEsq2();
 var temAbas=estado.aba==='entrar'||estado.aba==='criar';
 cx.innerHTML=(temAbas?abaHTML():'')+'<div id="asp-p" class="ac-painel"'+(temAbas?' role="tabpanel" aria-labelledby="asp-t-'+estado.aba+'"':'')+'>'+corpo+'</div>'+RODAPE;
 if(temAbas){var tabs=$$('[role=tab]',cx);tabs.forEach(function(t,i){
  t.onclick=function(){if(t.getAttribute('aria-selected')!=='true')render(i?'criar':'entrar',null,true)};
  t.onkeydown=function(e){var k=e.key;if(k==='ArrowRight'||k==='ArrowLeft'||k==='Home'||k==='End'){e.preventDefault();var j=k==='Home'?0:k==='End'?1:(i+1)%2;render(j?'criar':'entrar');$$('[role=tab]',cx)[j].focus()}}})}
 ligarOlhos(cx);
 var f=$('form',cx);
 if(estado.aba==='entrar')ligarEntrar(f);
 else if(estado.aba==='criar')ligarCriar(f);
 else if(estado.aba==='esq1')ligarEsq1(f);
 else if(estado.aba==='esq2')ligarEsq2(f);
 if(aviso)msg(f,aviso[0],aviso[1]);
 if(focar){var p=$('input:not([type=hidden]):not([type=checkbox])',f);if(p&&!(estado.aba==='entrar'&&p.value)){p.focus()}else{var s=$('#asp-es');if(s)s.focus()}}
}

function telaEntrar(){return '<h2>Bem-vindo(a) de volta</h2><p class="ac-lead">Entre com o e-mail e a senha da sua conta.</p>'+
 '<form novalidate>'+
 '<div class="ac-cp"><label class="ac-r" for="asp-ee">E-mail</label><input id="asp-ee" type="email" inputmode="email" autocomplete="username" autocapitalize="none" spellcheck="false" required value="'+esc(estado.email)+'"></div>'+
 campoSenha('asp-es','Senha','current-password')+
 '<div class="ac-pe"><label class="ac-ck"><input id="asp-mc" type="checkbox" checked> Manter conectado neste aparelho</label><button type="button" class="ac-ln" id="asp-esq">Esqueci minha senha</button></div>'+
 '<div class="ac-msg ac-e" role="alert" aria-live="assertive"></div>'+botao('Entrar no painel')+'</form>'+
 '<p class="ac-cent" style="margin:14px 0 0;font-size:14px;color:#4c5f57">Ainda não tem conta? <button type="button" class="ac-ln" id="asp-ir-criar">Criar conta</button></p>'}
function ligarEntrar(f){
 $('#asp-esq').onclick=function(){estado.email=$('#asp-ee',f).value.trim();render('esq1',null,true)};
 $('#asp-ir-criar').onclick=function(){render('criar',null,true)};
 f.onsubmit=function(ev){ev.preventDefault();
  var e=$('#asp-ee',f),s=$('#asp-es',f),ev2=e.value.trim().toLowerCase();
  if(!emailOk(ev2))return invalido(f,e,'Informe um e-mail válido.');
  if(!s.value)return invalido(f,s,'Informe a sua senha.');
  invalido(f,null,'');estado.email=ev2;ocupado(f,true,'Entrando…');
  api('entrar',{email:ev2,senha:s.value}).then(function(r){
   if(r.ok&&r.token){gravarSessao({t:r.token,n:r.nome,e:ev2,x:r.expira},$('#asp-mc',f).checked);entrou(r.nome)}
   else{ocupado(f,false,'Entrar no painel');var cr=!r.codigo||r.codigo==='CREDENCIAIS_INVALIDAS';invalido(f,cr?s:null,txt(r)||'E-mail ou senha incorretos.');if(cr)s.select()}
  },function(er){ocupado(f,false,'Entrar no painel');msg(f,er.rede?MSG_REDE:MSG_FALHA)})}}

function telaCriar(){
 var uf='<option value="">UF</option>'+UFS.map(function(u){return '<option>'+u+'</option>'}).join('');
 var fu='<option value="">Selecione</option>'+FUNCOES.map(function(u){return '<option>'+esc(u)+'</option>'}).join('');
 return '<h2>Criar conta</h2><p class="ac-lead">Preencha os dados para acessar o painel.</p>'+
 '<form novalidate>'+
 '<div class="ac-cp"><label class="ac-r" for="asp-cn">Nome completo</label><input id="asp-cn" type="text" autocomplete="name" required></div>'+
 '<div class="ac-cp"><label class="ac-r" for="asp-ce">E-mail</label><input id="asp-ce" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" required value="'+esc(estado.email)+'"></div>'+
 '<div class="ac-cp ac-lin"><div><label class="ac-r" for="asp-cm">Município</label><input id="asp-cm" type="text" autocomplete="address-level2" required></div>'+
 '<div><label class="ac-r" for="asp-cu">UF</label><select id="asp-cu" autocomplete="address-level1" required>'+uf+'</select></div></div>'+
 '<div class="ac-cp"><label class="ac-r" for="asp-cf">Função</label><select id="asp-cf" required>'+fu+'</select></div>'+
 '<div class="ac-lin2">'+campoSenha('asp-cs','Senha','new-password',' minlength="8" aria-describedby="asp-cs-aj"').replace('</div></div>','</div><div class="ac-med" id="asp-med" aria-hidden="true"><div class="ac-b"><i></i><i></i><i></i><i></i></div><span></span></div><span class="ac-aj" id="asp-cs-aj">Mínimo de 8 caracteres.</span></div>')+
 campoSenha('asp-cc','Confirmar senha','new-password')+'</div>'+
 '<input id="asp-ci" type="hidden" value="educ2027">'+
 '<p class="ac-lgpd" id="asp-lgpd">Seus dados serão usados apenas para dar acesso ao Painel Educacional. Controladora: A S Silva Consultoria (A S Silva Treinamentos Ltda.), CNPJ 48.315.053/0001-28. Para consultar, corrigir ou excluir seus dados, escreva para <a href="mailto:antoniosilva21@gmail.com">antoniosilva21@gmail.com</a>.</p>'+
 '<label class="ac-ck"><input id="asp-cl" type="checkbox" required aria-describedby="asp-lgpd"> Li e concordo com o uso dos meus dados para acesso ao painel, nos termos da LGPD (Lei 13.709/2018).</label>'+
 '<div class="ac-msg ac-e" role="alert" aria-live="assertive"></div>'+botao('Criar conta e entrar')+'</form>'}
function ligarCriar(f){
 var s=$('#asp-cs',f),med=$('#asp-med',f);medidor(s,med);
 f.onsubmit=function(ev){ev.preventDefault();
  var n=$('#asp-cn',f),e=$('#asp-ce',f),m=$('#asp-cm',f),u=$('#asp-cu',f),fu=$('#asp-cf',f),c=$('#asp-cc',f),ci=$('#asp-ci',f),l=$('#asp-cl',f);
  var nome=n.value.trim().replace(/\s+/g,' '),em=e.value.trim().toLowerCase();
  if(nome.split(' ').length<2||nome.length<5)return invalido(f,n,'Informe o nome completo (nome e sobrenome).');
  if(!emailOk(em))return invalido(f,e,'Informe um e-mail válido.');
  if(!m.value.trim())return invalido(f,m,'Informe o município.');
  if(!u.value)return invalido(f,u,'Selecione a UF.');
  if(!fu.value)return invalido(f,fu,'Selecione a sua função.');
  if(s.value.length<8)return invalido(f,s,'A senha precisa ter pelo menos 8 caracteres.');
  if(s.value!==c.value)return invalido(f,c,'As duas senhas não são iguais.');
  if(!l.checked)return invalido(f,l,'Para criar a conta, marque a concordância com o uso dos dados.');
  invalido(f,null,'');estado.email=em;ocupado(f,true,'Criando a conta…');
  api('cadastrar',{convite:ci.value.trim(),nome:nome,email:em,municipio:m.value.trim(),uf:u.value,funcao:fu.value,senha:s.value}).then(function(r){
   if(r.ok&&r.token){gravarSessao({t:r.token,n:r.nome||nome,e:em,x:r.expira},true);entrou(r.nome||nome)}
   else{ocupado(f,false,'Criar conta e entrar');var t=txt(r)||'Não foi possível criar a conta.';
    var cd=r.codigo||'',alvo=cd==='CONVITE_INVALIDO'?ci:cd==='EMAIL_EM_USO'?e:cd==='SENHA_CURTA'?s:
     cd==='DADOS_INVALIDOS'?(/e-?mail/i.test(t)?e:/nome/i.test(t)?n:/munic/i.test(t)?m:/UF/.test(t)?u:/fun[cç]/i.test(t)?fu:/senha/i.test(t)?s:null):
     cd?null:(/convite/i.test(t)?ci:/e-?mail/i.test(t)?e:/senha/i.test(t)?s:null);invalido(f,alvo,t)}
  },function(er){ocupado(f,false,'Criar conta e entrar');msg(f,er.rede?MSG_REDE:MSG_FALHA)})}}

function telaEsq1(){return '<button type="button" class="ac-ln ac-volta" id="asp-volta">'+IC.set+'Voltar para entrar</button>'+
 '<p class="ac-passos">Passo 1 de 2</p><h2>Recuperar a senha</h2><p class="ac-lead">Informe o e-mail da sua conta. Vamos enviar um código de 6 dígitos para criar uma nova senha.</p>'+
 '<form novalidate>'+
 '<div class="ac-cp"><label class="ac-r" for="asp-re">E-mail</label><input id="asp-re" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" required value="'+esc(estado.email)+'"></div>'+
 '<div class="ac-msg ac-e" role="alert" aria-live="assertive"></div>'+botao('Enviar código')+'</form>'}
function ligarEsq1(f){
 $('#asp-volta').onclick=function(){render('entrar',null,true)};
 f.onsubmit=function(ev){ev.preventDefault();var e=$('#asp-re',f),em=e.value.trim().toLowerCase();
  if(!emailOk(em))return invalido(f,e,'Informe um e-mail válido.');
  invalido(f,null,'');estado.email=em;ocupado(f,true,'Enviando…');
  api('esqueci',{email:em}).then(function(r){
   if(r.ok){render('esq2',[r.mensagem||r.msg||'Se o e-mail estiver cadastrado, você receberá o código em instantes. Confira também a caixa de spam.','s'],true)}
   else{ocupado(f,false,'Enviar código');invalido(f,e,txt(r)||'Não foi possível enviar o código.')}
  },function(er){ocupado(f,false,'Enviar código');msg(f,er.rede?MSG_REDE:MSG_FALHA)})}}

function telaEsq2(){return '<button type="button" class="ac-ln ac-volta" id="asp-volta">'+IC.set+'Trocar o e-mail</button>'+
 '<p class="ac-passos">Passo 2 de 2</p><h2>Criar nova senha</h2><p class="ac-lead">Digite o código enviado para <strong>'+esc(estado.email)+'</strong> e escolha a nova senha.</p>'+
 '<form novalidate>'+
 '<div class="ac-cp"><label class="ac-r" for="asp-rc">Código de 6 dígitos</label><input id="asp-rc" class="ac-cod" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required></div>'+
 campoSenha('asp-rs','Nova senha','new-password',' minlength="8" aria-describedby="asp-rs-aj"').replace('</div></div>','</div><div class="ac-med" id="asp-med2" aria-hidden="true"><div class="ac-b"><i></i><i></i><i></i><i></i></div><span></span></div><span class="ac-aj" id="asp-rs-aj">Mínimo de 8 caracteres.</span></div>')+
 campoSenha('asp-rr','Confirmar nova senha','new-password')+
 '<div class="ac-msg ac-e" role="alert" aria-live="assertive"></div>'+botao('Salvar nova senha')+'</form>'+
 '<p class="ac-cent"><button type="button" class="ac-ln" id="asp-reenv">Não recebeu? Enviar outro código</button></p>'}
function ligarEsq2(f){
 var s=$('#asp-rs',f),cod=$('#asp-rc',f);medidor(s,$('#asp-med2',f));
 cod.addEventListener('input',function(){var v=cod.value.replace(/\D/g,'').slice(0,6);if(v!==cod.value)cod.value=v});
 $('#asp-volta').onclick=function(){render('esq1',null,true)};
 $('#asp-reenv').onclick=function(){var b=this;b.disabled=true;api('esqueci',{email:estado.email}).then(function(r){b.disabled=false;msg(f,r.ok?'Enviamos um novo código. Ele substitui o anterior.':(txt(r)||'Não foi possível reenviar.'),r.ok?'s':'e')},function(er){b.disabled=false;msg(f,er.rede?MSG_REDE:MSG_FALHA)})};
 f.onsubmit=function(ev){ev.preventDefault();var c=$('#asp-rr',f);
  if(!/^\d{6}$/.test(cod.value))return invalido(f,cod,'O código tem 6 números.');
  if(s.value.length<8)return invalido(f,s,'A nova senha precisa ter pelo menos 8 caracteres.');
  if(s.value!==c.value)return invalido(f,c,'As duas senhas não são iguais.');
  invalido(f,null,'');ocupado(f,true,'Salvando…');
  api('redefinir',{email:estado.email,codigo:cod.value,senha:s.value}).then(function(r){
   if(r.ok){render('entrar',[r.mensagem||'Senha alterada. Entre com a nova senha.','s'],true)}
   else{ocupado(f,false,'Salvar nova senha');invalido(f,r.codigo==='CODIGO_INVALIDO'||(!r.codigo&&/c[oó]digo/i.test(txt(r)))?cod:r.codigo==='SENHA_CURTA'?s:null,txt(r)||'Não foi possível alterar a senha.')}
  },function(er){ocupado(f,false,'Salvar nova senha');msg(f,er.rede?MSG_REDE:MSG_FALHA)})}}

/* depois de entrar */
function entrou(nome){liberarTela();mostrarUsuario(nome)}
function mostrarUsuario(nome){
 aoCarregar(function(){
  var u=$('#asp-user');if(!u){u=document.createElement('div');u.id='asp-user';document.body.appendChild(u)}
  var p=primeiroNome(nome);
  u.innerHTML='<span class="ac-ola">'+(p?'Olá, '+esc(p):'Conectado')+'</span><button type="button" aria-label="Sair da conta'+(p?' de '+esc(p):'')+'">Sair</button>';
  $('button',u).onclick=sair})}
function sair(){
 var s=lerSessao();if(s&&s.t){api('sair',{token:s.t}).catch(function(){})}
 apagarSessao();var u=$('#asp-user');if(u)u.remove();
 travar();montarCapa();estado.aba='entrar';render('entrar',['Você saiu da conta.','s'],true)}

function abrirCapa(aviso,aba){aoCarregar(function(){montarCapa();render(aba||'entrar',aviso,!('ontouchstart' in window))})}

function iniciarContas(){
 var s=lerSessao();
 if(!s){abrirCapa();return}
 estado.email=s.e||'';
 var recente=s.v&&(Date.now()-s.v)<REVALIDAR&&!expirada(s);
 if(recente){
  /* validação recente: libera logo e confere em segundo plano */
  d.classList.remove('asp-trava');mostrarUsuario(s.n);
  api('validar',{token:s.t}).then(function(r){
   if(r.ok){atualizarSessao({n:r.nome,e:r.email});if(r.nome)mostrarUsuario(r.nome)}
   else if(!passageiro(r)){apagarSessao();var u=$('#asp-user');if(u)u.remove();travar();abrirCapa([txt(r)||'A sua sessão terminou. Entre novamente.','e'])}
  },function(){});
  return}
 aoCarregar(function(){montarCapa().classList.add('ac-carregando')});
 api('validar',{token:s.t}).then(function(r){
  if(r.ok){atualizarSessao({n:r.nome,e:r.email});liberarTela();mostrarUsuario(r.nome||s.n)}
  else if(passageiro(r))semServidor();
  else{apagarSessao();aoCarregar(function(){var g=montarCapa();g.classList.remove('ac-carregando');render('entrar',[txt(r)||'A sua sessão terminou. Entre novamente.','e'],true)})}
 },semServidor);
 function semServidor(){
  /* sem resposta do servidor: vale a última validação por até 7 dias */
  if(s.v&&(Date.now()-s.v)<OFFLINE_MAX){liberarTela();mostrarUsuario(s.n)}
  else aoCarregar(function(){var g=montarCapa();g.classList.remove('ac-carregando');render('entrar',['Não foi possível confirmar o seu acesso. Confira a internet e entre novamente.','e'],true)})
 }}

/* =========================================================
   MODO DE TRANSIÇÃO (senha inicial + senha pessoal no aparelho)
   ========================================================= */
function lerLocal(){try{return JSON.parse(localStorage.getItem(K)||'null')}catch(e){return null}}
function liberarLocal(){try{sessionStorage.setItem(S,'1')}catch(e){}liberarTela()}
function telaLocal(modo){
 var cx=$('#asp-cx');var cad=lerLocal();
 if(modo==='criar'){
  cx.innerHTML='<div class="ac-painel"><p class="ac-passos">Primeiro acesso</p><h2>Crie a sua senha</h2><p class="ac-lead">Primeiro acesso neste aparelho. Crie uma senha pessoal para as próximas entradas.</p>'+
  '<form novalidate>'+
  campoSenha('asp-n','Nova senha (mínimo de 6 caracteres)','new-password',' minlength="6"')+campoSenha('asp-c','Repita a nova senha','new-password')+
  '<div class="ac-msg ac-e" role="alert" aria-live="assertive"></div>'+botao('Criar senha e entrar')+'</form></div>'+RODAPE;
  ligarOlhos(cx);var f=$('form',cx);
  f.onsubmit=function(ev){ev.preventDefault();var n=$('#asp-n',f),c=$('#asp-c',f);
   if(n.value.length<6)return invalido(f,n,'A senha precisa ter pelo menos 6 caracteres.');
   if(n.value!==c.value)return invalido(f,c,'As duas senhas não são iguais.');

   var sal=Array.from(crypto.getRandomValues(new Uint8Array(12))).map(function(x){return x.toString(16).padStart(2,'0')}).join('');
   hx(sal+n.value).then(function(h){try{localStorage.setItem(K,JSON.stringify({s:sal,h:h}))}catch(e){}liberarLocal()})};
  $('#asp-n',f).focus();return}
 var inicial=!cad||modo==='inicial';
 cx.innerHTML='<div class="ac-painel"><h2>Acesso ao painel</h2><p class="ac-lead">'+(inicial?'Informe a senha de acesso fornecida pela A S Silva Consultoria.':'Informe a sua senha pessoal.')+'</p>'+
  '<form novalidate>'+campoSenha('asp-s','Senha','current-password')+'<div class="ac-msg ac-e" role="alert" aria-live="assertive"></div>'+botao('Entrar no painel')+'</form>'+
  (inicial?'':'<p class="ac-cent"><button type="button" class="ac-ln" id="asp-esq">Esqueci minha senha</button></p>')+'</div>'+RODAPE;
 ligarOlhos(cx);var f2=$('form',cx);
 f2.onsubmit=function(ev){ev.preventDefault();var i=$('#asp-s',f2),v=i.value;
  if(!v)return invalido(f2,i,'Informe a senha.');
  if(inicial){hx(v).then(function(h){if(h===INI)telaLocal('criar');else{invalido(f2,i,'Senha incorreta.');i.select()}})}
  else{hx(cad.s+v).then(function(h){if(h===cad.h)liberarLocal();else{invalido(f2,i,'Senha incorreta.');i.select()}})}};
 var e=$('#asp-esq',cx);if(e)e.onclick=function(){telaLocal('inicial')};
 $('#asp-s',f2).focus()}
function iniciarTransicao(){
 try{if(sessionStorage.getItem(S)==='1'){d.classList.remove('asp-trava');return}}catch(e){}
 aoCarregar(function(){montarCapa();telaLocal()})}

/* ---------- partida ---------- */
d.classList.add('asp-trava');
var st=document.createElement('style');st.id='asp-css';st.textContent=CSS;(document.head||d).appendChild(st);
if(TRANSICAO)iniciarTransicao();else iniciarContas();
})();

/* Carrega atualização oficial de mapas 2027 sem bloquear a capa de acesso. */
(function(){
  var url=new URL('fundeb2027-map.js?v=20261231-2',document.currentScript.src);
  function carregar(){if(document.getElementById('fundeb2027-map-patch'))return;var el=document.createElement('script');el.id='fundeb2027-map-patch';el.src=url.href;document.head.appendChild(el)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',carregar,{once:true});else carregar();
})();
