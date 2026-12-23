/* All artwork stays in this tab until the user asks to download a file. */
(function(){
  "use strict";
  const I=globalThis.Ink,$=id=>document.getElementById(id);
  const paths={
    brush:"M10 14L17 4Q20 1 22 4L13 16M12 17Q11 22 3 21Q5 20 5 17Q7 11 12 17Z",
    eraser:"M3 13L13 3Q14 2 15 3L21 9Q22 10 21 11L11 21H9L3 15Q2 14 3 13ZM8 8L16 16M10 21H22",
    fill:"M5 3L12 10M2 13L11 4L20 13L11 22ZM4 13H18M20 16Q16 21 20 21Q24 21 20 16Z",
    pick:"M6 18H9L18 9L15 6L6 15ZM6 18L3 21M13 4L20 11M16 6L19 3Q22 2 21 5L18 8",
    undo:"M8 5L3 10L8 15M4 10H14Q21 10 21 18",
    redo:"M16 5L21 10L16 15M20 10H10Q3 10 3 18",
    clear:"M5 8V5H8M16 5H19V8M5 16V19H8M16 19H19V16M9 9L15 15M9 15L15 9",
    folder:"M3 6Q3 4 5 4H10L13 7H19Q21 7 21 9V18Q21 20 19 20H5Q3 20 3 18ZM3 10H21",
    save:"M4 3H16L21 8V20Q21 21 20 21H4Q3 21 3 20V4Q3 3 4 3ZM8 3V9H16V3M7 21V14H17V21",
    export:"M12 3V15M7 10L12 15L17 10M3 15V19Q3 21 5 21H19Q21 21 21 19V15",
    help:"M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12 M9 9A3 3 0 1 1 13 12Q12 12 12 14M12 17H12.1",
    mix:"M4 19L16 7L19 10L7 22H4ZM13 10L16 13M7 3V8M4.5 5.5H9.5M19 15V21M16 18H22",
    onion:"M16 12A7 7 0 1 1 2 12A7 7 0 1 1 16 12M22 12A7 7 0 1 1 8 12A7 7 0 1 1 22 12",
    prev:"M5 5V19M18 5L9 12L18 19Z",next:"M19 5V19M6 5L15 12L6 19Z",
    play:"M6 4L20 12L6 20Z",pause:"M7 5V19H10V5ZM14 5V19H17V5Z",
    left:"M10 5L3 12L10 19M4 12H21",right:"M14 5L21 12L14 19M20 12H3",
    copy:"M4 15H3V3H15V4M9 9H21V21H9Z",plus:"M12 4V20M4 12H20",
    remove:"M3 6H21M6 6L7 21H17L18 6M9 6V3H15V6M10 10V17M14 10V17",
    close:"M5 5L19 19M5 19L19 5",
    gallery:"M3 4H21V20H3ZM3 17L8 12L12 16L15 13L21 18M15 9H15.2",
    grid:"M3 4H21V20H3ZM12 4V20M3 12H21",
    open:"M12 16V3M6 9L12 3L18 9M3 15V20H21V15"
  };
  function icon(name){
    const fill=name==="play"||name==="pause"?"currentColor":"none";
    return `<svg viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  }
  const zh={
    title:"项目名称",dirty:"未保存的修改",projects:"项目",create:"项目",save:"保存",export:"导出",help:"使用指南",lang:"English",
    brush:"画笔",eraser:"橡皮",fill:"填色",pick:"吸管",undo:"撤销",redo:"重做",clear:"清空当前帧",
    insert:"加帧",copy:"复制",remove:"删除当前帧",left:"向左移动此帧",right:"向右移动此帧",prev:"上一帧",next:"下一帧",play:"播放",pause:"暂停",
    width:"笔刷宽度",palette:"色板",custom:"修改此色",onion:"洋葱皮",opacity:"不透明度",before:"前一帧",after:"后一帧",
    fps:"每秒拍数",hold:"停留",frame:"帧",paper:"纸色",close:"关闭",color:"色号",strip:"时间线",draw:"绘制动画",
    import:"插入 PNG 帧",importTip:"按比例缩放到画布并转换到当前色板，透明部分用纸色填充。",badImage:"PNG 无效或超限：8 MiB，边长 4096，最多 838 万像素。",
    open:"从文件打开",openTip:"载入 .inkmotion.json 文件，最多 38 MiB。",
    blank:"新建空白画册",blankTip:"768 × 480 像素，16 色，最多 72 帧。",
    koi:"示例 · 潮跃",koiTip:"鱼尾、涌浪与云朵，12 帧循环。",
    bounce:"示例 · 弹跳球",bounceTip:"用 18 帧学习节奏、挤压与伸展。",
    warn:"切换项目前，请先保存要保留的修改。",confirm:"放弃当前未保存的修改并继续？",
    gif:"循环 GIF",gifTip:"保留每帧停留时间，包含纸色。",
    png:"当前帧 PNG",pngTip:"原尺寸导出当前画面，不含洋葱皮。",
    sheet:"PNG 序列图",sheetTip:"依次从左到右、从上到下，每帧只放一次。",
    project:"可编辑项目",projectTip:"包含全部帧、色板和速度。稍后仍能继续绘制。",
    error:"无效的画册或文件过大。当前画册未被替换。",failed:"导出失败。请查看内存或浏览器下载设置。",
    ready:"已生成文件：",busy:"生成中…",full:"已达到 72 帧上限。",one:"至少保留一帧。",badName:"请输入 1–64 个字符的有效名称。",
    touch:"画笔拖动绘制；按住 Shift 拖动可画直线。可拖动缩略图排序，也可用左右移动按钮。点击画面后，方向键移动光标，回车落笔。",
    swatch:"修改色板会同时替换所有帧的对应颜色。第一个色块是纸色。红色和蓝色洋葱皮只显示相邻帧中变化的笔迹，不会导出。",
    local:"仅保存在本页内存中。关闭或刷新前请保存项目。浏览器若取消了下载，请重新保存。",tools:"画笔 / 橡皮 / 填色 / 吸管",
    times:"上一帧 / 下一帧",more:"复制 / 新帧",action:"撤销 / 重做",motion:"播放 / 暂停",saveKey:"保存项目",stamp:"落笔",
    notice:"色板修改将应用到所有帧，可撤销。",seconds:"秒",traceInfo:"前后帧",timeline:"时间线",
    canvas:"方向键移动，Shift 方向键每次移动十像素，回车在画布上使用当前工具。"
  };
  const en={
    title:"Project name",dirty:"Unsaved changes",projects:"Project",create:"Project",save:"Save",export:"Export",help:"Studio guide",lang:"中文",
    brush:"Brush",eraser:"Eraser",fill:"Fill",pick:"Eyedropper",undo:"Undo",redo:"Redo",clear:"Clear current frame",
    insert:"Add",copy:"Duplicate",remove:"Delete frame",left:"Move frame left",right:"Move frame right",prev:"Previous frame",next:"Next frame",play:"Play",pause:"Pause",
    width:"Brush width",palette:"Palette",custom:"Edit across frames",onion:"Onion skin",opacity:"Opacity",before:"Previous",after:"Next",
    fps:"Ticks per second",hold:"Hold",frame:"Frame",paper:"Paper",close:"Close",color:"Color",strip:"Timeline",draw:"Animation canvas",
    import:"Insert a PNG frame",importTip:"Fit to canvas, map to this palette, flatten transparency over paper.",badImage:"Invalid PNG or above limits: 8 MiB, 4096 px per edge, 8 MP.",
    open:"Open a project",openTip:"Load an .inkmotion.json file, up to 38 MiB.",
    blank:"New flipbook",blankTip:"768 × 480 pixels, 16 colors, up to 72 frames.",
    koi:"Sample · Rising tide",koiTip:"Waving fins and drifting clouds in a 12-frame loop.",
    bounce:"Sample · Rubber ball",bounceTip:"Practice spacing, squash and stretch in 18 frames.",
    warn:"Save your edits before changing projects.",confirm:"Discard unsaved edits and continue?",
    gif:"Looping GIF",gifTip:"Every exposure, including holds and paper color.",
    png:"Current frame PNG",pngTip:"Full resolution, no onion skin.",
    sheet:"PNG sprite sheet",sheetTip:"One cell per frame, left to right, then top to bottom.",
    project:"Editable project",projectTip:"Keep all drawings, palette and timing for later.",
    error:"Invalid project or file too large. Existing work is unchanged.",failed:"Export failed. Check memory or download settings.",
    ready:"File prepared: ",busy:"Preparing file…",full:"72-frame limit reached.",one:"Keep at least one frame.",badName:"Enter a valid name of 1–64 characters.",
    touch:"Drag to paint. Shift-drag makes a straight line. Reorder by dragging a thumbnail or use the move buttons. Focus the canvas and use the arrow keys and Enter to stamp.",
    swatch:"Editing a swatch changes that color in every frame. The first swatch is paper. Red and blue onion skins show changes in adjacent drawings and never export.",
    local:"Working in memory only. Save before closing or reloading. Save again if you cancel a browser download.",tools:"Brush / erase / fill / pick",
    times:"Previous / next frame",more:"Duplicate / new frame",action:"Undo / redo",motion:"Play / pause",saveKey:"Save project",stamp:"Stamp",
    notice:"Applied to all frames. Undo to revert.",seconds:"s",traceInfo:"Adjacent frames",timeline:"Timeline",
    canvas:"Move with arrow keys. Hold Shift for ten pixels. Press Enter to use the current tool."
  };
  const keys={brush:"B",eraser:"E",fill:"F",pick:"I",undo:"Ctrl Z",redo:"Ctrl Shift Z",save:"Ctrl S",
    copy:"D",insert:"N",play:"Space",pause:"Space",onion:"O",prev:"←",next:"→",help:"?"};
  const tools=["brush","eraser","fill","pick"];
  const canvas=$("draw"),ctx=canvas.getContext("2d",{alpha:false});
  const temp=document.createElement("canvas");temp.width=I.W;temp.height=I.H;
  const tempCtx=temp.getContext("2d",{alpha:false});
  const image=tempCtx.createImageData(I.W,I.H);
  const linkedLocale = new URLSearchParams(location.search).get("lang")?.toLowerCase();
  const linkedLanguage = ["zh", "zh-cn", "zh-hans"].includes(linkedLocale) ? "zh"
    : linkedLocale === "en" ? "en" : null;
  let t=linkedLanguage==="en"?en:zh;
  let history=new I.History(Sample("koi")),ink=1,tool="brush",onion=false,prior=true,later=true;
  let rendering=false,playing=false,animation=null,stroke=null,timer,drag=null;
  let thumbCache=new WeakMap(),cachePalette,cacheFrames,keyboardPoint=[I.W/2,I.H/2];
  const doc=()=>history.doc, current=()=>doc().frames[doc().at], width=()=>Number($("width").value);
  const pad=n=>String(n).padStart(2,"0");
  function label(id,text){
    const el=$(id);
    el.title=text+(keys[id]?"  ·  "+keys[id]:"");
    el.setAttribute("aria-label",text);
  }
  function toast(info){
    clearTimeout(timer);
    $("toast").textContent=info;$("toast").hidden=false;
    timer=setTimeout(()=>$("toast").hidden=true,3000);
  }
  function localize(){
    document.documentElement.lang=t===zh?"zh-CN":"en";
    document.title="Inkmotion — "+(t===zh?"逐帧画室":"Flipbook studio");
    document.querySelectorAll("[data-t]").forEach(el=>el.textContent=t[el.dataset.t]);
    for (const id of [...tools,"create","save","export","help","lang","title","dirty","undo","redo","clear",
      "insert","copy","remove","left","right","prev","next","width","custom","onion","opacity","fps","hold","close","strip","draw"]) label(id,t[id]);
    $("lang").textContent=t===zh?"EN":"中文";
    $("description").textContent=t.canvas;
    $("modify").title=t.swatch;
    document.querySelector(".timeline").setAttribute("aria-label",t.timeline);
    document.querySelector(".tools").setAttribute("aria-label",t.tools);
    $("sizes").setAttribute("aria-label",t.width);
    cacheFrames=null;
    refresh();
  }
  function setRange(el) {
    el.style.setProperty("--pct",((el.value-el.min)/(el.max-el.min)*100)+"%");
  }
  function updateTool(){
    for(const id of tools)$(id).setAttribute("aria-pressed",String(id===tool));
    $("activeTool").textContent=t[tool];
    $("diameter").textContent=width()+" px";
    setRange($("width"));
    document.querySelectorAll("[data-size]").forEach(btn=>{
      btn.setAttribute("aria-pressed",String(Number(btn.dataset.size)===width()));
    });
    $("colorInfo").textContent=doc().palette[ink].toUpperCase();
    $("custom").value=doc().palette[ink];
    $("onion").setAttribute("aria-checked",String(onion));
    $("alpha").textContent=$("opacity").value+"%";
    setRange($("opacity"));
    $("before").setAttribute("aria-pressed",String(prior));
    $("after").setAttribute("aria-pressed",String(later));
    doc().palette.forEach((color,i)=>{
      const id="swatch"+i;
      $(id).style.backgroundColor=color;
      $(id).setAttribute("aria-pressed",String(ink===i));
      label(id,(i===0?t.paper:t.color+" "+i)+" · "+color.toUpperCase());
    });
    $("cursor").hidden=true;
  }
  function use(next){
    if(stroke||rendering)return;
    if(playing)stop();
    tool=next;updateTool();
  }
  function choose(index){
    if(stroke||rendering)return;
    ink=index;
    if(tool!=="fill")use("brush");
    updateTool();
  }
  function render(dest,d,frame,pixels=frame.pixels,ghost=false) {
    const colors=d.palette.map(I.rgb),out=image.data;
    const prev=ghost&&prior?d.frames[d.at-1]?.pixels:null;
    const next=ghost&&later?d.frames[d.at+1]?.pixels:null;
    const alpha=$("opacity").value/100;
    for(let i=0,j=0;i<I.SIZE;i++,j+=4){
      const color=colors[pixels[i]];
      out[j]=color[0];out[j+1]=color[1];out[j+2]=color[2];out[j+3]=255;
      if(prev && prev[i] && prev[i]!==pixels[i]){
        out[j]+=alpha*(240-out[j]);out[j+1]+=alpha*(72-out[j+1]);out[j+2]+=alpha*(44-out[j+2]);
      }
      if(next && next[i] && next[i]!==pixels[i]){
        out[j]+=alpha*(28-out[j]);out[j+1]+=alpha*(126-out[j+1]);out[j+2]+=alpha*(246-out[j+2]);
      }
    }
    dest.putImageData(image,0,0);
  }
  function paint(){
    render(ctx,doc(),current(),stroke?.pixels||current().pixels,!playing&&onion);
  }
  function thumbnail(f){
    let thumb=thumbCache.get(f);
    if(!thumb){
      render(tempCtx,doc(),f);
      thumb=document.createElement("canvas");thumb.width=192;thumb.height=120;
      const g=thumb.getContext("2d");
      g.imageSmoothingQuality="high";g.drawImage(temp,0,0,192,120);
      thumbCache.set(f,thumb);
    }
    const clone=document.createElement("canvas");clone.width=192;clone.height=120;
    clone.getContext("2d").drawImage(thumb,0,0);
    clone.setAttribute("aria-hidden","true");
    return clone;
  }
  function strip(){
    if(cachePalette!==doc().palette){cachePalette=doc().palette;thumbCache=new WeakMap();cacheFrames=null;}
    if(cacheFrames===doc().frames)return;
    const list=document.createDocumentFragment();
    doc().frames.forEach((f,i)=>{
      const button=document.createElement("button");
      button.className="tile";button.draggable=true;button.dataset.at=i;
      button.setAttribute("aria-label",t.frame+" "+(i+1)+" · "+f.hold+"×");
      button.append(thumbnail(f));
      const info=document.createElement("span");
      info.innerHTML=`<b>${pad(i+1)}</b><b>${f.hold>1?f.hold+"×":""}</b>`;
      button.append(info);
      button.onclick=()=>go(i);
      button.ondragstart=e=>{
        if(playing||stroke||rendering){e.preventDefault();return}
        drag=i;e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",String(i));
      };
      button.ondragover=e=>{
        if(drag===null)return;
        e.preventDefault();button.classList.add("drop");
      };
      button.ondragleave=()=>button.classList.remove("drop");
      button.ondragend=()=>{drag=null;document.querySelectorAll(".drop").forEach(el=>el.classList.remove("drop"))};
      button.ondrop=e=>{
        e.preventDefault();button.classList.remove("drop");
        if(drag===null)return;
        go(drag);drag=null;edit("move",i);
      };
      list.append(button);
    });
    $("strip").replaceChildren(list);cacheFrames=doc().frames;
  }
  function mark(){
    const d=doc(),panel=$("strip");
    panel.querySelector("[aria-current]")?.removeAttribute("aria-current");
    const tile=panel.children[d.at];
    tile.setAttribute("aria-current","true");
    const a=tile.getBoundingClientRect(),b=panel.getBoundingClientRect();
    if(a.right>b.right-4)panel.scrollLeft+=a.right-b.right+5;
    else if(a.left<b.left+4)panel.scrollLeft+=a.left-b.left-5;
    $("position").textContent=pad(d.at+1)+" / "+pad(d.frames.length);
    $("hold").value=current().hold;
    $("left").disabled=playing||d.at===0;
    $("right").disabled=playing||d.at===d.frames.length-1;
  }
  function refresh(){
    const d=doc();
    $("title").value=d.name;
    $("dirty").hidden=!history.dirty;
    $("undo").disabled=playing||!history.past.length;
    $("redo").disabled=playing||!history.future.length;
    $("copy").disabled=$("insert").disabled=playing||d.frames.length>=I.MAX;
    $("remove").disabled=playing||d.frames.length===1;
    $("clear").disabled=playing;
    $("hold").disabled=$("fps").disabled=playing;
    $("fps").value=d.fps;
    $("duration").textContent=(I.ticks(d)/d.fps).toFixed(2)+" "+t.seconds;
    $("play").innerHTML=icon(playing?"pause":"play");label("play",playing?t.pause:t.play);
    updateTool();strip();mark();paint();
  }
  function go(at){
    if(stroke||rendering)return;
    if(playing)stop();
    history.select((at+doc().frames.length)%doc().frames.length);mark();paint();
  }
  function edit(action,value){
    if(stroke||rendering)return;
    if(playing)stop();
    if(["copy","new"].includes(action)&&doc().frames.length>=I.MAX){toast(t.full);return}
    if(action==="remove"&&doc().frames.length===1){toast(t.one);return}
    if(action==="undo"||action==="redo")history[action]();
    else history.apply(action,value);
    refresh();
  }
  function stop(){
    cancelAnimationFrame(animation);playing=false;refresh();
  }
  function toggle(){
    if(stroke||rendering)return;
    if(playing){stop();return}
    playing=true;refresh();
    const initial=doc().frames.slice(0,doc().at).reduce((sum,f)=>sum+f.hold,0);
    const since=performance.now()-initial/doc().fps*1000;
    function loop(now){
      if(!playing)return;
      const at=I.locate(doc(),Math.max(0,now-since));
      if(at!==doc().at){history.select(at);mark();paint()}
      animation=requestAnimationFrame(loop);
    }
    animation=requestAnimationFrame(loop);
  }
  function showCursor(x,y){
    keyboardPoint=[x,y];
    $("readout").textContent=x+", "+y;
    const ring=$("cursor");
    if(tool!=="brush"&&tool!=="eraser") {ring.hidden=true;return}
    ring.style.left=(x+.5)*100/I.W+"%";ring.style.top=(y+.5)*100/I.H+"%";
    ring.style.width=ring.style.height=Math.max(3,width()*canvas.clientWidth/I.W)+"px";
    ring.hidden=false;
  }
  function point(e){
    const r=canvas.getBoundingClientRect();
    return [Math.floor((e.clientX-r.left)*I.W/r.width),Math.floor((e.clientY-r.top)*I.H/r.height)];
  }
  function inside([x,y]){return x>=0&&y>=0&&x<I.W&&y<I.H}
  function begin(x,y,id,mode,straight) {
    if(stroke||rendering)return;
    if(playing)stop();
    if(mode==="pick"){choose(current().pixels[y*I.W+x]);return}
    const pixels=current().pixels.slice();
    if(mode==="fill"){I.fill(pixels,x,y,ink);edit("pixels",pixels);return}
    stroke={pixels,last:[x,y],start:[x,y],index:mode==="eraser"?0:ink,id,straight,width:width()};
    extend(x,y);paint();
  }
  function extend(x,y) {
    if(stroke.straight){stroke.pixels.set(current().pixels);stroke.last=stroke.start}
    I.line(stroke.pixels,...stroke.last,x,y,stroke.width,stroke.index);
    stroke.last=[x,y];
  }
  function end(cancel=false){
    if(!stroke)return;
    const p=stroke.pixels;stroke=null;
    if(!cancel)edit("pixels",p);
    else refresh();
  }
  canvas.onpointerdown=e=>{
    if(stroke||rendering||e.button!==0||!e.isPrimary)return;
    const p=point(e);if(!inside(p))return;
    e.preventDefault();canvas.setPointerCapture(e.pointerId);
    canvas.focus({preventScroll:true});showCursor(...p);
    begin(...p,e.pointerId,e.altKey?"pick":tool,e.shiftKey);
  };
  canvas.onpointermove=e=>{
    if(!e.isPrimary)return;
    const p=point(e);
    if(inside(p))showCursor(...p);else $("cursor").hidden=true;
    if(stroke?.id!==e.pointerId)return;
    for(const event of e.getCoalescedEvents?.()||[])extend(...point(event));
    extend(...p);paint();
  };
  canvas.onpointerup=e=>{
    if(stroke?.id===e.pointerId){extend(...point(e));end()}
  };
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(stroke?.id===e.pointerId)end(true)};
  canvas.onpointerleave=canvas.onblur=()=>{$("cursor").hidden=true;$("readout").textContent=""};
  canvas.oncontextmenu=e=>e.preventDefault();
  function open(title,content){
    if(playing)stop();
    $("heading").textContent=title;
    $("body").innerHTML=content;
    $("dialog").showModal();
    $("dialog").scrollTop=0;
  }
  function choices(name,rows,note=""){
    if(stroke||rendering)return;
    const body=rows.map(([key,drawing,,extra])=>
      `<button class="choice" id="opt-${key}">${icon(drawing)}<span>${t[key]}<small>${t[key+"Tip"]} ${extra||""}</small></span></button>`
    ).join("");
    open(t[name],body+(note?"<p class='warning'>"+note+"</p>":""));
    rows.forEach(([key,,action])=>$("opt-"+key).onclick=()=>{
      $("dialog").close();
      action();
    });
  }
  function helper(){
    const pairs=[["B / E / F / I",t.tools],["← / →",t.times],["D / N",t.more],["Space",t.motion],
      ["O",t.onion],["Ctrl Z / ⇧ Z",t.action],["Ctrl S",t.saveKey]];
    open(t.help,`<p>${t.touch}</p><p>${t.swatch}</p><dl>${pairs.map(([k,v])=>"<dt>"+k+"</dt><dd>"+v+"</dd>").join("")}</dl><p class="warning">${t.local}</p>`);
  }
  function replace(make){
    if(history.dirty&&!confirm(t.confirm))return;
    const fresh=new I.History(make());
    history=fresh;
    $("toast").hidden=true;
    onion=false;ink=1;tool="brush";cacheFrames=null;
    refresh();
  }
  function projects(){
    choices("projects",[
      ["open","open",()=>$("picker").click()],
      ["import","gallery",()=>{
        if(doc().frames.length>=I.MAX)toast(t.full);
        else $("bitmap").click();
      }],
      ["blank","plus",()=>replace(()=>I.blank(t===zh?"未命名":"Untitled"))],
      ["koi","gallery",()=>replace(()=>Sample("koi"))],
      ["bounce","onion",()=>replace(()=>Sample("bounce"))]
    ],history.dirty?t.warn:"");
  }
  $("picker").onchange=async()=>{
    const file=$("picker").files[0];$("picker").value="";
    if(!file||rendering||stroke)return;
    if(playing)stop();
    try {
      rendering=true;
      if(file.size>I.LIMIT)throw new Error("Too large");
      const d=I.parse(await file.text());
      replace(()=>d);
    } catch {toast(t.error)}
    finally {rendering=false;refresh()}
  };
  $("bitmap").onchange=async()=>{
    const file=$("bitmap").files[0];$("bitmap").value="";
    if(!file||rendering||stroke)return;
    if(playing)stop();
    let bitmap;
    try{
      rendering=true;
      I.pngHeader(new Uint8Array(await file.slice(0,24).arrayBuffer()),file.size);
      bitmap=await createImageBitmap(file);
      const src=document.createElement("canvas");
      src.width=I.W;src.height=I.H;
      const g=src.getContext("2d",{willReadFrequently:true});
      const ratio=Math.min(I.W/bitmap.width,I.H/bitmap.height);
      const w=Math.max(1,Math.round(bitmap.width*ratio)),h=Math.max(1,Math.round(bitmap.height*ratio));
      g.imageSmoothingQuality="high";
      g.drawImage(bitmap,Math.floor((I.W-w)/2),Math.floor((I.H-h)/2),w,h);
      history.apply("image",I.indexImage(g.getImageData(0,0,I.W,I.H).data,doc().palette));
    }catch{toast(t.badImage)}
    finally{bitmap?.close();rendering=false;refresh()}
  };
  function png(canvas){
    return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("PNG unavailable")),"image/png"));
  }
  async function sheet(d) {
    const {width,height,cols}=I.sheet(d.frames.length);
    const output=document.createElement("canvas");
    output.width=width;output.height=height;
    const g=output.getContext("2d");
    if(!g)throw Error("Sheet too large");
    for(const [i,f] of d.frames.entries()){
      render(tempCtx,d,f);
      g.drawImage(temp,i%cols*I.W,Math.floor(i/cols)*I.H);
    }
    try {return await png(output)}finally{output.width=1;output.height=1}
  }
  async function download(kind){
    if(rendering||stroke)return;
    if(playing)stop();
    rendering=true;
    const d=doc(),base=d.name.replace(/[^a-zA-Z0-9\u3400-\u9fff_-]+/g,"-").slice(0,64);
    let blob,name="ink-"+(base||"flipbook");
    try{
      toast(t.busy);
      if(kind==="project"){
        name+=".inkmotion.json";blob=new Blob([I.stringify(d)],{type:"application/json"});
      }else if(kind==="png"){
        name+="-"+pad(d.at+1)+".png";render(tempCtx,d,current());blob=await png(temp);
      }else if(kind==="gif"){
        name+=".gif";blob=new Blob([I.gif(d)],{type:"image/gif"});
      }else{
        name+="-sheet.png";blob=await sheet(d);
      }
      const a=document.createElement("a"),url=URL.createObjectURL(blob);
      a.href=url;a.download=name;
      document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      if(kind==="project"){history.saved=d;$("dirty").hidden=true}
      toast(t.ready+name);
    }catch(err){
      console.error(err);toast(t.failed);
    }finally{rendering=false}
  }
  function downloads(){
    const size=I.sheet(doc().frames.length);
    choices("export",[
      ["gif","play",()=>download("gif"),(I.ticks(doc())/doc().fps).toFixed(2)+" "+t.seconds],
      ["png","gallery",()=>download("png"),"768 × 480"],
      ["sheet","grid",()=>download("sheet"),size.cols+" × "+size.rows+" · "+size.width+" × "+size.height+" px"],
      ["project","save",()=>download("project")]
    ]);
  }
  document.querySelectorAll("[data-i]").forEach(el=>el.insertAdjacentHTML("afterbegin",icon(el.dataset.i)));
  for(const id of tools)$(id).onclick=()=>use(id);
  for(let i=0;i<16;i++){
    const b=document.createElement("button");b.className="swatch";b.id="swatch"+i;
    b.onclick=()=>choose(i);$("palette").append(b);
  }
  document.querySelectorAll("[data-size]").forEach((btn,i)=>{
    btn.title=btn.dataset.size+" px";btn.setAttribute("aria-label",btn.title);
    btn.firstElementChild.style.width=[3,6,11,18,26][i]+"px";
    btn.onclick=()=>{$("width").value=btn.dataset.size;updateTool()};
  });
  $("strip").addEventListener("wheel",e=>{
    const panel=$("strip");
    if(e.deltaX || !e.deltaY || e.ctrlKey || e.shiftKey)return;
    const previous=panel.scrollLeft;
    panel.scrollLeft+=e.deltaY*(e.deltaMode===1?24:1);
    if(previous!==panel.scrollLeft)e.preventDefault();
  },{passive:false});
  $("title").onchange=()=>{
    try{edit("name",$("title").value.trim())}
    catch{$("title").value=doc().name;toast(t.badName)}
  };
  $("title").onkeydown=e=>{
    if(e.key==="Escape")$("title").value=doc().name;
    if(e.key==="Enter"||e.key==="Escape")$("title").blur();
  };
  $("title").onfocus=()=>{if(playing)stop()};
  $("width").oninput=updateTool;
  $("custom").onchange=()=>{
    const palette=doc().palette.slice();palette[ink]=$("custom").value;
    edit("palette",palette);toast(t.notice);
  };
  $("opacity").oninput=()=>{onion=true;updateTool();paint()};
  $("onion").onclick=()=>{onion=!onion;updateTool();paint()};
  $("before").onclick=()=>{prior=!prior;if(!prior)later=true;onion=true;updateTool();paint()};
  $("after").onclick=()=>{later=!later;if(!later)prior=true;onion=true;updateTool();paint()};
  for(let i=1;i<=24;i++)$("fps").add(new Option(i,i));
  for(let i=1;i<=12;i++)$("hold").add(new Option(i+"×",i));
  $("fps").onchange=()=>edit("fps",Number($("fps").value));
  $("hold").onchange=()=>edit("hold",Number($("hold").value));
  $("play").onclick=toggle;
  $("prev").onclick=()=>go(doc().at-1);
  $("next").onclick=()=>go(doc().at+1);
  $("insert").onclick=()=>edit("new");
  $("copy").onclick=()=>edit("copy");
  $("remove").onclick=()=>edit("remove");
  $("left").onclick=()=>edit("move",doc().at-1);
  $("right").onclick=()=>edit("move",doc().at+1);
  $("clear").onclick=()=>edit("pixels",I.frame().pixels);
  $("undo").onclick=()=>edit("undo");
  $("redo").onclick=()=>edit("redo");
  $("create").onclick=projects;
  $("export").onclick=downloads;
  $("save").onclick=()=>download("project");
  $("lang").onclick=()=>{if(stroke||rendering)return;t=t===zh?en:zh;localize()};
  $("help").onclick=()=>{if(!stroke&&!rendering)helper()};
  $("close").onclick=()=>$("dialog").close();
  $("dialog").onclick=e=>{
    if(e.target!==$("dialog"))return;
    const box=e.target.getBoundingClientRect();
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)e.target.close();
  };
  document.onkeydown=e=>{
    if($("dialog").open||rendering)return;
    if(stroke){if(e.key==="Escape")end(true);return}
    const mod=e.metaKey||e.ctrlKey;
    if(mod&&e.key.toLowerCase()==="s"){
      e.preventDefault();if(document.activeElement===$("title"))$("title").blur();
      download("project");return;
    }
    if(["INPUT","SELECT"].includes(e.target.tagName)||e.altKey)return;
    const k=e.key.toLowerCase();
    if(mod){
      if(k==="z"||k==="y"){e.preventDefault();edit(e.shiftKey||k==="y"?"redo":"undo")}
      return;
    }
    if(e.target===canvas){
      const [x,y]=keyboardPoint,step=e.shiftKey?10:1;
      const moves={arrowleft:[-step,0],arrowright:[step,0],arrowup:[0,-step],arrowdown:[0,step]};
      if(k in moves){
        e.preventDefault();
        const [dx,dy]=moves[k];
        showCursor(Math.max(0,Math.min(I.W-1,x+dx)),Math.max(0,Math.min(I.H-1,y+dy)));return;
      }
      if(k==="enter"){e.preventDefault();begin(x,y,-1,tool,false);end();return}
    }
    if(k===" "&&!e.repeat){
      if(e.target.tagName==="BUTTON"&&e.target.matches(":focus-visible"))return;
      e.preventDefault();toggle();
    }else if(k==="arrowleft"||k==="arrowright"){
      e.preventDefault();go(doc().at+(k==="arrowleft"?-1:1));
    }else if(k==="escape"&&playing)stop();
    else if(!e.repeat){
      const commands={b:"brush",e:"eraser",i:"pick",f:"fill",n:"insert",d:"copy",o:"onion","?":"help"};
      if(Object.hasOwn(commands,k))$(commands[k]).click();
    }
  };
  window.addEventListener("beforeunload",e=>{
    if(history.dirty||stroke){e.preventDefault();e.returnValue=true}
  });
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&playing)stop()});
  localize();
})();
