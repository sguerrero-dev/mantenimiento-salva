const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const MESES=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
const TIPOS=['Mantenimiento Tipo 1: Lavado de Paneles','Mantenimiento Tipo 2: Lavado de Paneles + Mantenimiento Eléctrico','Mantenimiento Tipo 3: Lavado de Paneles + Mantenimiento Eléctrico + Termografía'];
const NOMBRE={ok:'Hecho',prog:'Programado',ven:'Vencido'},ICONO={ok:'✓ ',prog:'',ven:'! '};
const iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
let HOY=iso(new Date());
let plantas=[],fichas=new Map(),regs=[],metas={},contratos={},anio=+HOY.slice(0,4),vista='todas',sel=null,edit=null,tocado=false,tocadoC=false,lista=false,ocupado=0;

/* ---- reglas ---- */
const estado=r=>r.estado==='hecho'?'ok':r.fecha<HOY?'ven':'prog';
const meta=c=>metas[c]||3;
const del=c=>regs.filter(r=>r.cliente===c&&r.fecha.startsWith(anio)).sort((a,b)=>a.fecha.localeCompare(b.fecha));
const hechos=c=>del(c).filter(r=>r.estado==='hecho').length;
const corta=f=>+f.slice(8)+' '+MESES[f.slice(5,7)-1].toLowerCase();
const larga=f=>corta(f)+' '+f.slice(0,4);
const clientes=()=>[...fichas.keys(),...[...new Set(regs.map(r=>r.cliente))].filter(c=>!fichas.has(c)).sort((a,b)=>a.localeCompare(b))];
const campo=(c,n)=>{const v=(fichas.get(c)||[]).find(x=>x[0]===n)?.[1];return v==null||v===''||v==='—'||v==='Por confirmar'?'':v};
const bis=a=>new Date(a,1,29).getMonth()===1;
const dias=a=>bis(a)?366:365;
const pos=f=>(Date.UTC(+f.slice(0,4),f.slice(5,7)-1,+f.slice(8))-Date.UTC(+f.slice(0,4),0,1))/864e5/dias(+f.slice(0,4));
const enDias=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)};
const VISTAS={
  todas:['Todas',()=>true],
  vencidas:['Con vencidos',c=>del(c).some(r=>estado(r)==='ven')],
  proximas:['Próximos 30 días',c=>regs.some(r=>r.cliente===c&&estado(r)==='prog'&&r.fecha<=enDias(30))],
  faltan:['Falta programar',c=>!!contratos[c]&&del(c).filter(r=>estado(r)!=='ven').length<meta(c)],
  con:['Con contrato',c=>!!contratos[c]],
  sin:['Sin contrato',c=>!contratos[c]]};

/* ---- dibujo ---- */
const cols=()=>MESES.map((_,m)=>new Date(anio,m+1,0).getDate()+'fr').join(' ');
// Cada mantenimiento llena el cuadro de su mes; si hay varios en el mes, se lo reparten
function pista(l){
  const mes=l.reduce((o,r)=>((o[r.fecha.slice(5,7)]??=[]).push(r),o),{});
  const b=Object.entries(mes).map(([m,rs])=>{const x=pos(`${anio}-${m}-01`)*100,w=new Date(anio,+m,0).getDate()/dias(anio)*100;
    return rs.map((r,n)=>{const e=estado(r);
      return`<button class="m ${e}" data-r="${esc(r.id)}" style="left:${x.toFixed(3)}%;width:${w.toFixed(3)}%;top:${n*100/rs.length}%;height:${100/rs.length}%" title="${esc(r.tipo+', '+(r.persona||'por asignar'))}" aria-label="${esc(`${NOMBRE[e]}: ${r.tipo}, ${larga(r.fecha)}, ${r.persona||'por asignar'}`)}"><span>${ICONO[e]}${corta(r.fecha)}</span></button>`}).join('')}).join('');
  return[b,Math.max(52,34*Math.max(1,...Object.values(mes).map(x=>x.length)))]}
function marcaHoy(){
  const a=+HOY.slice(0,4),p=anio<a?1:anio>a?0:pos(HOY);
  return(p?`<div class="pasado" style="width:${p*100}%"></div>`:'')+`<div class="rej" style="grid-template-columns:${cols()}">${'<i></i>'.repeat(12)}</div>`+(anio===a?`<div class="hoy" style="left:${p*100}%"></div>`:'')}
function aspas(c){const h=hechos(c),m=meta(c);
  return`<span class="asp" role="img" aria-label="${h} de ${m} hechos">${m<=4?'<i class="si"></i>'.repeat(Math.min(h,m))+'<i></i>'.repeat(Math.max(0,m-h)):''}<span>${h}/${m}</span></span>`}
function pintar(){
  $('anio').textContent=anio;
  if(!lista)return;
  const cs=clientes(),q=norm($('q').value.trim()),t=$('fT').value,p=$('fP').value;
  $('vistas').innerHTML=Object.entries(VISTAS).map(([k,[n,f]])=>{const x=cs.filter(f).length;return`<button data-v="${k}" aria-pressed="${k===vista}" class="${k==='vencidas'&&x?'hay':''}">${n} <b>${x}</b></button>`}).join('');
  const pasa=r=>(!t||r.tipo===t)&&(!p||(p==='-'?!r.persona:r.persona===p));
  const ver=cs.filter(c=>VISTAS[vista][1](c)&&(!q||norm(c+' '+campo(c,'Ciudad o zona')+' '+campo(c,'Marca del inversor')).includes(q))&&(!(t||p)||del(c).some(pasa)));
  const mA=HOY.slice(0,7),m0=marcaHoy();
  $('lienzo').innerHTML=`<div class="g"><div class="fila cab"><span>${ver.length===1?'1 planta':ver.length+' plantas'}</span><div class="meses" style="grid-template-columns:${cols()}">${MESES.map((m,i)=>{const k=anio+'-'+String(i+1).padStart(2,'0');return`<span class="${k===mA?'este':k<mA?'ya':''}">${m}</span>`}).join('')}</div></div><div class="cuerpo">`+
    ver.map(c=>{const[b,h]=pista(del(c).filter(pasa));
      const s=[campo(c,'Ciudad o zona'),campo(c,'Capacidad total en paneles (kWp)')&&String(campo(c,'Capacidad total en paneles (kWp)')).replace('.',',')+'\u00a0kWp'].filter(Boolean).join(', ');
      return`<div class="fila ${c===sel?'sel':''}" data-c="${esc(c)}"><button class="pl"><span><strong>${esc(c)}</strong>${s?`<small>${esc(s)}</small>`:''}</span>${aspas(c)}</button><div class="pista" style="min-height:${h}px">${m0}${b}</div></div>`}).join('')+
    (ver.length?'':`<div class="vacio"><p>${cs.length?'Ninguna planta coincide con lo que elegiste.':'Aún no hay plantas. Agrega el primer mantenimiento.'}</p>${cs.length?'<button class="btn" id="limpiar">Ver todas las plantas</button>':''}</div>`)+'</div></div>';
  pintarPanel()}
function opciones(){
  const u=k=>[...new Set(regs.map(r=>r[k]).filter(Boolean))].sort((a,b)=>a.localeCompare(b)),o=l=>l.map(v=>`<option value="${esc(v)}">`).join('');
  const T=u('tipo'),P=u('persona'),s=(id,todos,l)=>{const v=$(id).value;$(id).innerHTML=`<option value="">${todos}</option>`+l.map(x=>`<option value="${esc(x[0])}">${esc(x[1])}</option>`).join('');$(id).value=v;if($(id).selectedIndex<0)$(id).value=''};
  s('fT','Todos los tipos',[...new Set([...TIPOS,...T])].map(x=>[x,x]));s('fP','Todo el equipo',[...P.map(x=>[x,x]),['-','Por asignar']]);
  $('lC').innerHTML=o(clientes());$('lP').innerHTML=o(P)}
const refrescar=()=>{opciones();pintar()};

/* ---- ficha de la planta ---- */
function pintarPanel(){
  const p=$('panel');p.classList.toggle('ab',!!sel);if(!sel)return;
  if(p.contains(document.activeElement)&&['pMeta','pCon'].includes(document.activeElement.id))return;
  const l=del(sel),f=(fichas.get(sel)||[]).filter(([,v])=>v!==''&&v!=null&&v!=='—');
  p.innerHTML=`<div class="pc"><div><h2>${esc(sel)}</h2><button class="x" id="pX" aria-label="Cerrar" style="color:inherit">×</button></div><p>${hechos(sel)} de ${meta(sel)} mantenimientos hechos en ${anio}</p></div>
  <div class="sec meta"><label for="pMeta">Mantenimientos al año</label><input id="pMeta" type="number" min="1" max="24" value="${meta(sel)}"></div>
  <div class="sec meta"><label for="pCon">Contrato de mantenimiento</label><select id="pCon"><option value="1">Con contrato</option><option value="" ${contratos[sel]?'':'selected'}>Sin contrato</option></select></div>
  <div class="sec"><h3>Mantenimientos de ${anio}</h3>${l.map(r=>{const e=estado(r);return`<div class="it"><strong>${esc(r.tipo)}</strong><span class="et ${e}">${NOMBRE[e]}</span><small>${larga(r.fecha)}, ${esc(r.persona||'por asignar')}</small><div>${e==='ok'?'':`<button class="lk" data-hecho="${esc(r.id)}">Marcar hecho</button>`}<button class="lk" data-r="${esc(r.id)}">Editar</button></div></div>`}).join('')||`<p style="margin:0 0 12px;color:var(--gris)">Sin mantenimientos en ${anio}.</p>`}
  <button class="btn pri" id="pN" style="margin-top:8px">Agregar mantenimiento</button></div>
  ${f.length?`<div class="sec"><h3>Ficha técnica</h3><dl>${f.map(([k,v])=>k==='Observaciones'?`<dt class="an">${esc(k)}</dt><dd class="an">${esc(v)}</dd>`:`<dt>${esc(k)}</dt><dd>${esc(typeof v==='number'?String(v).replace('.',','):v)}</dd>`).join('')}</dl></div>`:''}`}
$('panel').onclick=e=>{const t=e.target;
  if(t.id==='pX')cerrarPanel();
  else if(t.id==='pN')abrir({cliente:sel});
  else if(t.dataset.r)abrir(regs.find(r=>r.id===t.dataset.r));
  else if(t.dataset.hecho)guardar({...regs.find(r=>r.id===t.dataset.hecho),estado:'hecho'},'Marcado como hecho')};
$('panel').onchange=async e=>{
  if(e.target.id==='pCon'){const c=sel,v=!!e.target.value,a=contratos[c];contratos[c]=v;e.target.blur();pintar();
    await hacer(()=>Datos.guardarContrato(c,v),v?'Marcada con contrato':'Marcada sin contrato',()=>{contratos[c]=a;pintar()});return}
  if(e.target.id!=='pMeta')return;
  const c=sel,v=Math.min(24,Math.max(1,parseInt(e.target.value)||3)),a=metas[c];metas[c]=v;e.target.blur();pintar();
  await hacer(()=>Datos.guardarMeta(c,v),'Meta guardada',()=>{metas[c]=a;pintar()})};
function cerrarPanel(){const c=sel;sel=null;pintar();[...document.querySelectorAll('.fila[data-c]')].find(x=>x.dataset.c===c)?.querySelector('.pl').focus({preventScroll:true})}

/* ---- formulario ---- */
const mismaPlanta=t=>clientes().find(c=>norm(c)===norm(t.trim()))||t.trim(); // no duplicar por tildes o mayúsculas
const ponerContrato=()=>{const f=$('form').elements;f.contrato.value=contratos[mismaPlanta(f.cliente.value)]?'si':'no';reglaContrato()};
// Sin contrato no se programa: solo se registran mantenimientos hechos
function reglaContrato(){
  const f=$('form').elements,con=f.contrato.value==='si';
  f.estado[0].disabled=!con;$('nota').hidden=con||!f.cliente.value.trim();
  if(!con)f.estado.value='hecho';
  else if(!tocado)f.estado.value=f.fecha.value&&f.fecha.value<=HOY?'hecho':'programado'}
function abrir(r={}){
  const f=$('form').elements;edit=r.id?r:null;tocado=!!r.id;tocadoC=false;$('form').reset();
  $('dT').textContent=edit?'Editar mantenimiento':'Agregar mantenimiento';
  // Un tipo anterior a la lista (de un respaldo) se conserva al editar
  f.tipo.innerHTML='<option value="" disabled>Elige el tipo</option>'+[...new Set([...TIPOS,...(r.tipo?[r.tipo]:[])])].map(t=>`<option value="${esc(t)}">${esc(t)}</option>`).join('');
  f.cliente.value=r.cliente||'';f.tipo.value=r.tipo||'';f.fecha.value=r.fecha||'';f.persona.value=r.persona||'';
  f.estado.value=r.estado||(r.fecha&&r.fecha<=HOY?'hecho':'programado');
  ponerContrato();
  $('bBorrar').hidden=!edit;$('bBorrar').textContent='Borrar';
  $('dlg').showModal();(r.cliente?(edit?f.fecha:f.tipo):f.cliente).focus()}
$('form').onchange=e=>{const f=$('form').elements;
  if(e.target.name==='contrato'){tocadoC=true;reglaContrato()}
  if(e.target.name==='cliente'&&!tocadoC)ponerContrato();
  if(e.target.name==='estado')tocado=true;
  if(e.target.name==='fecha')reglaContrato()};
$('form').onsubmit=async e=>{e.preventDefault();
  const d=Object.fromEntries(new FormData(e.target));for(const k in d)d[k]=d[k].trim();
  if(!d.cliente||!d.tipo)return aviso('Escribe la planta y el tipo de mantenimiento.',true);
  d.cliente=mismaPlanta(d.cliente);const con=d.contrato==='si';delete d.contrato;
  if(!con&&(d.estado!=='hecho'||d.fecha>HOY))return aviso('Esta planta no tiene contrato y no se puede programar. Marca "Con contrato" o pon la fecha en que ya se hizo.',true);
  let r={...(edit||{id:Date.now().toString(36)+Math.random().toString(36).slice(2,5)}),...d};
  $('bGuardar').disabled=true;
  let ok=await guardar(r,'Mantenimiento guardado');if(ok)edit=r=regs.find(x=>x.id===r.id); // si falla el contrato, reintentar no duplica
  if(ok&&con!==!!contratos[r.cliente])ok=await hacer(()=>Datos.guardarContrato(r.cliente,con),'Mantenimiento y contrato guardados')&&(contratos[r.cliente]=con,true);
  if(ok){anio=+r.fecha.slice(0,4);$('dlg').close();refrescar()}
  $('bGuardar').disabled=false};
$('bCerrar').onclick=()=>$('dlg').close();
$('bBorrar').onclick=async e=>{
  if(e.target.textContent==='Borrar'){e.target.textContent='Sí, borrar';return}
  const r=edit;
  if(await hacer(()=>Datos.borrar(r),'Mantenimiento borrado')){regs=regs.filter(x=>x.id!==r.id);if(sel&&!clientes().includes(sel))sel=null;$('dlg').close();refrescar()}};
async function guardar(r,ok){
  let n;if(!await hacer(async()=>{n=await Datos.guardar(r)},ok))return false;
  regs=regs.filter(x=>x.id!==n.id).concat(n);refrescar();return true}
let tA;function aviso(t,e){$('aviso').textContent=t;$('aviso').className=e?'e':'';$('aviso').hidden=false;($('dlg').open?$('dlg'):document.body).append($('aviso'));clearTimeout(tA);tA=setTimeout(()=>$('aviso').hidden=true,e?7000:2600)}
async function hacer(f,ok,mal){
  ocupado++;try{await f();aviso(ok);return true}
  catch(e){mal?.();aviso(e.status===403?'Tu cuenta puede ver los mantenimientos, pero no cambiarlos.':'No se guardó. Revisa la conexión e intenta de nuevo.',true);return false}
  finally{ocupado--}}

/* ---- controles ---- */
$('lienzo').onclick=e=>{const t=e.target;
  if(t.id==='limpiar'){vista='todas';$('q').value=$('fT').value=$('fP').value='';return pintar()}
  if(t.id==='entrar')return entrar();if(t.id==='reintentar')return iniciar();
  const f=t.closest('.fila[data-c]');if(!f)return;
  const m=t.closest('.m');if(m)return abrir(regs.find(r=>r.id===m.dataset.r));
  if(t.closest('.pl')){sel=f.dataset.c;pintar();$('pX').focus();return}
  const p=t.closest('.pista').getBoundingClientRect(),d=Math.min(dias(anio)-1,Math.max(0,Math.floor((e.clientX-p.left)/p.width*dias(anio))));
  abrir({cliente:f.dataset.c,fecha:new Date(Date.UTC(anio,0,1+d)).toISOString().slice(0,10)})};
$('nuevo').onclick=()=>abrir({cliente:sel||''});
$('vistas').onclick=e=>{const b=e.target.closest('[data-v]');if(b){vista=b.dataset.v;pintar();document.querySelector(`[data-v=${vista}]`).focus()}};
$('ant').onclick=()=>{anio--;pintar()};$('sig').onclick=()=>{anio++;pintar()};
$('q').oninput=$('fT').onchange=$('fP').onchange=pintar;
const menu=a=>{$('menu').hidden=!a;$('mas').setAttribute('aria-expanded',a)};
$('mas').onclick=()=>menu($('menu').hidden);
document.addEventListener('click',e=>{if(!e.target.closest('.mas'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||$('dlg').open)return;if(!$('menu').hidden)menu(false);else if(sel)cerrarPanel()});
$('imprimir').onclick=()=>{menu(false);print()};
$('exportar').onclick=()=>{menu(false);if(!lista)return;
  const a=document.createElement('a'),d={clientes:Object.fromEntries(clientes().map(c=>[c,meta(c)])),contratos:clientes().filter(c=>contratos[c]),registros:regs.map(({fila,...r})=>r)};
  a.href=URL.createObjectURL(new Blob([JSON.stringify(d,null,1)],{type:'application/json'}));a.download=`respaldo_mantenimientos_${HOY}.json`;a.click()};
$('importar').onclick=()=>{menu(false);if(lista)$('archivo').click()};
// Acepta los respaldos de la versión anterior. Agrega o actualiza por id; nunca borra.
$('archivo').onchange=async e=>{const a=e.target.files[0];e.target.value='';if(!a)return;
  let d;try{d=JSON.parse(await a.text())}catch(x){}
  const l=Array.isArray(d?.registros)?d.registros.filter(r=>r&&r.id&&r.cliente&&r.tipo&&/^\d{4}-\d\d-\d\d$/.test(r.fecha)):[];
  if(!l.length)return aviso('Ese archivo no es un respaldo de mantenimientos.',true);
  if(!confirm(`Se van a agregar o actualizar ${l.length} mantenimientos para todo el equipo. ¿Continuar?`))return;
  let n=0;ocupado++;
  try{for(const r of l){const v=regs.find(x=>x.id===r.id),g=await Datos.guardar({id:String(r.id),cliente:r.cliente,tipo:r.tipo,fecha:r.fecha,persona:r.persona||'',estado:r.estado==='hecho'?'hecho':'programado',fila:v?.fila});regs=regs.filter(x=>x.id!==g.id).concat(g);aviso(`Cargando ${++n} de ${l.length}`)}
    for(const[c,m]of Object.entries(d.clientes||{}))if(Number.isInteger(m)&&m>0&&m!==meta(c)){await Datos.guardarMeta(c,m);metas[c]=m}
    for(const c of Array.isArray(d.contratos)?d.contratos:[])if(!contratos[c]){await Datos.guardarContrato(c,true);contratos[c]=true}
    aviso(`Respaldo cargado: ${n} mantenimientos`)}
  catch(x){aviso(`Se cargaron ${n} de ${l.length}. Vuelve a cargar el archivo para terminar.`,true)}
  finally{ocupado--;refrescar()}};

/* ---- inicio y actualización ---- */
const mensaje=(t,b='')=>$('lienzo').innerHTML=`<div class="vacio"><p>${t}</p>${b}</div>`;
async function leer(){
  const[p,r,m]=await Promise.all([Datos.plantas().catch(e=>{if(lista)return plantas;console.warn('Fichas',e);aviso('No se pudo leer la ficha de las plantas.',true);return[]}),Datos.registros(),Datos.datosPlantas()]);
  if(ocupado)return;
  plantas=p;fichas=new Map(p.map(x=>[x.nombre,x.campos]));regs=r;metas=m.metas;contratos=m.contratos;HOY=iso(new Date());
  $('sinc').textContent='Actualizado a las '+new Date().toLocaleTimeString('es-CO',{hour:'numeric',minute:'2-digit'})}
async function iniciar(){
  pintar();mensaje('Abriendo los mantenimientos…');
  try{
    if(!await Datos.sesion())return mensaje('Entra con tu cuenta de Salva Energy para ver los mantenimientos.','<button class="btn pri" id="entrar">Entrar con Microsoft</button>');
    await leer();lista=true;$('nuevo').disabled=false;refrescar()}
  catch(e){console.error(e);mensaje(e.status===403||e.status===404?'Tu cuenta no tiene acceso a los mantenimientos. Pídele acceso al sitio Salva Energy a quien administra SharePoint.':'No se pudo conectar con SharePoint. Revisa tu conexión.','<button class="btn" id="reintentar">Intentar de nuevo</button>')}}
async function entrar(){try{await Datos.entrar();iniciar()}catch(e){aviso('No se completó el inicio de sesión. Si no se abrió la ventana, permite las ventanas emergentes.',true)}}
const alDia=async()=>{if(!lista||ocupado||document.hidden||$('dlg').open)return;try{const n=JSON.stringify([regs,metas,contratos,plantas,HOY]);await leer();if(JSON.stringify([regs,metas,contratos,plantas,HOY])!==n&&!$('dlg').open)refrescar()}catch(e){$('sinc').textContent='Sin conexión, se reintenta en un minuto'}};
setInterval(alDia,6e4);document.addEventListener('visibilitychange',alDia);
iniciar();
