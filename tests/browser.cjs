/* Optional end-to-end checks. Requires playwright-core and a local Chromium build.
   Run from the checkout with BROWSER_EXE and QA_OUT set. */
"use strict";
const {chromium}=require("playwright-core"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),{pathToFileURL}=require("node:url");
const I=require("../src/core.js");
const root=path.resolve(__dirname,"..");
const input=pathToFileURL(path.resolve(process.env.STUDIO_PATH||path.join(root,"index.html"))).href;
const out=path.resolve(process.env.QA_OUT||path.join(root,"dist","qa"));
fs.mkdirSync(out,{recursive:true});
const file=name=>path.join(out,name);
const errors=[],network=[];
const viewports=[[1440,900],[1920,1080],[1366,768],[1280,720],[1080,800],[1024,768],[901,810],
  [900,900],[768,1024],[701,811],[660,840],[430,932],[393,830],[390,844],[375,750],[360,780],[320,660]];
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.BROWSER_EXE});
  try{
    const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true,reducedMotion:"reduce",locale:"zh-CN"});
    await context.route(/^https?:/,route=>{network.push(route.request().url());return route.abort()});
    await context.addInitScript(()=>{
      Object.defineProperty(window,"localStorage",{get(){throw Error("Storage unavailable")}});
      Object.defineProperty(window,"sessionStorage",{get(){throw Error("Storage unavailable")}});
    });
    const p=await context.newPage();
    p.setDefaultTimeout(5000);
    p.on("pageerror",e=>errors.push(e.stack));
    p.on("dialog",d=>d.accept());
    await p.goto(input);
    const click=id=>p.locator("#"+id).click();
    const read=id=>p.locator("#"+id).textContent();
    const pixel=(x,y)=>p.evaluate(([x,y])=>Array.from(document.querySelector("#draw").getContext("2d").getImageData(x,y,1,1).data).slice(0,3),[x,y]);
    const sample=()=>p.evaluate(()=>document.querySelector("#draw").toDataURL());
    const screenshot=name=>p.screenshot({path:file(name+".png"),fullPage:true});
    const frameCount=()=>p.locator(".tile").count();
    async function save(kind,name){
      const pending=p.waitForEvent("download");
      if(kind==="save")await click("save");
      else{await click("export");await click("opt-"+kind)}
      const d=await pending;
      await d.saveAs(file(name));
      assert.equal(await d.failure(),null);
      return fs.readFileSync(file(name));
    }
    async function openFile(id,name){
      const event=p.waitForEvent("filechooser");
      await click("create");
      await click("opt-"+id);
      const picker=await event;
      await picker.setFiles(file(name));
    }
    async function drag(x1,y1,x2,y2,shift=false){
      const box=await p.locator("#draw").boundingBox();
      function move(x,y,steps){return p.mouse.move(box.x+x*box.width/I.W,box.y+y*box.height/I.H,{steps});}
      if(shift)await p.keyboard.down("Shift");
      await move(x1,y1,1);await p.mouse.down();await move(x2,y2,6);await p.mouse.up();
      if(shift)await p.keyboard.up("Shift");
    }
    assert.deepEqual(errors,[]);assert.equal(await frameCount(),12);
    for(const locale of ["zh-CN","en"]){
      if(locale==="en")await click("lang");
      assert.equal(await p.locator("html").getAttribute("lang"),locale);
      for(const [width,height] of viewports){
        await p.setViewportSize({width,height});
        const metrics=await p.evaluate(()=>{
          const side=document.querySelector("aside"),canvas=document.querySelector("#draw");
          const nested=[...document.querySelectorAll(".tools button,.nav button,.transport button,#palette button")];
          return [document.documentElement.scrollWidth-innerWidth,side.scrollHeight-side.clientHeight,
            canvas.clientWidth,canvas.clientHeight,nested.filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>e.id)];
        });
        assert.equal(metrics[0],0,[locale,width,metrics].join(" "));
        if(width>900)assert.ok(metrics[1]<=2,[locale,width,metrics].join(" "));
        assert.ok(metrics[2]>285&&Math.abs(metrics[2]/metrics[3]-1.6)<.02);
        assert.deepEqual(metrics[4],[]);
        if(width===1440)await screenshot(locale==="en"?"studio-en":"studio-zh");
        if(width===390&&locale==="zh-CN")await screenshot("phone");
      }
      await click("onion");
      assert.ok(await p.locator("#opacity").isVisible());
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
      await click("onion");
    }
    await p.setViewportSize({width:1400,height:900});
    await click("help");await p.keyboard.press("Escape");
    const bare=await sample();
    await click("onion");assert.notEqual(await sample(),bare);
    await click("after");assert.equal(await sample(),bare);
    await click("after");assert.notEqual(await sample(),bare);
    await p.locator("#opacity").fill("60");
    await screenshot("ghost");
    const saved=await save("save","rising-tide.inkmotion.json");
    const parsed=I.parse(saved.toString());
    assert.equal(parsed.frames.length,12);
    const gif=await save("gif","rising-tide.gif");
    assert.deepEqual(gif,Buffer.from(I.gif(parsed)));
    await save("png","rising-tide.png");
    await save("sheet","rising-tide-sheet.png");
    await click("onion");assert.equal(await sample(),bare);
    await click("play");
    await p.waitForFunction(()=>document.querySelector("#position").textContent!=="01 / 12");
    assert.ok(await p.locator("#fps").isDisabled());
    await click("play");
    await p.locator(".tile").first().click();
    await click("copy");assert.equal(await frameCount(),13);
    await click("clear");assert.notEqual(await sample(),bare);
    await click("undo");assert.equal(await sample(),bare);
    await click("redo");assert.notEqual(await sample(),bare);
    await click("remove");assert.equal(await frameCount(),12);
    await click("prev");assert.equal(await sample(),bare);
    await p.locator("#hold").selectOption("4");await p.locator("#fps").selectOption("12");
    assert.equal(await read("duration"),"1.25 s");
    await click("right");assert.equal(await read("position"),"02 / 12");
    assert.equal(await sample(),bare);
    await click("left");assert.equal(await read("position"),"01 / 12");
    await p.locator(".tile").nth(0).dragTo(p.locator(".tile").nth(2));
    assert.equal(await read("position"),"03 / 12");
    assert.equal(await sample(),bare);
    await p.keyboard.press("Control+z");assert.equal(await read("position"),"01 / 12");
    await p.keyboard.press("Control+Shift+z");assert.equal(await read("position"),"03 / 12");
    await openFile("import","rising-tide.png");
    await p.waitForFunction(()=>document.querySelectorAll(".tile").length===13);
    assert.equal(await sample(),bare);
    await click("undo");assert.equal(await frameCount(),12);
    await click("create");await click("opt-blank");
    assert.equal(await frameCount(),1);assert.ok(await p.locator("#remove").isDisabled());
    await click("swatch2");
    await drag(120,90,660,390,true);
    assert.deepEqual(await pixel(390,240),I.rgb(I.PALETTE[2]));
    await click("eraser");await drag(390,200,390,280);
    assert.deepEqual(await pixel(390,240),I.rgb(I.PALETTE[0]));
    await click("undo");await click("pick");await drag(390,240,390,240);
    assert.equal(await read("colorInfo"),I.PALETTE[2].toUpperCase());
    await click("swatch6");await click("fill");await drag(20,20,20,20);
    assert.deepEqual(await pixel(20,20),I.rgb(I.PALETTE[6]));
    assert.deepEqual(await pixel(390,240),I.rgb(I.PALETTE[2]));
    await p.locator("#custom").evaluate(el=>{el.value="#112233";el.dispatchEvent(new Event("change"))});
    assert.deepEqual(await pixel(20,20),[17,34,51]);
    await click("brush");await click("swatch3");
    await p.locator("#draw").focus();
    await p.keyboard.press("Shift+ArrowRight");await p.keyboard.press("Enter");
    assert.deepEqual(await pixel(30,20),I.rgb(I.PALETTE[3]));
    await click("insert");await drag(12,40,700,300);
    await p.locator("#hold").selectOption("3");
    await p.locator("#fps").selectOption("17");
    await p.locator("#title").fill("<b>水墨</b>");
    await p.keyboard.press("Enter");assert.equal(await p.locator("#title").inputValue(),"<b>水墨</b>");
    const edited=await save("save","edited.inkmotion.json");
    assert.equal(I.parse(edited.toString()).frames[1].hold,3);
    await save("gif","edited.gif");
    await save("sheet","edited-sheet.png");
    await save("png","edited.png");
    await click("create");await click("opt-bounce");
    assert.equal(await frameCount(),18);await screenshot("bounce");
    await openFile("open","edited.inkmotion.json");
    await p.waitForFunction(()=>document.querySelectorAll(".tile").length===2);
    assert.deepEqual(await save("save","reopened.json"),edited);
    const beforeBad=await sample();
    fs.writeFileSync(file("broken.json"),'{"type":"inkmotion/1","frames":[]}');
    fs.writeFileSync(file("broken.png"),"not an image");
    await openFile("open","broken.json");
    await p.waitForFunction(()=>document.querySelector("#toast").textContent.includes("Invalid project"));
    assert.equal(await sample(),beforeBad);
    await openFile("import","broken.png");
    await p.waitForFunction(()=>document.querySelector("#toast").textContent.includes("Invalid PNG"));
    assert.equal(await sample(),beforeBad);
    const touch=await context.newPage();
    touch.on("pageerror",e=>errors.push(e.stack));
    await touch.setViewportSize({width:390,height:844});
    await touch.goto(input);
    await touch.locator("#create").click();await touch.locator("#opt-blank").click();
    const box=await touch.locator("#draw").boundingBox();
    const session=await context.newCDPSession(touch);
    await session.send("Emulation.setTouchEmulationEnabled",{enabled:true});
    const x=box.x+box.width/2,y=box.y+box.height/2;
    await session.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:x-30,y}]});
    await session.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x+30,y}]});
    await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    assert.deepEqual(await touch.evaluate(()=>Array.from(document.querySelector("#draw").getContext("2d").getImageData(384,240,1,1).data).slice(0,3)),I.rgb(I.PALETTE[1]));
    assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
    console.log("PASS: 17 viewports × 2 languages, no storage or HTTP; mouse, pen tools, touch emulation, undo/redo, playback, reordering, PNG insert, onion skins, invalid inputs and project round-trip.");
    console.log("Verified real browser downloads: GIF, single PNG, PNG sheet and JSON for a 12-frame sample and an edited 2-frame document.");
  }finally{await browser.close()}
})().catch(e=>{console.error(e,errors,network);process.exitCode=1});
