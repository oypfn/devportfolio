const scales = {g:[1n,'masa'],kg:[1000n,'masa'],ml:[1n,'volumen'],l:[1000n,'volumen']};
export function decimal(value, places, label){
 const s=String(value).trim();
 if(!new RegExp('^\\d{1,7}(?:[.,]\\d{1,'+places+'})?$').test(s)) throw Error(label+' no válido.');
 const [a,b='']=s.split(/[.,]/);
 return BigInt(a)*10n**BigInt(places)+BigInt(b.padEnd(places,'0'));
}
export function normalize({price,quantity,unit,packs}){
 const c=decimal(price,2,'Precio'), q=decimal(quantity,3,'Cantidad');
 if(!Object.hasOwn(scales,unit)) throw Error('Unidad no válida.');
 if(!/^\d{1,3}$/.test(String(packs))||BigInt(packs)<1n) throw Error('Indica de 1 a 999 envases.');
 if(q===0n) throw Error('La cantidad debe ser mayor que cero.');
 const [mult,kind]=scales[unit];
 return {cents:c,milli:q*mult*BigInt(packs),kind};
}
const round=(n,d)=>(2n*n+d)/(2n*d);
export function compare(first,second){
 const a=normalize(first), b=normalize(second);
 if(a.kind!==b.kind) throw Error('Compara dos pesos o dos volúmenes, no uno de cada tipo.');
 const diff=a.cents*b.milli-b.cents*a.milli, unit=a.kind==='masa'?'kg':'L';
 return {winner:diff===0n?'equal':diff<0n?'a':'b',unit,a:round(a.cents*1000000n,a.milli),b:round(b.cents*1000000n,b.milli),aMilli:a.milli,bMilli:b.milli,
   percentTenths:diff===0n?0n:diff>0n?round(diff*1000n,a.cents*b.milli):round(-diff*1000n,b.cents*a.milli)};
}
export function euros(cents){return (cents/100n).toString()+','+(cents%100n).toString().padStart(2,'0')+' €';}
