#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=name=>fs.readFileSync(path.join(root,name),"utf8").replace(/\r\n/g,"\n");
const usage="用法：node tools/inline.cjs [--help | new-output.html]（默认输出：dist/inkmotion.html）";
function main(args) {
  if(args.length===1&&["-h","--help"].includes(args[0])) {
    console.log(usage);
    return 0;
  }
  if(args.length>1)throw Error("最多只能指定一个输出路径。");
  const given=args.length?args[0]:null;
  if(given!==null&&!given)throw Error("输出路径不能为空。");
  const out=given===null?path.join(root,"dist","inkmotion.html"):given;
  if(path.extname(out).toLowerCase()!==".html")throw Error("输出文件扩展名必须为 .html");
  const inline=[];
  const html=read("index.html")
    .replace(/<script defer src="(src\/\w+\.js)"><\/script>/g,(_,file)=>{
      inline.push("<script>\n"+read(file).replace(/<\/script/gi,"<\\/script")+"\n</script>");
      return "";
    })
    .replace('<link rel="stylesheet" href="src/style.css">',()=>"<style>\n"+read("src/style.css")+"\n</style>")
    .replace("</body>",()=>inline.join("\n")+"\n<!--\n"+read("LICENSE")+"\n-->\n</body>");
  if(inline.length!==3 || html.includes('="src/'))throw Error("模板中存在未内联的资源引用。");
  if(!given)fs.mkdirSync(path.dirname(out),{recursive:true});
  fs.writeFileSync(out,html,{flag:given===null?"w":"wx"});
  console.log("Inkmotion 便携版："+Buffer.byteLength(html)+" 字节");
  return 0;
}
try {
  process.exitCode=main(process.argv.slice(2));
} catch(error) {
  console.error("inkmotion："+error.message);
  console.error(usage);
  process.exitCode=2;
}
