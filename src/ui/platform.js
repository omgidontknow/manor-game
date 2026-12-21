const $=id=>document.getElementById(id);
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
UI.changed=()=>{save();render()};
UI.dayEnded=()=>{save();render();showReport()};
