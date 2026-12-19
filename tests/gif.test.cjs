"use strict";
// Deliberately independent decoder. Also compare with Pillow in the optional browser check.
const {test}=require("node:test"),assert=require("node:assert/strict");
const I=require("../src/core.js");
function decompress(bytes,minWidth){
  const entries=Array.from({length:2**minWidth},(_,i)=>[i]);
  const stop=entries.length+1,clear=entries.length;
  const dict=entries.concat([[],[]]);
  const pixels=Buffer.alloc(I.SIZE);
  let bit=0,width=minWidth+1,old=null,clears=0,output=0,widest=0;
  function read(){
    let code=0;
    for(let i=0;i<width;i++,bit++){
      if(bit>=bytes.length*8)throw Error("Truncated bit stream");
      code|=((bytes[bit>>3]>>(bit%8))&1)<<i;
    }
    return code;
  }
  for(;;){
    const n=read();
    if(n===clear){dict.length=stop+1;width=minWidth+1;old=null;clears++;continue}
    if(n===stop)break;
    const word=dict[n]??(old&&n===dict.length?old.concat(old[0]):null);
    if(!word)throw Error("Bad GIF dictionary reference");
    pixels.set(word,output);output+=word.length;
    if(old&&dict.length<4096){
      dict.push(old.concat(word[0]));
      if(dict.length===2**width&&width<12)width++;
    }
    widest=Math.max(widest,width);
    old=word;
  }
  assert.equal(output,I.SIZE);
  return {pixels,clears,widest};
}
function decode(gif){
  const d=Buffer.from(gif);
  let k=0;
  const one=()=>d[k++],word=()=>one()+256*one();
  const take=count=>{const s=d.subarray(k,k+count);k+=count;return s};
  assert.equal(take(6).toString(),"GIF89a");
  assert.equal(word(),I.W);assert.equal(word(),I.H);
  assert.equal(one(),0xf3);assert.equal(word(),0);
  const colors=take(48);
  assert.equal(take(3).toString("hex"),"21ff0b");
  assert.equal(take(11).toString(),"NETSCAPE2.0");
  assert.equal(take(5).toString("hex"),"0301000000");
  const frames=[];
  while(d[k]===0x21){
    assert.equal(take(4).toString("hex"),"21f90404");
    const delay=word();assert.equal(word(),0);
    assert.equal(one(),0x2c);assert.equal(word(),0);assert.equal(word(),0);
    assert.equal(word(),I.W);assert.equal(word(),I.H);
    assert.equal(one(),0);
    const minWidth=one();assert.equal(minWidth,4);
    const blocks=[];
    for(let n=one();n;n=one())blocks.push(take(n));
    frames.push({delay,...decompress(Buffer.concat(blocks),minWidth)});
  }
  assert.equal(one(),0x3b);assert.equal(k,d.length);
  return {colors,frames};
}
test("constant-color GIF handles repeated self-references and a final partial byte",()=>{
  const d=I.blank();d.frames[0].pixels.fill(15);
  const gif=I.gif(d),{frames}=decode(gif);
  assert.equal(frames.length,1);assert.equal(frames[0].delay,10);
  assert.deepEqual(frames[0].pixels,Buffer.from(d.frames[0].pixels));
  assert.ok(gif.length<1200);
});
test("high-entropy GIF data reaches 12 bits, resets many times and preserves each index",()=>{
  const d=I.blank(),p=d.frames[0].pixels;
  let n=77;
  for(let i=0;i<p.length;i++){
    n=(Math.imul(1103515245,n)+12345)>>>0;
    p[i]=n>>>28;
  }
  const {frames}=decode(I.gif(d));
  assert.equal(frames[0].widest,12);assert.ok(frames[0].clears>20);
  assert.deepEqual(frames[0].pixels,Buffer.from(p));
});
test("each hold is converted once and duplicate drawings remain separately timed",()=>{
  const d=I.blank();
  d.palette[1]="#649ee1";d.fps=24;
  d.frames.push(I.frame(),I.frame(),I.frame());d.frames[1].hold=3;
  d.frames[2].pixels.fill(1);
  const {frames,colors}=decode(I.gif(d));
  assert.deepEqual(frames.map(f=>f.delay),[4,13,4,4]);
  assert.deepEqual(colors,Buffer.from(d.palette.flatMap(I.rgb)));
  for(let i=0;i<4;i++)assert.deepEqual(frames[i].pixels,Buffer.from(d.frames[i].pixels));
});
test("a nontrivial raster produces deterministic bytes without mutating the document",()=>{
  const d=I.blank();
  for(let n=0;n<50;n++)I.line(d.frames[0].pixels,n*13,0,0,n*9,12,n%16);
  const snapshot=I.stringify(d),a=I.gif(d),b=I.gif(d);
  assert.deepEqual(a,b);assert.equal(I.stringify(d),snapshot);
  assert.deepEqual(decode(a).frames[0].pixels,Buffer.from(d.frames[0].pixels));
});
