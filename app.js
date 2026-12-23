const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const num=s=>{s=String(s).trim();if(!s)return null;const n=Number(s.includes(',')||/^\d{1,3}(\.\d{3})+$/.test(s)?s.replace(/\./g,'').replace(',','.'):s);return isFinite(n)&&n>=0?n:null};
/*PARSER*/
function parsePages(pages){const out=[];let cur=null;
for(const items of pages){const head=(items.find(i=>i.x<5&&i.s==='Produto')||items.find(i=>i.s.startsWith('Não Patrimoniais')));
 const list=items.filter(i=>!head||i.y<head.y-5).sort((a,b)=>b.y-a.y||a.x-b.x);
 for(const i of list){if(i.x>=160){if(cur&&i.y===cur.y){if(i.x<220)cur.u=i.s;else if(i.x>390&&i.x<455)cur.s=num(i.s)}continue}
  if(/^(Total|Espécie)/.test(i.s)){if(/^Total/.test(i.s))cur=null;continue}
  const m=i.s.match(/^(\d+)\s*-\s*(.*)/);
  if(m&&i.x<5){cur={c:m[1],n:m[2],u:'',s:null,f:null,y:i.y};out.push(cur)}else if(cur){cur.n+=' '+i.s;cur.y=null}}}
 return out.map(({y,...p})=>p)}
/*FIM*/
let P=[],db,view=[],consulta=false;
const open=indexedDB.open('inventario',1);
open.onupgradeneeded=()=>open.result.createObjectStore('kv');
open.onsuccess=()=>{db=open.result;const t=db.transaction('kv').objectStore('kv');
 t.get('p').onsuccess=e=>{P=e.target.result||[];draw()};t.get('logo').onsuccess=e=>e.target.result&&logo(e.target.result)};
open.onerror=()=>$('msg').textContent='Não foi possível abrir o banco do navegador. Nada será salvo.';
const put=(k,v)=>{if(!db)return;const t=db.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.onerror=()=>$('msg').textContent='Falha ao salvar.'};
const save=()=>put('p',P);
const dif=p=>p.f==null?null:Math.round((p.f-p.s)*1e4)/1e4;
const sit=p=>p.f==null?['pend','Pendente','']:dif(p)<0?['falta','Falta','falta']:dif(p)>0?['sobra','Sobra','sobra']:['okk','Conferido','ok'];
const br=n=>n==null?'':n.toLocaleString('pt-BR');
function stats(){const k=t=>P.filter(p=>sit(p)[0]===t).length,c=P.length-k('pend'),pc=P.length?Math.floor(c/P.length*100):0;
 $('st').innerHTML=[['Produtos',P.length],['Conferidos',c],['Pendentes',k('pend')],['Divergências',k('falta')+k('sobra')],['Faltas',k('falta')],['Sobras',k('sobra')]].map(([a,b])=>`<div>${a}<b>${b}</b></div>`).join('');
 $('pg').value=pc;$('pc').textContent=pc+'% do inventário conferido'}
let aba='inicio';
function draw(){stats();$('sv').hidden=aba!=='inv'||consulta;const q=$('q').value.toLowerCase(),f=$('f').value,ler=consulta||aba==='rel';
 view=P.filter(p=>{const t=sit(p)[0],d=t==='falta'||t==='sobra';if(aba==='div'&&!d)return false;return(p.c+' '+p.n).toLowerCase().includes(q)&&(!f||(f==='conf'?t!=='pend':f==='div'?d:t===f))});
 $('tb').innerHTML=view.map(p=>`<tr data-c="${esc(p.c)}"><td data-l="Código">${esc(p.c)}<td data-l="Produto">${esc(p.n)}<td data-l="Unidade">${esc(p.u||'-')}<td data-l="Sistema">${br(p.s)}<td data-l="Físico">${ler?br(p.f)||'-':`<input inputmode="decimal" aria-label="Quantidade física" value="${br(p.f)}">`}<td data-l="Diferença" class="d">${br(dif(p))}<td data-l="Situação" class="t ${sit(p)[2]}">${sit(p)[1]}<td class="np">${ler?'':'<button class="s">Editar</button>'}</tr>`).join('')||`<tr><td colspan="8">${P.length?'Nenhum produto nesta lista.':'Nenhum produto. Use a aba Importar PDF.'}</tr>`}
function ir(t){aba=t;consulta=false;$('q').value='';$('f').value='';$('f').hidden=t==='div';$('msg').textContent='';
 document.querySelectorAll('[data-s]').forEach(s=>s.hidden=!s.dataset.s.split(' ').includes(t));
 document.querySelectorAll('nav button').forEach(x=>{x.classList.toggle('on',x.dataset.t===t);if(x.dataset.t===t)$('tit').textContent=x.textContent});draw();scrollTo(0,0)}
const find=el=>P.find(p=>p.c===el.closest('tr').dataset.c);
$('tb').onchange=e=>{const p=find(e.target),v=num(e.target.value);if(v==null&&e.target.value.trim()){$('msg').textContent='Quantidade inválida.';e.target.value=br(p.f);return}
 p.f=v;save();const r=e.target.closest('tr');r.querySelector('.d').textContent=br(dif(p));const t=r.querySelector('.t');t.textContent=sit(p)[1];t.className='t '+sit(p)[2];stats()};
$('tb').oninput=e=>{const p=find(e.target),v=num(e.target.value);if(v==null&&e.target.value.trim())return;
 p.f=v;save();const r=e.target.closest('tr');r.querySelector('.d').textContent=br(dif(p));const t=r.querySelector('.t');t.textContent=sit(p)[1];t.className='t '+sit(p)[2];stats()};
$('sv').onclick=()=>{if(!db)return $('msg').textContent='Não foi possível salvar neste navegador.';const t=db.transaction('kv','readwrite');t.objectStore('kv').put(P,'p');
 t.oncomplete=()=>{$('msg').textContent='Contagem salva às '+new Date().toLocaleTimeString('pt-BR');alert($('msg').textContent)};t.onerror=()=>alert('Falha ao salvar.')};
$('tb').onclick=e=>{if(e.target.tagName!=='BUTTON')return;const p=find(e.target),n=prompt('Nome do produto',p.n);if(n===null)return;const s=num(prompt('Quantidade no sistema',br(p.s))||'');p.n=n.trim()||p.n;const u=prompt('Unidade',p.u||'');if(u!==null)p.u=u.trim().toUpperCase();if(s!=null)p.s=s;save();draw()};
$('nf').onsubmit=e=>{e.preventDefault();const c=$('nc').value.trim(),n=$('nn').value.trim(),u=$('nu').value.trim().toUpperCase(),s=num($('ns').value);
 if(!/^\d+$/.test(c)||P.some(p=>p.c===c))return $('msg').textContent='Código inválido ou já cadastrado.';if(!n||!u||s==null)return $('msg').textContent='Preencha nome, unidade e quantidade válida.';
 P.push({c,n,u,s,f:null});save();draw();e.target.reset();$('msg').textContent='Produto cadastrado.'};
$('q').oninput=$('f').onchange=draw;
document.querySelectorAll('nav button').forEach(x=>x.onclick=()=>ir(x.dataset.t));
$('contar').onclick=()=>{consulta=false;$('q').value='';$('f').value='pend';draw();$('tb').querySelector('input')?.focus()};
$('cons').onclick=()=>{consulta=true;$('q').value='';$('f').value='';draw();$('q').focus()};
function logo(src){const l=$('logo');l.querySelector('img')?.remove();l.firstChild.textContent='';const i=new Image;i.src=src;i.alt='Logo';l.prepend(i)}
$('fl').onchange=e=>{const r=new FileReader;r.onload=()=>{logo(r.result);put('logo',r.result)};r.readAsDataURL(e.target.files[0])};
async function ocr(page){const v=page.getViewport({scale:2.5}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;await page.render({canvasContext:c.getContext('2d'),viewport:v}).promise;
 const{data}=await Tesseract.recognize(c,'por');return data.text.split('\n').map(l=>l.match(/^\s*(\d+)\s*-\s*(.+?)\s+(UNIDADE|BLOCO|CAIXA|ROLO|CENTO|MILHERO|PACOTE|RESMA|SACO|PARES)\s+([\d.]+,\d+)/)).filter(Boolean).map(m=>({c:m[1],n:m[2],u:m[3],s:num(m[4]),f:null}))}
$('fp').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;$('msg').textContent='Lendo PDF...';
 try{const d=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise,pages=[];let scan=[];
  for(let n=1;n<=d.numPages;n++){const pg=await d.getPage(n),t=(await pg.getTextContent()).items.filter(i=>i.str.trim());
   if(t.length)pages.push(t.map(i=>({s:i.str.trim(),x:i.transform[4],y:Math.round(i.transform[5])})));else{$('msg').textContent='OCR na página '+n+'...';scan.push(...await ocr(pg))}}
  preview(parsePages(pages).concat(scan));$('msg').textContent=''}catch(err){$('msg').textContent='Não consegui ler o PDF: '+err.message}};
function preview(L){const box=$('prev');
 box.innerHTML=`<h2>Conferir antes de importar</h2><p id="res"></p><table><thead><tr><th>Código<th>Nome<th>Unidade<th>Sistema<th>Problema</tr></thead><tbody>${L.map(p=>`<tr><td data-l="Código"><input value="${esc(p.c)}"><td data-l="Nome"><input value="${esc(p.n)}" style="width:100%"><td data-l="Unidade"><input value="${esc(p.u||'')}"><td data-l="Sistema"><input value="${br(p.s)}"><td data-l="Problema"></tr>`).join('')}</tbody></table><div class="bar"><button id="ok">Confirmar importação</button><button class="s" id="no">Cancelar</button></div>`;
 const rows=[...box.querySelectorAll('tbody tr')];let good=[];
 const check=()=>{const v=rows.map(r=>{const[a,b,un,c]=r.querySelectorAll('input');return{r,c:a.value.trim(),n:b.value.trim(),u:un.value.trim().toUpperCase(),s:num(c.value)}});good=[];
  v.forEach(p=>{const er=!/^\d+$/.test(p.c)?'Código ausente ou inválido':!p.n?'Sem descrição':!p.u?'Sem unidade':p.s==null?'Sem quantidade':v.filter(o=>o.c===p.c).length>1?'Código duplicado':'';p.r.className=er?'ruim':'';p.r.lastElementChild.textContent=er||'OK';if(!er)good.push({c:p.c,n:p.n,u:p.u,s:p.s})});
  $('res').textContent=`${v.length} identificados, ${good.length} válidos, ${v.length-good.length} para revisar (estes não serão importados).`};
 box.oninput=check;check();
 $('no').onclick=()=>box.innerHTML='';
 $('ok').onclick=()=>{let novos=0;good.forEach(g=>{const p=P.find(o=>o.c===g.c);if(p){p.n=g.n;p.u=g.u;p.s=g.s}else{P.push({...g,f:null});novos++}});save();box.innerHTML='';ir('inv');$('msg').textContent=`${novos} novos, ${good.length-novos} atualizados. Contagens mantidas.`;draw()}}
function exp(type){const rows=P.map(p=>({Código:p.c,Produto:p.n,Unidade:p.u,Sistema:p.s,Físico:p.f,Diferença:dif(p),Situação:sit(p)[1]}));const w=XLSX.utils.book_new();XLSX.utils.book_append_sheet(w,XLSX.utils.json_to_sheet(rows),'Inventário');XLSX.writeFile(w,'inventario.'+type,type==='csv'?{FS:';'}:undefined)}
$('xl').onclick=()=>exp('xlsx');$('csv').onclick=()=>exp('csv');$('pr').onclick=()=>print();

// logo oficial opcional em assets/logo.png
const lg=new Image;lg.onload=()=>{if(!$('logo').querySelector('img'))logo(lg.src)};lg.src='assets/logo.png';
ir('inicio');
