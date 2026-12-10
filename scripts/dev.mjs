import {watch} from "node:fs";
import path from "node:path";
import {build,root} from "./build.mjs";
import {serve} from "./serve.mjs";
await build();
await serve();
let timer,running=false,pending=false;
async function rebuild(){
  if(running){pending=true;return;}
  running=true;
  try{await build();}catch(error){console.error(error);}
  finally{running=false;if(pending){pending=false;rebuild();}}
}
for(const directory of ["src","content"]){
  watch(path.join(root,directory),{recursive:true},()=>{clearTimeout(timer);timer=setTimeout(rebuild,150);});
}
