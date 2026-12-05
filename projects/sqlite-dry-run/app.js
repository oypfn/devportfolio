const $=id=>document.getElementById(id);
let run=0;
function describe(snapshot){
  return snapshot.columns.join(', ')+' · '+(snapshot.indexes.length?'índice único activo':'sin índice nuevo');
}
async function demo(mode){
  const token=++run;
  $('clean').setAttribute('aria-pressed',mode==='clean');
  $('conflict').setAttribute('aria-pressed',mode==='conflict');
  for(const id of ['before','during','after'])$(id).textContent='';
  $('rows').replaceChildren();
  $('status').classList.remove('bad');$('status').textContent='Ejecutando ensayo…';
  try{
    const response=await fetch('./api/demo?sample='+mode);
    if(!response.ok)throw Error('HTTP '+response.status);
    const data=await response.json();
    if(token!==run)return;
    const blocked=data.state==='blocked';
    for(const id of ['before','during','after'])$(id).textContent=blocked&&id==='during'?'No se modifica el esquema':describe(data[id]);
    $('status').classList.toggle('bad',blocked);
    $('status').textContent=blocked
      ? 'Bloqueada · '+data.issues.map(x=>x.ref+' coincide en filas '+x.ids.join(' y ')).join('; ')
      : 'ROLLBACK completado · '+data.rows.length+' referencias verificadas · No se guardó ningún cambio';
    const issues=new Set(data.issues.flatMap(x=>x.ids));
    for(const row of data.rows){
      const tr=document.createElement('tr');const issue=issues.has(row.id);tr.classList.toggle('bad',issue);
      for(const value of [row.id,JSON.stringify(row.original),row.normal,issue?'Duplicado':'OK']){
        const td=document.createElement('td');td.textContent=value;tr.append(td);
      }
      $('rows').append(tr);
    }
  }catch{if(token===run){$('status').classList.add('bad');$('status').textContent='No se pudo ejecutar el ensayo. Vuelve a elegir un escenario.';}}
}
$('clean').addEventListener('click',()=>demo('clean'));
$('conflict').addEventListener('click',()=>demo('conflict'));
demo('clean');
