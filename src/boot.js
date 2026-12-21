const start=d=>{
  let saved=null;try{saved=JSON.parse(localStorage.getItem(KEY))}catch(e){}
  loadState(d,saved);
  window.claude?.hot?.snapshot?.(()=>S);
  render();if(S.report)showReport();else if(S.event)showEvent();
};
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
// Developer access for testing tools (open the page with #dev). Never needed in play.
if(location.hash.includes('dev'))window.__manor={get S(){return S},set S(v){S=v},render,save,LOCS,NPCS,T,takeOver,endDay,showEvent};
