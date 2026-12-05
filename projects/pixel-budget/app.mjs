import {fit,budget,validateFile,KIB} from './budget.mjs';
const $=id=>document.getElementById(id);
let source=null, run=0, urls=[];
function clear(){for (const url of urls) URL.revokeObjectURL(url);urls=[];for(const id of ['original','result']) $(id).removeAttribute('src');$('download').removeAttribute('href');$('results').hidden=true;}
function message(text,error=false){$('status').textContent=text;$('status').classList.toggle('bad',error);}
const kib=bytes=>(bytes/KIB).toFixed(1).replace('.',',')+' KiB';
const encode=(canvas,quality)=>new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?.type==='image/webp'?resolve(blob):reject(new Error('Este navegador no puede exportar a WebP.')),'image/webp',quality));
async function compare(token=++run){
  clear();
  if (!source) return message('Carga una imagen antes de comparar.',true);
  if (!$('form').reportValidity()) return message('Revisa los valores de los ajustes.',true);
  const input=source, max=Number($('side').value), quality=Number($('quality').value), limit=Number($('limit').value);
  let img;
  try {
    message('Generando la vista previa…');
    img=await createImageBitmap(input);
    if(token!==run) return;
    if(img.width*img.height>36e6) throw new Error('La imagen supera 36 megapíxeles.');
    const [w,h]=fit(img.width,img.height,max);
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    canvas.getContext('2d').drawImage(img,0,0,w,h);
    const blob=await encode(canvas,quality/100);
    if(token!==run)return;
    const info=budget(input.size,blob.size,limit);
    urls=[URL.createObjectURL(input),URL.createObjectURL(blob)];
    $('original').src=urls[0];$('result').src=urls[1];$('download').href=urls[1];
    $('original-size').textContent=kib(input.size);$('output-size').textContent=kib(blob.size);
    $('original-info').textContent=img.width+' × '+img.height+' px';
    $('output-info').textContent=w+' × '+h+' px · calidad '+quality+' %';
    $('results').hidden=false;
    const change=info.saved>=0?Math.abs(info.percent)+' % menos':Math.abs(info.percent)+' % más';
    message((info.fits?'Dentro del presupuesto':'Fuera del presupuesto')+' de '+limit+' KiB · '+change+' de peso',!info.fits);
  } catch(e){if(token===run)message(e instanceof DOMException?'No se pudo leer la imagen.':e.message,true);}
  finally{img?.close();}
}
async function sample(){
  const token=++run;
  source=null;clear();$('file').value='';message('Cargando ejemplo…');
  try{const response=await fetch('./media/paisaje.png');if(!response.ok)throw Error();const img=await response.blob();if(token===run){source=img;await compare(token);}}
  catch{if(token===run)message('No se pudo cargar el ejemplo.',true);}
}
$('sample').addEventListener('click',sample);
$('file').addEventListener('change',()=>{++run;source=null;clear();try{const file=$('file').files[0];validateFile(file);source=file;compare();}catch(e){message(e.message,true);}});
$('form').addEventListener('submit',event=>{event.preventDefault();compare();});
for (const id of ['limit','side','quality']) $(id).addEventListener('input',()=>{++run;clear();message('Ajustes modificados. Pulsa Comparar para actualizar.');});
sample();
