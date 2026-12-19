/* Indexed pixels, timeline operations, bounded undo, local documents and GIF89a. */
(function(root, make) {
  "use strict";
  const api = make();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Ink = api;
})(globalThis, function() {
  "use strict";
  const W = 768, H = 480, SIZE = W * H;
  const MAX = 72, UNDO = 48, LIMIT = 38 * 1024 * 1024;
  const PALETTE = Object.freeze([
    "#fff4d8","#182d40","#ee542e","#ff9850",
    "#ffc544","#0c6682","#27abb1","#a6dfcf",
    "#ffffff","#a44042","#783f69","#7856ad",
    "#3867be","#3d8966","#88b755","#4e6570"
  ]);
  const bounded = (n,a,b) => Number.isInteger(n) && n >= a && n <= b;
  function check(ok, why) { if (!ok) throw new RangeError(why); }
  function validatePalette(colors) {
    check(Array.isArray(colors) && colors.length === 16, "Expected 16 colors");
    for (const c of colors) check(typeof c === "string" && /^#[a-f0-9]{6}$/i.test(c), "Invalid color");
  }
  function metadata(doc) {
    check(doc && typeof doc === "object" && !Array.isArray(doc), "Not a project");
    check(typeof doc.name === "string" && doc.name.trim() && doc.name.length <= 64 &&
      !/[\x00-\x1f\x7f]/.test(doc.name), "Invalid title");
    check(bounded(doc.fps,1,24), "Invalid fps");
    validatePalette(doc.palette);
    check(Array.isArray(doc.frames) && bounded(doc.frames.length,1,MAX), "Invalid frame count");
    check(bounded(doc.at,0,doc.frames.length-1), "No such frame");
    for (const frame of doc.frames) {
      check(frame && bounded(frame.hold,1,12), "Invalid frame duration");
    }
  }
  function valid(doc) {
    metadata(doc);
    for (const {pixels} of doc.frames) {
      check(pixels instanceof Uint8Array && pixels.length === SIZE, "Invalid bitmap");
      for (let i = 0; i < SIZE; i++) check(pixels[i] < 16, "Invalid palette index");
    }
    return doc;
  }
  function frame() { return {hold:1, pixels:new Uint8Array(SIZE)}; }
  function blank(name = "Untitled") {
    return {name, fps:10, palette:PALETTE.slice(), frames:[frame()], at:0};
  }
  function select(doc, at) {
    check(bounded(at,0,doc.frames.length-1), "No such frame");
    return at === doc.at ? doc : {...doc,at};
  }
  // Arrays referenced by an existing document are read-only by convention.
  // A brush gesture copies its target bitmap once; snapshots share everything else.
  function revise(doc, action, value) {
    const at=doc.at, frames=doc.frames.slice(), current=frames[at];
    switch (action) {
      case "image":
      case "new":
      case "copy":
        check(frames.length < MAX,"Frame limit");
        if(action==="image"){
          check(value instanceof Uint8Array && value.length===SIZE,"Invalid bitmap");
          for(let i=0;i<SIZE;i++)check(value[i]<16,"Invalid palette index");
        }
        const add=action==="copy"?current:action==="image"?{hold:1,pixels:value}:frame();
        frames.splice(at+1,0,add);
        return {...doc,frames,at:at+1};
      case "remove":
        check(frames.length>1,"Keep at least one frame");
        frames.splice(at,1);
        return {...doc,frames,at:Math.min(at,frames.length-1)};
      case "move":
        check(bounded(value,0,frames.length-1),"No such frame");
        if (at===value) return doc;
        frames.splice(at,1);
        frames.splice(value,0,current);
        return {...doc,frames,at:value};
      case "pixels":
        check(value instanceof Uint8Array && value.length===SIZE,"Invalid bitmap");
        for (let i=0;i<SIZE;i++) check(value[i]<16,"Invalid palette index");
        if (value.every((x,i)=>x===current.pixels[i])) return doc;
        frames[at]={...current,pixels:value};
        return {...doc,frames};
      case "hold":
        check(bounded(value,1,12),"Invalid hold");
        if (current.hold===value) return doc;
        frames[at]={...current,hold:value};
        return {...doc,frames};
      case "palette":
        validatePalette(value);
        return value.every((c,i)=>doc.palette[i]===c) ? doc : {...doc,palette:value.slice()};
      case "fps":
      case "name": {
        if (doc[action]===value) return doc;
        const next={...doc,[action]:value};
        metadata(next);
        return next;
      }
      default: throw new TypeError("Unknown edit");
    }
  }
  class History {
    constructor(doc) {
      this.doc=valid(doc);
      this.past=[];
      this.future=[];
      this.saved=doc;
    }
    get dirty() {
      const a=this.doc,b=this.saved;
      return a.frames!==b.frames || a.palette!==b.palette || a.fps!==b.fps || a.name!==b.name;
    }
    select(at) { this.doc=select(this.doc,at); }
    apply(action, value) {
      const next=revise(this.doc,action,value);
      if (next===this.doc) return false;
      this.past.push(this.doc);
      if (this.past.length>UNDO) this.past.shift();
      this.future.length=0;
      this.doc=next;
      return true;
    }
    undo() {
      if (!this.past.length) return false;
      this.future.push(this.doc);
      this.doc=this.past.pop();
      return true;
    }
    redo() {
      if (!this.future.length) return false;
      this.past.push(this.doc);
      this.doc=this.future.pop();
      return true;
    }
  }
  // A filled capsule in clipped, pixel-center coordinates. No gaps between
  // pointer events, even for sparse pen input. Width one uses a one-pixel nib.
  function line(pixels, x0,y0,x1,y1,width,index) {
    check(bounded(index,0,15) && bounded(width,1,100),"Invalid brush");
    check([x0,y0,x1,y1].every(q=>Number.isFinite(q) && Math.abs(q)<1e7),"Invalid point");
    const r=Math.max(.71,width/2), dx=x1-x0, dy=y1-y0, m=dx*dx+dy*dy;
    const left=Math.max(0,Math.ceil(Math.min(x0,x1)-r));
    const right=Math.min(W-1,Math.floor(Math.max(x0,x1)+r));
    const top=Math.max(0,Math.ceil(Math.min(y0,y1)-r));
    const bottom=Math.min(H-1,Math.floor(Math.max(y0,y1)+r));
    for(let y=top;y<=bottom;y++) for(let x=left;x<=right;x++){
      const t=m ? Math.max(0,Math.min(1,((x-x0)*dx+(y-y0)*dy)/m)) : 0;
      if ((x-x0-t*dx)**2 + (y-y0-t*dy)**2 <= r*r) pixels[y*W+x]=index;
    }
  }
  function fill(pixels,x,y,index) {
    check(bounded(x,0,W-1) && bounded(y,0,H-1) && bounded(index,0,15),"Invalid fill");
    const start=y*W+x, old=pixels[start];
    if (old===index) return 0;
    const queue=new Uint32Array(SIZE);
    let next=0,count=0;
    function add(i){
      if (pixels[i]===old) {pixels[i]=index;queue[count++]=i;}
    }
    add(start);
    while(next<count){
      const i=queue[next++];
      if (i%W) add(i-1);
      if (i%W<W-1) add(i+1);
      if (i>=W) add(i-W);
      if (i<SIZE-W) add(i+W);
    }
    return count;
  }
  function rgb(hex) {
    const value=parseInt(hex.slice(1),16);
    return [value>>>16,(value>>>8)&255,value&255];
  }
  function pngHeader(header, size) {
    check(bounded(size,33,8*1024*1024),"PNG file too large or incomplete");
    const signature=[137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82];
    check(header instanceof Uint8Array && header.length>=24 &&
      signature.every((n,i)=>header[i]===n),"Expected PNG");
    const view=new DataView(header.buffer,header.byteOffset,header.byteLength);
    const width=view.getUint32(16),height=view.getUint32(20);
    check(bounded(width,1,4096) && bounded(height,1,4096) &&
      width*height<=8388608,"Unsupported image size");
    return {width,height};
  }
  function indexImage(rgba,palette) {
    validatePalette(palette);
    check((rgba instanceof Uint8ClampedArray||rgba instanceof Uint8Array) &&
      rgba.length===SIZE*4,"Invalid image");
    const colors=palette.map(rgb),pixels=new Uint8Array(SIZE),cache=new Map();
    for(let i=0,j=0;i<SIZE;i++,j+=4){
      const alpha=rgba[j+3]/255;
      const r=Math.round(rgba[j]*alpha+colors[0][0]*(1-alpha));
      const g=Math.round(rgba[j+1]*alpha+colors[0][1]*(1-alpha));
      const b=Math.round(rgba[j+2]*alpha+colors[0][2]*(1-alpha));
      const key=(r<<16)|(g<<8)|b;
      let best=cache.get(key);
      if(best===undefined){
        let min=Infinity;
        for(let k=0;k<colors.length;k++){
          const c=colors[k];
          const dist=(r-c[0])**2+1.6*(g-c[1])**2+(b-c[2])**2;
          if(dist<min){min=dist;best=k;}
        }
        if(cache.size<8192)cache.set(key,best);
      }
      pixels[i]=best;
    }
    return pixels;
  }
  function ticks(doc) { return doc.frames.reduce((sum,f)=>sum+f.hold,0); }
  function locate(doc,time) {
    check(Number.isFinite(time) && time>=0,"Invalid time");
    let tick=Math.floor(time*doc.fps/1000)%ticks(doc);
    for (let i=0;i<doc.frames.length;i++){
      if (tick<doc.frames[i].hold) return i;
      tick-=doc.frames[i].hold;
    }
    return 0;
  }
  function sheet(count) {
    check(bounded(count,1,MAX),"Invalid sheet size");
    const cols=Math.ceil(Math.sqrt(count*H/W)), rows=Math.ceil(count/cols);
    return {cols,rows,width:cols*W,height:rows*H};
  }
  function base64(bytes) {
    let text="";
    for(let i=0;i<bytes.length;i+=8192) text+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(text);
  }
  function pack(bytes){
    // Two pixels per byte is the worst case. Pairs of [count, color] win for long runs.
    const buf=new Uint8Array(SIZE/2);
    let end=0;
    for(let i=0;i<SIZE;){
      const start=i, color=bytes[i++];
      while(i<SIZE && bytes[i]===color && i-start<255)i++;
      if (end>=buf.length){
        for(let j=0;j<buf.length;j++) buf[j]=(bytes[j*2]<<4)|bytes[j*2+1];
        return "P"+base64(buf);
      }
      buf[end++]=i-start;buf[end++]=color;
    }
    return "R"+base64(buf.subarray(0,end));
  }
  function unpack(tagged) {
    check(typeof tagged==="string" && tagged.length>1 && tagged.length<=1+SIZE/2*4/3,"Invalid frame size");
    const raw=atob(tagged.slice(1));
    check(btoa(raw)===tagged.slice(1),"Noncanonical bitmap encoding");
    const pixels=new Uint8Array(SIZE);
    if (tagged[0]==="P"){
      check(raw.length===SIZE/2,"Packed bitmap size mismatch");
      for(let i=0;i<raw.length;i++){
        pixels[2*i]=raw.charCodeAt(i)>>>4;
        pixels[2*i+1]=raw.charCodeAt(i)&15;
      }
    } else {
      check(tagged[0]==="R" && raw.length%2===0,"Invalid run data");
      let p=0;
      for (let j=0;j<raw.length;j+=2){
        const count=raw.charCodeAt(j), color=raw.charCodeAt(j+1);
        check(count && color<16 && p+count<=SIZE,"Invalid run");
        pixels.fill(color,p,p+count);
        p+=count;
      }
      check(p===SIZE,"Incomplete bitmap");
    }
    return pixels;
  }
  function stringify(doc) {
    valid(doc);
    return JSON.stringify({type:"inkmotion/1",width:W,height:H,name:doc.name,
      palette:doc.palette,fps:doc.fps,at:doc.at,
      frames:doc.frames.map(f=>({hold:f.hold,data:pack(f.pixels)}))});
  }
  function parse(text) {
    check(typeof text==="string" && text.length<=LIMIT,"Project too large");
    const d=JSON.parse(text);
    check(d && d.type==="inkmotion/1" && d.width===W && d.height===H,"Unknown format");
    metadata(d);
    return {name:d.name, palette:d.palette, fps:d.fps, at:d.at,
      frames:d.frames.map(f=>({hold:f.hold,pixels:unpack(f.data)}))};
  }
  class Stream {
    constructor(){ this.buffer=new Uint8Array(65536);this.pos=0; }
    byte(n){
      if(this.pos===this.buffer.length){
        const next=new Uint8Array(this.pos*2);
        next.set(this.buffer);this.buffer=next;
      }
      this.buffer[this.pos++]=n;
    }
    word(n){ this.byte(n);this.byte(n>>>8); }
    ascii(text){ for(const c of text) this.byte(c.charCodeAt(0)); }
    bytes(...data){ for (const b of data) this.byte(b); }
    finish(){ return this.buffer.slice(0,this.pos); }
  }
  function writeImage(out,pixels) {
    // The encoder adds entries one emitted phrase ahead of the decoder.
    // Increase the width *after* writing the phrase that fills the decoder table.
    const table=new Map();
    let available=18, width=5, bits=0, pending=0, block=-1;
    function data(byte) {
      if (block<0 || out.pos-block===256) {block=out.pos;out.byte(0);}
      out.byte(byte);out.buffer[block]++;
    }
    function emit(code) {
      pending|=code<<bits;
      bits+=width;
      while(bits>=8){data(pending&255);pending>>>=8;bits-=8;}
      if (available===(1<<width) && width<12) width++;
    }
    out.byte(4);      // minimum code width of the 16-color alphabet
    emit(16);         // clear table
    let prefix=pixels[0];
    for(let i=1;i<pixels.length;i++){
      const k=(prefix<<4)|pixels[i],found=table.get(k);
      if (found!==undefined) {prefix=found;continue;}
      emit(prefix);
      if (available<4096) table.set(k,available++);
      else {
        emit(16);
        table.clear();available=18;width=5;
      }
      prefix=pixels[i];
    }
    emit(prefix);emit(17); // end of information
    if(bits)data(pending&255);
    out.byte(0);
  }
  function timing(doc) {
    let total=0,previous=0;
    return doc.frames.map(f=>{
      total+=f.hold;
      const now=Math.round(total*100/doc.fps), value=now-previous;
      previous=now;
      return value;
    });
  }
  function gif(doc) {
    valid(doc);
    const out=new Stream(), delays=timing(doc);
    out.ascii("GIF89a");out.word(W);out.word(H);
    out.bytes(0xf3,0,0);
    for (const color of doc.palette) out.bytes(...rgb(color));
    out.bytes(0x21,0xff,11);out.ascii("NETSCAPE2.0");out.bytes(3,1,0,0,0);
    doc.frames.forEach(({pixels},i)=>{
      out.bytes(0x21,0xf9,4,4);out.word(delays[i]);out.bytes(0,0);
      out.byte(0x2c);out.word(0);out.word(0);out.word(W);out.word(H);out.byte(0);
      writeImage(out,pixels);
    });
    out.byte(0x3b);
    return out.finish();
  }
  return Object.freeze({W,H,SIZE,MAX,UNDO,LIMIT,PALETTE,valid,frame,blank,select,
    revise,History,line,fill,rgb,pngHeader,indexImage,ticks,locate,sheet,stringify,parse,timing,gif});
});
