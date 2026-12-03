export const scenarios = {
  race: {
    title: 'Respuesta fuera de orden',
    description: 'La primera petición tarda 900 ms. La segunda se lanza en el instante 120 ms y vuelve en 180 ms.',
    events: [{at:0,query:'ca',latency:900},{at:120,query:'café',latency:180}]
  },
  failure: {
    title: 'Falla la última búsqueda',
    description: 'La búsqueda nueva devuelve un error. La anterior responde más tarde y no debe ocultarlo.',
    events: [{at:0,query:'ca',latency:900},{at:120,query:'café',latency:180,fail:true}]
  },
  clear: {
    title: 'Campo borrado',
    description: 'Se limpia la entrada a 120 ms, cuando todavía hay una petición pendiente.',
    events: [{at:0,query:'ca',latency:900},{at:120,query:''}]
  }
};

const products = ['Cable HDMI','Candado de viaje','Cargador USB-C','Café molido','Café en grano',
  'Taza de cerámica','Zapatillas urbanas','Mochila plegable'];
export function findProducts(query) {
  const clean=query.trim().toLocaleLowerCase('es');
  if(!clean) return [];
  return products.filter(label=>label.toLocaleLowerCase('es').startsWith(clean));
}
const empty = () => ({status:'empty',query:'',products:[]});
const pending = query => ({status:'pending',query,products:[]});
const rows = query => ({status:'success',query,products:findProducts(query)});

export function initialState() {
  return {query:'',latest:0,broken:empty(),fixed:empty(),timeline:[]};
}
export function event(state, action) {
  const t = action.at;
  if(action.type==='start'){
    const query=action.query.trim();
    const id=state.latest+1;
    const panel=query?pending(query):empty();
    return { ...state, query,latest:id,broken:panel,fixed:panel,
      timeline:[...state.timeline,{at:t,query,id,type:query?'start':'clear'}] };
  }
  if(action.type!=='response') throw new TypeError('Evento no reconocido');
  const current=action.id===state.latest;
  const panel=action.fail?{status:'error',query:action.query,products:[]}:rows(action.query);
  return {...state,broken:panel,fixed:current?panel:state.fixed,
    timeline:[...state.timeline,{at:t,query:action.query,id:action.id,type:action.fail?'failure':'response',current}]};
}
export function makeLab({onChange=()=>{},schedule=setTimeout,cancel=clearTimeout}={}) {
  let state=initialState();
  const timers=new Set();
  const queue=(fn,at)=>{
    const handle=schedule(()=>{timers.delete(handle);fn();},at);
    timers.add(handle);
  };
  const emit = () => onChange(state,timers.size>0);
  const reduce = action => {state=event(state,action);};
  function reset(){
    for(const timer of timers) cancel(timer);
    timers.clear();
    state=initialState();
    emit();
  }
  return {
    reset,
    play(key,speed=1) {
      if(!Object.hasOwn(scenarios,key)) throw new TypeError('Escenario no reconocido');
      if(!Number.isFinite(speed)||speed<=0) throw new RangeError('Velocidad no válida');
      reset();
      const actions=scenarios[key].events.flatMap((entry,index)=>{
        const id=index+1;
        const start={type:'start',query:entry.query,at:entry.at};
        return entry.query?[start,{type:'response',query:entry.query,at:entry.at+entry.latency,id,fail:entry.fail}]:[start];
      }).sort((a,b)=>a.at-b.at);
      // Program every action from the same clock, so a delayed start callback
      // does not independently shift the corresponding response in the replay.
      for(const action of actions) {
        if(action.at===0) continue;
        queue(()=>{reduce(action);emit();},action.at/speed);
      }
      reduce(actions[0]);
      emit();
    },
    get state(){return state;}
  };
}
