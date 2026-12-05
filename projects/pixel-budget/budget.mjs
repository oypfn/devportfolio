export const KIB = 1024;
export function fit(width,height,max){
  if (![width,height,max].every(x=>Number.isSafeInteger(x)&&x>0)) throw new RangeError('Dimensiones no válidas');
  const ratio=Math.min(1,max/Math.max(width,height));
  return [Math.max(1,Math.round(width*ratio)),Math.max(1,Math.round(height*ratio))];
}
export function budget(original,output,kib){
  if (![original,output,kib].every(x=>Number.isSafeInteger(x)&&x>0)||kib>10000) throw new RangeError('Presupuesto no válido');
  const limit=kib*KIB;
  return {fits:output<=limit, delta:limit-output, saved:original-output, percent:Math.round((1-output/original)*100)};
}
export function validateFile(file){
  if (!file || !['image/png','image/jpeg','image/webp'].includes(file.type)) throw new Error('Elige un PNG, JPEG o WebP.');
  if (file.size<1 || file.size>20*1024*1024) throw new Error('El archivo debe tener entre 1 byte y 20 MiB.');
}
