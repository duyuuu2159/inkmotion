#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=name=>fs.readFileSync(path.join(root,name),"utf8").replace(/\r\n/g,"\n");
const inline=[];
const html=read("index.html")
  .replace(/<script defer src="(src\/\w+\.js)"><\/script>/g,(_,file)=>{
    inline.push("<script>\n"+read(file).replace(/<\/script/gi,"<\\/script")+"\n</script>");
    return "";
  })
  .replace('<link rel="stylesheet" href="src/style.css">',()=>"<style>\n"+read("src/style.css")+"\n</style>")
  .replace("</body>",()=>inline.join("\n")+"\n<!--\n"+read("LICENSE")+"\n-->\n</body>");
if(inline.length!==3 || html.includes('="src/'))throw Error("Unexpected resources in template");
const given=process.argv[2];
const out=given||path.join(root,"dist","inkmotion.html");
if(!given)fs.mkdirSync(path.dirname(out),{recursive:true});
if(path.extname(out).toLowerCase()!==".html")throw Error("Expected an .html file");
fs.writeFileSync(out,html,{flag:given?"wx":"w"});
console.log("Inkmotion portable:",Buffer.byteLength(html),"bytes");
