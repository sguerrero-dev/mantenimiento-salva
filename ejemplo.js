// Modo ejemplo: se abre con ?ejemplo al final del link. Mantenimientos inventados, solo en memoria; nunca escribe en SharePoint.
if(new URLSearchParams(location.search).has('ejemplo')){
  let L=[],M={},C={},n=0,listo=false;
  const leerPlantas=Datos.plantas,Q=['Técnico 1','Técnico 2','Técnico 3'];
  const hoy=new Date(),A=hoy.getFullYear();
  const iso2=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
  const add=(cliente,t,a,m,d,q)=>{const f=iso2(new Date(a,m-1,d));L.push({id:'ej'+(++n),fila:'e'+n,cliente,tipo:TIPOS[t],fecha:f,persona:q==null?'':Q[q%3],estado:f<=iso2(hoy)?'hecho':'programado'})};
  function llenar(ps){ps.forEach(({nombre:c},i)=>{
    const k=i%6,m=1+i%3,d=3+(i*7)%24,con=i%5<3;if(con)C[c]=true;
    add(c,0,A,m,d,i);
    if(k!==4)add(c,1,A,m+4,1+(i*5)%27,i+1);
    if(k===0||k===3)add(c,2,A,m+8,2+(i*3)%25,i+2);
    if(con&&k===1){const v=new Date();v.setDate(v.getDate()-10-i);add(c,2,v.getFullYear(),v.getMonth()+1,v.getDate(),i%2?null:0);L[L.length-1].estado='programado'}
    if(con&&k===2){const v=new Date();v.setDate(v.getDate()+1+i%20);add(c,0,v.getFullYear(),v.getMonth()+1,v.getDate(),i)}
    if(k===5){add(c,0,A,m+4,12+i%10,2);M[c]=4}
    
    if(con){add(c,0,A+1,1+i%4,5+(i*7)%22,i);add(c,1,A+1,6+i%4,3+(i*5)%24,i%4?i+1:null)}})}
  let espera;
  const base=()=>espera??=leerPlantas().then(p=>{if(!listo){llenar(p);listo=true}return p},e=>{espera=null;throw e});
  Object.assign(Datos,{plantas:base,
    registros:async()=>{await base();return structuredClone(L)},datosPlantas:async()=>{await base();return{metas:{...M},contratos:{...C}}},
    guardar:async r=>{const x={...r,fila:r.fila||'e'+(++n)};L=L.filter(y=>y.id!==x.id).concat(x);return x},
    borrar:async r=>{L=L.filter(y=>y.id!==r.id)},guardarMeta:async(c,v)=>{M[c]=v},guardarContrato:async(c,v)=>{C[c]=v}});
  document.getElementById('exportar').hidden=document.getElementById('importar').hidden=true;
  const b=document.createElement('div');b.className='ejemplo';b.innerHTML='Simulación: los mantenimientos y técnicos son inventados y no se guardan. <a href="./">Ir a la app real</a>';document.body.prepend(b);
}
