const day=1440;
export function minute(s){
 if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s)) throw Error('Introduce todas las horas en formato HH:MM.');
 const [h,m]=s.split(':').map(Number);return h*60+m;
}
export function calculate(start,end,breaks){
 const a=minute(start), z=minute(end);
 if(a===z) throw Error('La entrada y la salida no pueden coincidir.');
 const b=z<a?z+day:z;
 const pos=m=>(m<a?m+day:m);
 const raw=breaks.map(([from,to],i)=>{
  const x=pos(minute(from)), y=pos(minute(to));
  if(x>=y || x<a || y>b) throw Error('Pausa '+(i+1)+': intervalo no válido dentro del turno.');
  return [x,y];
 }).sort((x,y)=>x[0]-y[0]||x[1]-y[1]);
 const merged=[];
 for(const [x,y] of raw){
  const last=merged.at(-1);
  if(last&&x<=last[1]) last[1]=Math.max(last[1],y);
  else merged.push([x,y]);
 }
 const sum=rows=>rows.reduce((n,[x,y])=>n+y-x,0);
 const total=b-a, paused=sum(merged);
 return {start:a,end:b,total,paused,net:total-paused,avoided:sum(raw)-paused,merged,nextDay:b>=day};
}
export function clock(n){return String(Math.floor(n%day/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')+(n>=day?' (+1)':'');}
export function duration(n){return Math.floor(n/60)+' h '+String(n%60).padStart(2,'0')+' min';}
