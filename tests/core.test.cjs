"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const I=require("../src/core.js");
function fixture(){
  const d=I.blank("夜间试映");
  d.fps=12;d.frames.push(I.frame(),I.frame());d.at=1;
  d.frames[0].hold=3;d.frames[2].hold=2;
  d.frames.forEach((f,k)=>f.pixels[0]=k+1);
  return d;
}
function noise(pixels){
  let s=22;
  for(let i=0;i<pixels.length;i++){
    s=(Math.imul(s,1664525)+1013904223)>>>0;
    pixels[i]=s>>>28;
  }
}
test("blank frames have isolated, paper-colored bitmaps",()=>{
  const a=I.blank(),b=I.blank();
  a.frames[0].pixels[0]=4;a.palette[0]="#000000";
  assert.equal(b.frames[0].pixels.length,768*480);
  assert.equal(b.frames[0].pixels[0],0);
  assert.equal(b.palette[0],I.PALETTE[0]);
  assert.equal(I.valid(b),b);
});
test("selection changes do not dirty a document or enter undo history",()=>{
  const h=new I.History(fixture());
  h.select(2);
  assert.equal(h.dirty,false);assert.equal(h.undo(),false);
  assert.throws(()=>h.select(-1));assert.throws(()=>h.select(3));
});
test("duplication copies holds; editing the copy leaves its source untouched",()=>{
  const h=new I.History(fixture());h.select(0);h.apply("copy");
  assert.equal(h.doc.frames[1].hold,3);
  const pixels=h.doc.frames[1].pixels.slice();pixels[0]=9;
  h.apply("pixels",pixels);
  assert.equal(h.doc.frames[0].pixels[0],1);
  assert.equal(h.doc.frames[1].pixels[0],9);
  h.undo();h.undo();assert.equal(h.doc.at,0);assert.equal(h.dirty,false);
});
test("new blank frame inserted after the playhead",()=>{
  const next=I.revise(fixture(),"new");
  assert.deepEqual(next.frames.map(f=>f.pixels[0]),[1,2,0,3]);
  assert.equal(next.at,2);
});
test("imported image inserted and validated without replacing existing frames",()=>{
  const d=fixture(),p=new Uint8Array(I.SIZE).fill(9),next=I.revise(d,"image",p);
  assert.deepEqual(next.frames.map(f=>f.pixels[0]),[1,2,9,3]);
  assert.equal(d.frames.length,3);
  assert.throws(()=>I.revise(d,"image",new Uint8Array(10)));
  p[3]=16;assert.throws(()=>I.revise(d,"image",p));
});
test("dragging forward accounts for removal; moving back restores order",()=>{
  const d=fixture(),next=I.revise(d,"move",2);
  assert.deepEqual(next.frames.map(f=>f.pixels[0]),[1,3,2]);
  assert.deepEqual(I.revise(next,"move",1),d);
  assert.throws(()=>I.revise(d,"move",3));
});
test("removing the last slot selects its predecessor, never an empty timeline",()=>{
  const h=new I.History(fixture());
  h.select(2);h.apply("remove");
  assert.equal(h.doc.at,1);
  h.apply("remove");assert.equal(h.doc.at,0);
  assert.throws(()=>h.apply("remove"));
  h.undo();assert.equal(h.doc.frames.length,2);
});
test("the frame cap applies to blank, image and duplicated frames",()=>{
  const h=new I.History(I.blank());
  for(let i=1;i<I.MAX;i++)h.apply("copy");
  for(const op of ["new","image","copy"])assert.throws(()=>h.apply(op,I.frame().pixels));
  assert.equal(h.doc.frames.length,I.MAX);
});
test("history is bounded, and new edits after undo invalidate redo",()=>{
  const h=new I.History(I.blank());
  for(let n=0;n<100;n++)h.apply("name","sheet "+n);
  assert.equal(h.past.length,I.UNDO);
  h.undo();assert.equal(h.doc.name,"sheet 98");
  h.redo();assert.equal(h.doc.name,"sheet 99");
  h.undo();h.apply("fps",4);assert.equal(h.redo(),false);
  while(h.undo()) {}
  assert.equal(h.doc.name,"sheet 51");
});
test("unchanged settings and untouched pixels do not consume undo slots",()=>{
  const h=new I.History(fixture()),d=h.doc;
  for(const [key,value] of [["pixels",d.frames[1].pixels.slice()],["fps",12],["move",1],["hold",1],["palette",d.palette]]){
    assert.equal(h.apply(key,value),false);
  }
  assert.equal(h.past.length,0);
});
test("malformed edits fail before they change history",()=>{
  const h=new I.History(I.blank());
  for(const [key,value] of [["fps",0],["fps",25],["fps","1"],["hold",13],["hold",-1],["hold",1.5],
    ["name","  "],["name","x\n"],["name","a".repeat(65)],["palette",["#ff0000"]],["oops",0]]){
    assert.throws(()=>h.apply(key,value));
  }
  assert.equal(h.dirty,false);assert.equal(h.past.length,0);
});
test("palette changes are global, not baked into individual bitmaps",()=>{
  const h=new I.History(fixture()),prev=h.doc;
  const colors=prev.palette.slice();colors[3]="#990000";
  h.apply("palette",colors);colors[3]="#FFFFFF";
  assert.equal(h.doc.palette[3],"#990000");assert.equal(h.doc.frames,prev.frames);
  h.undo();assert.equal(h.doc,prev);
});
test("freehand lines remain connected across long pointer jumps",()=>{
  const p=I.frame().pixels;
  I.line(p,-100,40,1400,40,1,4);
  assert.ok(p.subarray(40*I.W,41*I.W).every(x=>x===4));
  assert.equal(p[40*I.W-1],0);assert.equal(p[41*I.W],0);
});
test("one-pixel diagonal is connected and symmetric",()=>{
  const a=I.frame().pixels,b=I.frame().pixels;
  I.line(a,0,0,400,400,1,2);I.line(b,400,400,0,0,1,2);
  assert.deepEqual(a,b);
  for(let i=0;i<=400;i++)assert.equal(a[i*I.W+i],2);
});
test("single dab and eraser use the same clipped footprint",()=>{
  const p=I.frame().pixels;
  I.line(p,0,0,0,0,6,11);assert.equal(p[0],11);assert.equal(p[3],11);
  assert.equal(p[I.W-1],0);
  I.line(p,0,0,0,0,6,0);assert.ok(p.every(x=>x===0));
});
test("off-canvas strokes are clipped, invalid coordinates rejected",()=>{
  const p=I.frame().pixels;
  I.line(p,-3,-3,-200,10,2,11);assert.ok(p.every(x=>x===0));
  for(const value of [NaN,Infinity,1e10])assert.throws(()=>I.line(p,2,3,value,4,2,4));
  assert.throws(()=>I.line(p,1,1,1,1,4,16));
});
test("bucket fills a whole empty canvas iteratively",()=>{
  const p=I.frame().pixels;
  assert.equal(I.fill(p,3,2,15),I.SIZE);assert.equal(I.fill(p,4,2,15),0);
  assert.ok(p.every(x=>x===15));
});
test("bucket cannot wrap across a row seam or cross a diagonal",()=>{
  const p=I.frame().pixels.fill(3);
  p[I.W]=p[I.W-1]=p[1]=0;
  assert.equal(I.fill(p,0,1,1),1);
  assert.equal(p[I.W-1],0);assert.equal(p[1],0);
});
test("a closed contour confines a four-connected fill",()=>{
  const p=I.frame().pixels;
  for(const args of [[1,1,8,1],[8,1,8,8],[8,8,1,8],[1,8,1,1]])I.line(p,...args,1,8);
  assert.equal(I.fill(p,3,4,9),36);
  assert.throws(()=>I.fill(p,I.W,0,4));assert.throws(()=>I.fill(p,0,0,-1));
});
test("sheet dimensions fit all supported frame counts without overlap",()=>{
  for(let n=1;n<=I.MAX;n++){
    const {cols,rows,width,height}=I.sheet(n);
    assert.ok(cols*rows>=n&&cols*(rows-1)<n);
    assert.equal(width,cols*I.W);assert.equal(height,rows*I.H);
    assert.ok(width<=8192&&height<=8192);
  }
  assert.throws(()=>I.sheet(0));
});
test("frame holds and wrap are measured from elapsed time, not animation callbacks",()=>{
  const d=fixture();assert.equal(I.ticks(d),6);
  assert.deepEqual([0,249,250,333,334,499,500,750].map(t=>I.locate(d,t)),[0,0,1,1,2,2,0,1]);
  assert.throws(()=>I.locate(d,-1));
});
test("GIF centisecond rounding never accumulates drift",()=>{
  const d=fixture();
  for(let i=1;i<=24;i++){
    d.fps=i;
    for(let n=3;n<72;n++)d.frames[n]={hold:n%12+1,pixels:d.frames[0].pixels};
    const delays=I.timing(d);
    assert.ok(delays.every(x=>x>=4));
    assert.equal(delays.reduce((a,b)=>a+b),Math.round(I.ticks(d)*100/i));
  }
});
test("PNG reader checks magic bytes, length, dimensions and pixel budget",()=>{
  const bytes=Uint8Array.of(137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,3,0,0,0,1,224);
  assert.deepEqual(I.pngHeader(bytes,133),{width:768,height:480});
  for(const size of [32,1e8])assert.throws(()=>I.pngHeader(bytes,size));
  for(const index of [0,9,13,16,20]){const p=bytes.slice();p[index]++;assert.throws(()=>I.pngHeader(p,200));}
  bytes[18]=16;bytes[22]=12;assert.throws(()=>I.pngHeader(bytes,200));
});
test("PNG indexing preserves every palette color, handles transparency and stable ties",()=>{
  const rgba=new Uint8ClampedArray(I.SIZE*4);
  I.PALETTE.forEach((c,i)=>rgba.set([...I.rgb(c),255],i*4));
  rgba.set([255,0,0,0],64);
  const p=I.indexImage(rgba,I.PALETTE);
  assert.deepEqual([...p.slice(0,16)],Array.from({length:16},(_,i)=>i));
  assert.equal(p[16],0);
  const dup=I.PALETTE.slice();dup[1]=dup[0];
  assert.equal(I.indexImage(rgba,dup)[0],0);
  assert.throws(()=>I.indexImage(rgba.slice(1),dup));
});
test("run-code and packed-nibble frames round-trip losslessly in the same file",()=>{
  const d=fixture();noise(d.frames[1].pixels);
  const text=I.stringify(d),raw=JSON.parse(text);
  assert.equal(raw.frames[0].data[0],"R");assert.equal(raw.frames[1].data[0],"P");
  const restored=I.parse(text);
  assert.deepEqual(restored,d);assert.equal(I.stringify(restored),text);
});
test("long runs include the final pixel and do not wrap at byte boundaries",()=>{
  const d=I.blank(),p=d.frames[0].pixels;p.fill(11);p[I.SIZE-1]=2;
  const text=I.stringify(d);
  assert.ok(text.length<5000);assert.deepEqual(I.parse(text),d);
});
test("project schema rejects invalid dimensions, timing, palette and frame counts",()=>{
  const raw=JSON.parse(I.stringify(I.blank()));
  for(const [key,value] of [["width",900],["height",1],["type","inkmotion/0"],["at",1],["name",""],
    ["fps",0],["palette",Array(16).fill("#f")],["frames",[]],["frames",Array(73).fill(raw.frames[0])]]){
    assert.throws(()=>I.parse(JSON.stringify({...raw,[key]:value})));
  }
  assert.throws(()=>I.parse("null"));assert.throws(()=>I.parse("[]"));assert.throws(()=>I.parse("{"));
});
test("truncated runs, zero counts, invalid colors and over-expansion fail closed",()=>{
  const raw=JSON.parse(I.stringify(I.blank()));
  for (const data of ["Xasdf","PAA==","R","R?","R"+btoa("\0\0"),"R"+btoa("\x01\x10"),"R"+btoa("\x01"),
    "R"+btoa("\x04\x01"),"R"+btoa("\xff\x02".repeat(1500)),raw.frames[0].data+" "]){
    raw.frames[0].data=data;
    assert.throws(()=>I.parse(JSON.stringify(raw)));
  }
});
test("invalid raw pixels never reach a document or GIF",()=>{
  const d=fixture();d.frames[2].pixels[1]=99;
  assert.throws(()=>I.stringify(d));assert.throws(()=>I.gif(d));
});
test("round-trip with Unicode and markup is data, not a rendering instruction",()=>{
  const d=I.blank("<b>雨</b> & 火 🔥");
  assert.equal(I.parse(I.stringify(d)).name,d.name);
});
test("arbitrary unknown properties are not reflected into exported documents",()=>{
  const raw=JSON.parse(I.stringify(I.blank()));raw.untrusted="other";
  assert.equal("untrusted" in I.parse(JSON.stringify(raw)),false);
});
