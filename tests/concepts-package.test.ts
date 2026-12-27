import {execFileSync} from "node:child_process";
import {createRequire} from "node:module";
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,cpSync,copyFileSync,symlinkSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {expect,it} from "vitest";

it("qualifies candidate optional concepts with installed dual modules, strict types, browser and released core replay",()=>{
  const root=process.cwd(),temporary=mkdtempSync(join(tmpdir(),"concept-policy-candidate-")),require=createRequire(import.meta.url);
  const run=(cmd:string,args:string[],cwd:string)=>execFileSync(cmd,args,{cwd,encoding:"utf8",timeout:20000,env:{PATH:process.env.PATH,TMPDIR:process.env.TMPDIR??tmpdir(),LANG:"C"},stdio:["ignore","pipe","pipe"]});
  try{
    const stage=join(temporary,"stage");mkdirSync(stage);
    for(const file of ["package.json","tsconfig.json","tsconfig.build.json","tsup.config.ts"])copyFileSync(file,join(stage,file));
    const manifest=JSON.parse(readFileSync("package.json","utf8"));
    for(const file of manifest.files.filter((p:string)=>!["dist","docs","legal"].includes(p)))copyFileSync(file,join(stage,file));
    for(const directory of ["docs","legal"])cpSync(directory,join(stage,directory),{recursive:true});
    cpSync("src",join(stage,"src"),{recursive:true});symlinkSync(resolve("node_modules"),join(stage,"node_modules"),"dir");
    run(process.execPath,[require.resolve("tsup/dist/cli-default.js")],stage);
    const packed=JSON.parse(run("npm",["pack","--ignore-scripts","--json","--pack-destination",temporary],stage));
    const consumer=join(temporary,"consumer");mkdirSync(consumer);writeFileSync(join(consumer,"package.json"),JSON.stringify({private:true,type:"module"}));
    run("npm",["install","--ignore-scripts","--no-audit","--no-fund","--no-package-lock",join(temporary,packed[0].filename),"@plasius/game-runtime@0.4.0"],consumer);
    copyFileSync(join(root,"tests/fixtures/concepts-consumer.mjs"),join(consumer,"consumer.mjs"));
    for(const format of ["esm","cjs"]){const result=JSON.parse(run(process.execPath,["consumer.mjs",format],consumer));expect(result.masteryUnchanged).toBe(true);expect(result.nativeMccAuthorityQualified).toBe(false);expect(result.modelCalls).toBe(0);}
    const types="import {createTrainingConceptStudyPolicy,type TrainingConceptStudyAssessment,type TrainingConceptPolicy} from '@plasius/training/concepts';import {createTrainingTrackSelection} from '@plasius/training';const p:TrainingConceptPolicy|undefined=undefined;const a:TrainingConceptStudyAssessment|undefined=undefined;void p;void a;void createTrainingTrackSelection;const factory=()=>createTrainingConceptStudyPolicy('{}');void factory;\n// @ts-expect-error No world effect or mastery writer exists.\ncreateTrainingConceptStudyPolicy('{}').commit;\n";
    for(const extension of ["mts","cts"])writeFileSync(join(consumer,"types."+extension),types);
    writeFileSync(join(consumer,"tsconfig.json"),JSON.stringify({compilerOptions:{strict:true,noEmit:true,module:"NodeNext",moduleResolution:"NodeNext",target:"ES2022",lib:["ES2022","DOM"],types:[],skipLibCheck:false},files:["types.mts","types.cts"]}));
    run(process.execPath,[require.resolve("typescript/lib/tsc.js"),"--project","tsconfig.json"],consumer);
    const {buildSync}=require("esbuild"),bundle=buildSync({stdin:{contents:"export * from '@plasius/training/concepts';",resolveDir:consumer},bundle:true,platform:"browser",format:"esm",write:false});
    expect(bundle.outputFiles[0].text).not.toMatch(/node:|@azure|OPENAI_API_KEY|api\.openai\.com/);
  }finally{rmSync(temporary,{recursive:true,force:true});}
},60000);
