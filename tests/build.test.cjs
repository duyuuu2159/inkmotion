"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const cp=require("node:child_process");
const fs=require("node:fs");
const os=require("node:os");
const path=require("node:path");

test("portable builder documents help, rejects extra paths, and keeps explicit outputs safe",()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"inkmotion-cli-"));
  const script=path.join(__dirname,"../tools/inline.cjs");
  const run=(...args)=>cp.spawnSync(process.execPath,[script,...args],{cwd:dir,encoding:"utf8"});
  try {
    const help=run("--help");
    assert.equal(help.status,0,help.stderr);
    assert.match(help.stdout,/用法：node tools\/inline\.cjs/);
    const extra=run("first.html","ignored.html");
    assert.equal(extra.status,2);
    assert.match(extra.stderr,/最多只能指定一个输出路径/);
    assert.doesNotMatch(extra.stderr,/\n\s+at /);
    assert.equal(fs.existsSync(path.join(dir,"first.html")),false);
    assert.equal(fs.existsSync(path.join(dir,"ignored.html")),false);
    const blank=run("");
    assert.equal(blank.status,2);
    assert.match(blank.stderr,/输出路径不能为空/);
    const built=run("inkmotion.html");
    assert.equal(built.status,0,built.stderr);
    const html=fs.readFileSync(path.join(dir,"inkmotion.html"),"utf8");
    assert.equal((html.match(/<script>/g)||[]).length,3);
    assert.doesNotMatch(html,/src="src\//);
    const again=run("inkmotion.html");
    assert.equal(again.status,2);
    assert.doesNotMatch(again.stderr,/\n\s+at /);
    assert.equal(fs.readFileSync(path.join(dir,"inkmotion.html"),"utf8"),html);
  } finally {
    fs.rmSync(dir,{recursive:true,force:true});
  }
});
