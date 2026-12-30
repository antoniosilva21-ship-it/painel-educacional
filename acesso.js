/* Acesso ao Painel Educacional — A S Silva Consultoria
   Primeiro acesso: senha inicial; em seguida a pessoa cria a própria senha (guardada neste aparelho). */
(function(){
 var INI='cf516422c00ced62dc38e9f32bf03d1f5b785b57b5954d39b0135cf1796154a4';
 var K='asp-acesso-v1',S='asp-sessao-v1';
 var d=document.documentElement;d.classList.add('asp-trava');
 var st=document.createElement('style');st.textContent='html.asp-trava body>*:not(#asp-gate){visibility:hidden!important}#asp-gate{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:linear-gradient(135deg,#0a3d2e,#13624a);font:16px/1.45 "Public Sans",system-ui,sans-serif;color:#13261f;padding:16px}#asp-gate .cx{background:#fff;border-radius:18px;max-width:400px;width:100%;padding:28px 24px;box-shadow:0 20px 60px rgba(0,0,0,.35)}#asp-gate .mc{display:flex;align-items:center;gap:12px;margin-bottom:18px}#asp-gate .mc b{display:grid;place-items:center;width:46px;height:46px;border-radius:12px;background:#e3b341;color:#0a3d2e;font:800 24px/1 system-ui}#asp-gate h1{font-size:20px;margin:0;line-height:1.2}#asp-gate p{margin:6px 0 14px;color:#41524b}#asp-gate label{display:block;font-weight:700;margin:10px 0 6px}#asp-gate input{width:100%;box-sizing:border-box;font-size:16px;padding:12px;border:1.5px solid #9fb3ab;border-radius:10px}#asp-gate input:focus{outline:3px solid #e3b341;border-color:#0a4f3b}#asp-gate button{margin-top:16px;width:100%;font:700 16px system-ui;padding:13px;border:0;border-radius:10px;background:#0a4f3b;color:#fff;cursor:pointer}#asp-gate .ln{background:none;color:#0a4f3b;text-decoration:underline;font-weight:600;padding:6px;margin-top:8px}#asp-gate .er{color:#b3261e;font-weight:600;min-height:1.4em;margin:8px 0 0}';
 (document.head||d).appendChild(st);
 function hx(t){return crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)).then(function(b){return Array.from(new Uint8Array(b)).map(function(x){return x.toString(16).padStart(2,'0')}).join('')})}
 function ler(){try{return JSON.parse(localStorage.getItem(K)||'null')}catch(e){return null}}
 function liberar(){try{sessionStorage.setItem(S,'1')}catch(e){}var g=document.getElementById('asp-gate');if(g)g.remove();d.classList.remove('asp-trava')}
 try{if(sessionStorage.getItem(S)==='1'){d.classList.remove('asp-trava');return}}catch(e){}
 function tela(modo){var g=document.getElementById('asp-gate');if(!g){g=document.createElement('div');g.id='asp-gate';g.setAttribute('role','dialog');g.setAttribute('aria-modal','true');document.body.appendChild(g)}
  var cad=ler();
  var topo='<div class="cx"><div class="mc"><b aria-hidden="true">A</b><div><h1>Painel Educacional</h1><span>A S Silva Consultoria</span></div></div>';
  if(modo==='criar'){g.innerHTML=topo+'<p>Primeiro acesso neste aparelho. Crie a sua senha pessoal.</p><form><label for="asp-n">Nova senha (mínimo de 6 caracteres)</label><input id="asp-n" type="password" autocomplete="new-password" minlength="6" required><label for="asp-c">Repita a nova senha</label><input id="asp-c" type="password" autocomplete="new-password" required><div class="er" role="alert"></div><button type="submit">Criar senha e entrar</button></form></div>';
   var f=g.querySelector('form');f.onsubmit=function(ev){ev.preventDefault();var n=g.querySelector('#asp-n').value,c=g.querySelector('#asp-c').value,er=g.querySelector('.er');
    if(n.length<6){er.textContent='A senha precisa ter pelo menos 6 caracteres.';return}if(n!==c){er.textContent='As duas senhas não são iguais.';return}if(n==='educ2027'){er.textContent='Escolha uma senha diferente da senha inicial.';return}
    var sal=Array.from(crypto.getRandomValues(new Uint8Array(12))).map(function(x){return x.toString(16).padStart(2,'0')}).join('');
    hx(sal+n).then(function(h){try{localStorage.setItem(K,JSON.stringify({s:sal,h:h}))}catch(e){}liberar()})};g.querySelector('#asp-n').focus();return}
  var inicial=!cad||modo==='inicial';
  g.innerHTML=topo+'<p>'+(inicial?'Informe a senha de acesso fornecida pela A S Silva Consultoria.':'Informe a sua senha pessoal.')+'</p><form><label for="asp-s">Senha</label><input id="asp-s" type="password" autocomplete="current-password" required><div class="er" role="alert"></div><button type="submit">Entrar</button></form>'+(inicial?'':'<button type="button" class="ln" id="asp-esq">Esqueci minha senha</button>')+'</div>';
  g.querySelector('form').onsubmit=function(ev){ev.preventDefault();var v=g.querySelector('#asp-s').value,er=g.querySelector('.er');
   if(inicial){hx(v).then(function(h){if(h===INI)tela('criar');else er.textContent='Senha incorreta.'})}
   else{hx(cad.s+v).then(function(h){if(h===cad.h)liberar();else er.textContent='Senha incorreta.'})}};
  var e=g.querySelector('#asp-esq');if(e)e.onclick=function(){tela('inicial')};
  g.querySelector('#asp-s').focus()}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){tela()});else tela();
})();
