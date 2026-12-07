export const demo = Object.freeze([
  {name:'Cuaderno A5', price:'3,99'},
  {name:'Bolígrafo', price:'3,99'},
  {name:'Bloc de notas', price:'3,99'},
].map(Object.freeze));

export function parseCents(value) {
  const match=String(value).trim().match(/^(\d{1,7})(?:[,.](\d{1,2}))?$/);
  if (!match) throw new RangeError('Escribe un importe no negativo con hasta dos decimales (por ejemplo, 3,99).');
  return BigInt(match[1])*100n+BigInt((match[2]??'').padEnd(2,'0'));
}

export function allocate(amounts, discount) {
  if (!Array.isArray(amounts)||!amounts.length||amounts.length>30||
      amounts.some(a=>typeof a!=='bigint'||a<0n)||typeof discount!=='bigint'||discount<0n) {
    throw new RangeError('Se necesitan entre 1 y 30 importes no negativos, expresados en céntimos.');
  }
  const total=amounts.reduce((a,b)=>a+b,0n);
  if(discount>total) throw new RangeError('El descuento no puede superar el subtotal.');
  if(total===0n) return {total,discount,net:0n,rows:amounts.map(()=>({amount:0n,discount:0n,net:0n,extra:false,independent:0n})),independentTotal:0n};
  const rows=amounts.map((amount,index)=>{
    const product=amount*discount;
    return {index,amount,discount:product/total,remainder:product%total,extra:false,independent:(product*2n+total)/(2n*total)};
  });
  const left=discount-rows.reduce((n,r)=>n+r.discount,0n);
  const rank=[...rows].sort((a,b)=>a.remainder===b.remainder?a.index-b.index:a.remainder>b.remainder?-1:1);
  for(let i=0;i<Number(left);i++){rank[i].discount++;rank[i].extra=true;}
  return {total,discount,net:total-discount,rows:rows.map(r=>({...r,net:r.amount-r.discount})),independentTotal:rows.reduce((n,r)=>n+r.independent,0n)};
}

export function euro(cents) {
  const sign=cents<0n?'−':'';
  const n=cents<0n?-cents:cents;
  return sign+String(n/100n).replace(/\B(?=(\d{3})+(?!\d))/g,'.')+','+String(n%100n).padStart(2,'0')+' €';
}
