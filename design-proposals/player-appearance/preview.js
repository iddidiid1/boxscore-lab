const el = id => document.getElementById(id);
const names = ["Portrait", "Full body"];
const sample = ["face","body"];
let saved = [...sample], draft = null, slot = 0, generation = 0;
const changed = () => draft && draft.some((value,i) => value !== saved[i]);
function message(text="",error=false) {
  el("message").textContent = text;
  el("message").classList.toggle("error",error);
}
function image(src,i) {
  if (!src) return "";
  return src===sample[i] ? '<span role="img" aria-label="'+names[i]+'" class="sample '+src+'"></span>'
    : '<img alt="'+names[i]+'" src="'+src+'">';
}
function draw() {
  el("portrait").innerHTML = image(saved[0],0);
  el("cancel").hidden = el("hint").hidden = !draft;
  el("edit").textContent = draft ? "Save changes" : "Edit images";
  el("edit").disabled = !!draft && !changed();
  el("gallery").innerHTML = (draft || saved).map((src,i) => {
    const actions = draft ? '<div class="group"><button data-action="pick">'+(src?"Replace":"Add image")+'</button>'+
      (src?'<button class="remove" data-action="remove">Remove</button>':'')+'</div>':"";
    return '<article data-slot="'+i+'" class="app-surface app-surface--'+(draft?"editor":"data")+'">'+
      '<button aria-label="'+(src?"View ":"Add ")+names[i]+'" class="photo '+(src?"":"blank")+'" data-action="'+(src?"view":"pick")+'">'+
      (src?image(src,i):"+ Add "+names[i].toLowerCase())+'</button>'+
      '<div class="caption line"><div><h2>'+names[i]+'</h2><small>'+
      (i?"Blueprint only":"Also shown on player detail")+'</small></div>'+actions+'</div></article>';
  }).join("");
}
function navigate(blue) {
  if (changed() && !confirm("Discard unsaved image changes?")) return;
  draft=null;
  generation++;
  el("blueprint").hidden = !blue;
  el("detail").hidden = blue;
  el("compare").hidden = blue;
  message();
  draw();
  window.scrollTo(0,0);
}
el("open").onclick=()=>navigate(true);
el("back").onclick=()=>navigate(false);
el("compare").onclick=()=>{
  const split=el("detail").classList.toggle("split");
  const portrait=el("portrait");
  if(split) document.querySelector(".player-detail-hero").prepend(portrait);
  else document.querySelector(".player-number-masthead").append(portrait);
  el("compare").textContent=split?"Show previous layout":"Show new layout";
};
function reset(empty){
  if(changed() && !confirm("Discard unsaved image changes?"))return;
  saved=empty?[null,null]:[...sample];
  draft=null; generation++; message(); draw();
}
el("reset").onclick=()=>reset(false);
el("empty").onclick=()=>reset(true);
el("edit").onclick=()=>{
  generation++;
  if(!draft){draft=[...saved];message();}
  else {saved=draft; draft=null; message("Images saved for this preview.");}
  draw();
};
el("cancel").onclick=()=>{draft=null;generation++;message();draw();};
el("gallery").onclick=e=>{
  const button=e.target.closest("button");
  if(!button)return;
  slot=Number(button.closest("article").dataset.slot);
  const action=button.dataset.action;
  message();
  if(action==="view"){
    el("original").innerHTML=image((draft||saved)[slot],slot);
    el("original").classList.remove("large");
    el("zoom").textContent="Zoom in";
    el("title").textContent=names[slot];
    el("viewer").showModal();
    el("viewport").scrollTo(0,0);
  } else if(action==="remove"){
    generation++;
    draft[slot]=null;draw();
    message(names[slot]+" will be removed when you save.");
  } else {
    el("file").value="";
    el("file").click();
  }
};
el("close").onclick=()=>el("viewer").close();
el("zoom").onclick=()=>{
  const large=el("original").classList.toggle("large");
  el("zoom").textContent=large?"Fit image":"Zoom in";
  const view=el("viewport");
  view.scrollLeft=large?view.clientWidth/2:0;
  view.scrollTop=0;
};
el("file").onchange=async e=>{
  const file=e.target.files[0], index=slot, id=++generation;
  if(!file)return;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>10*1024*1024)
    return message("Choose a PNG, JPEG or WebP image up to 10 MB.",true);
  const url=URL.createObjectURL(file);
  const test=new Image();
  test.src=url;
  try{await test.decode();}
  catch{ URL.revokeObjectURL(url);if(id===generation)message("Could not read this image. Choose another file.",true);return; }
  if(id!==generation){URL.revokeObjectURL(url);return;}
  draft ??= [...saved];
  draft[index]=url;
  draw();message("Preview updated. Save changes to keep this image.");
};
// Illustrative games only. Keep the event selection intact when switching layouts.
const games=[
  ["Bay City","Dec 18","Harbor Classic",32,6,9,12,22,4,9,36,9.2],
  ["Eastside","Dec 15","Harbor Classic",24,4,7,9,20,3,8,34,8.4],
  ["Summit","Nov 30","Metro Cup",21,7,4,8,18,3,7,32,7.8],
  ["Riverside","Nov 27","Metro Cup",22,4,8,8,17,2,6,31,8.2]
];
function scope(){
  const event=el("event").value;
  const rows=games.filter(row=>!event||row[2]===event);
  const total=i=>rows.reduce((sum,row)=>sum+row[i],0);
  const avg=i=>(total(i)/rows.length).toFixed(1);
  const pct=(m,a)=>(100*m/a).toFixed(1)+"%";
  const scores={"":[86,42,67],"Harbor Classic":[92,36,80],"Metro Cup":[78,48,61]}[event];
  el("award").hidden=event==="Metro Cup";
  el("noAward").hidden=!el("award").hidden;
  el("games").innerHTML=rows.map(r=>"<tr><td>vs "+r[0]+"<small>For Harbor Kings</small></td>"+
    [...r.slice(1,6),pct(r[6],r[7]),pct(r[8],r[9]),r[10],r[11]].map(v=>"<td>"+v+"</td>").join("")+"</tr>").join("");
  el("bars").innerHTML=["Points","Rebounds","Assists"].map((key,i)=>[key,scores[i]]).map(([key,value])=>
  '<div class="player-performance-row"><div class="player-performance-row-header"><span class="label">'+key+'</span><span class="player-performance-score">'+value+'</span></div>'+
  '<div class="player-performance-segments">'+Array.from({length:10},(_,i)=>
    '<div class="player-performance-segment"><div class="player-performance-segment-fill" style="width:'+Math.min(100,Math.max(0,(value-i*10)*10))+'%"></div></div>').join("")+'</div></div>').join("");
  el("stats").innerHTML=[["PTS",avg(3)],["REB",avg(4)],["AST",avg(5)],["FG%",pct(total(6),total(7))],["3PT%",pct(total(8),total(9))],["Rating",avg(11)]].map(([key,v])=>'<div><span class="label">'+key+'</span><strong>'+v+'</strong></div>').join("");
}
el("event").onchange=scope;
scope();
draw();
