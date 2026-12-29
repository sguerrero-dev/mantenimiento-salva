// Conexión con SharePoint (Microsoft 365 de Salva Energy). Expone window.Datos.
{
const MS={clientId:'ff443cac-00cd-456c-a1de-faa98b027d9a',tenant:'ef96ce33-bf4b-40b7-9954-1838a49c0f36',scopes:['Sites.ReadWrite.All']};
// Dirección de retorno ya registrada en Microsoft Entra (repo generador-preventas)
const VUELTA=location.origin+'/generador-preventas/auth.html';
const SITIO='/sites/salvaenergy.sharepoint.com:/sites/SalvaEnergy9';
const FICHAS='MARIA JOSE (1)/salva-energy/Programacion Mantenimiento/datos.js';
const REG='Mantenimientos',META='Mantenimientos Metas';
const JS={'Content-Type':'application/json'};
let app=null,cuenta=null,sitio=null,metas=new Map(),cola=Promise.resolve();

const cargarMsal=()=>new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@azure/msal-browser@2.38.3/lib/msal-browser.min.js';s.onload=ok;s.onerror=()=>no(new Error('No cargó el inicio de sesión'));document.head.append(s)});
async function callado(){
  if(cuenta)try{return(await app.acquireTokenSilent({scopes:MS.scopes,account:cuenta})).accessToken}catch(e){}
  const r=await app.ssoSilent({scopes:MS.scopes,...(cuenta?{loginHint:cuenta.username}:{domainHint:'salva-energy.com'})});
  cuenta=r.account;return r.accessToken}
async function sesion(){
  if(!app){await cargarMsal();
    app=new msal.PublicClientApplication({auth:{clientId:MS.clientId,authority:'https://login.microsoftonline.com/'+MS.tenant,redirectUri:VUELTA},cache:{cacheLocation:'localStorage'}});
    await app.handleRedirectPromise().catch(()=>{})}
  cuenta=app.getAllAccounts().find(c=>c.tenantId===MS.tenant)||null;
  try{await callado();return true}catch(e){return false}}
async function entrar(){cuenta=(await app.loginPopup({scopes:MS.scopes,prompt:'select_account'})).account}
async function token(){
  try{return await callado()}
  catch(e){if(!navigator.userActivation?.isActive)throw e;
    const r=await app.acquireTokenPopup({scopes:MS.scopes,account:cuenta});cuenta=r.account;return r.accessToken}}
async function pedir(path,opt={}){
  const r=await fetch(path.startsWith('https://')?path:'https://graph.microsoft.com/v1.0'+path,{cache:'no-store',...opt,headers:{Authorization:'Bearer '+await token(),...opt.headers}});
  if(!r.ok){let m='';try{m=(await r.json()).error.message}catch(e){}throw Object.assign(new Error(m||'Error '+r.status),{status:r.status})}
  return r}
const graph=async(p,o)=>{const r=await pedir(p,o);return r.status===204?null:r.json()};
const base=async()=>'/sites/'+(sitio??=(await graph(SITIO)).id);
const lista=async n=>await base()+'/lists/'+encodeURIComponent(n)+'/items';
async function todo(u){const l=[];while(u){const r=await graph(u);l.push(...r.value);u=r['@odata.nextLink']}return l}

// El archivo es "window.PLANTAS = [ ... ];": se lee solo la parte de datos, sin ejecutarlo
async function plantas(){
  const t=await(await pedir(await base()+'/drive/root:/'+FICHAS.split('/').map(encodeURIComponent).join('/')+':/content')).text();
  const ini=t.indexOf('[',t.indexOf('PLANTAS'));
  return JSON.parse(t.slice(ini,t.lastIndexOf(']')+1))}
const fila=i=>({fila:i.id,cliente:i.fields.Title||'',tipo:i.fields.Tipo||'',fecha:(i.fields.Fecha||'').slice(0,10),persona:i.fields.Persona||'',estado:i.fields.Estado==='hecho'?'hecho':'programado',id:i.fields.Clave||'f'+i.id});
const registros=async()=>(await todo(await lista(REG)+'?$expand=fields($select=Title,Tipo,Fecha,Persona,Estado,Clave)&$top=500')).map(fila).filter(r=>r.cliente&&/^\d{4}-\d\d-\d\d$/.test(r.fecha));
async function leerMetas(){
  metas=new Map();const m={},contratos={};
  for(const i of await todo(await lista(META)+'?$expand=fields($select=Title,Meta,Contrato)&$top=500')){metas.set(i.fields.Title,i.id);if(i.fields.Meta)m[i.fields.Title]=i.fields.Meta;if(i.fields.Contrato==='Sí')contratos[i.fields.Title]=true}
  return{metas:m,contratos}}
async function guardar(r){
  const fields={Title:r.cliente,Tipo:r.tipo,Fecha:r.fecha,Persona:r.persona||'',Estado:r.estado,Clave:r.id};
  if(r.fila){await graph(await lista(REG)+'/'+r.fila+'/fields',{method:'PATCH',headers:JS,body:JSON.stringify(fields)});return r}
  return{...r,fila:(await graph(await lista(REG),{method:'POST',headers:JS,body:JSON.stringify({fields})})).id}}
const borrar=async r=>{await pedir(await lista(REG)+'/'+r.fila,{method:'DELETE'})};
// Una fila por planta: meta del año y si tiene contrato. En cola, para no crear dos filas de la misma planta
const guardarPlanta=(c,campos)=>cola=cola.catch(()=>{}).then(()=>escribirPlanta(c,campos));
async function escribirPlanta(cliente,campos){
  const f=metas.get(cliente);
  if(f)await graph(await lista(META)+'/'+f+'/fields',{method:'PATCH',headers:JS,body:JSON.stringify(campos)});
  else metas.set(cliente,(await graph(await lista(META),{method:'POST',headers:JS,body:JSON.stringify({fields:{Title:cliente,...campos}})})).id)}
window.Datos={sesion,entrar,plantas,registros,datosPlantas:leerMetas,guardar,borrar,guardarMeta:(c,Meta)=>guardarPlanta(c,{Meta}),guardarContrato:(c,si)=>guardarPlanta(c,{Contrato:si?'Sí':'No'})};
}
