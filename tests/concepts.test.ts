import {describe,expect,it,vi} from "vitest";
import {createTrainingConceptStudyPolicy} from "../src/concepts.js";

const rates=[{complexity:1,fundamentality:1,witnessing:2,experiencing:4,learning:8},{complexity:2,fundamentality:2,witnessing:1,experiencing:2,learning:4}];
const definition=(conceptId:string)=>({conceptId,revision:"1",observable:true,complexity:1,fundamentality:1,prerequisites:{conceptIds:[] as string[],numerator:0,denominator:1}});
function policy(){return {type:"trainingConceptPolicy",version:"1.0.0",revision:"policy1",worldId:"world",understandingCap:100,limits:{concepts:32,prerequisites:16,rates:8,requestBytes:32768},rates:structuredClone(rates),concepts:[...['a','b','c','d'].map(definition),{...definition("foundation"),observable:false,complexity:2,fundamentality:2,prerequisites:{conceptIds:['a','b','c','d'],numerator:3,denominator:4}}]};}
function request(){return {type:"trainingConceptStudy",version:"1.0.0",requestId:"study1",actorId:"character",worldId:"world",policyRevision:"policy1",conceptId:"foundation",method:"study",facets:["learning"],units:1,snapshot:{actorId:"character",worldId:"world",reference:"committed-root",revision:1,complete:true,understandingCap:100,concepts:[{conceptId:"a",understanding:100},{conceptId:"b",understanding:100},{conceptId:"c",understanding:99},{conceptId:"d",understanding:1}]}};}
const compile=(p=policy())=>createTrainingConceptStudyPolicy(JSON.stringify(p));
const assess=(r=request(),p=policy())=>compile(p).assess(JSON.stringify(r),true);

describe("configured concept study assessment",()=>{
  it("counts fully understood observable concepts rather than averages or observation-only credit",()=>{
    const r=request();expect(assess(r)).toEqual({status:"unavailable",reason:"prerequisites"});
    r.snapshot.concepts[2]!.understanding=100;
    expect(assess(r)).toMatchObject({status:"assessed",previousUnderstanding:0,understanding:4,gain:4});
    r.snapshot.concepts[0]!.understanding=99;expect(assess(r)).toEqual({status:"unavailable",reason:"prerequisites"});
  });
  it("uses exact rational thresholds at integer extremes",()=>{
    const p=policy(),r=request(),gate=p.concepts[4]!.prerequisites;
    gate.numerator=Number.MAX_SAFE_INTEGER-1;gate.denominator=Number.MAX_SAFE_INTEGER;
    r.snapshot.concepts.forEach(c=>c.understanding=100);expect(assess(r,p).status).toBe("assessed");
    r.snapshot.concepts[3]!.understanding=99;expect(assess(r,p)).toEqual({status:"unavailable",reason:"prerequisites"});
    gate.numerator=0;expect(assess(r,p).status).toBe("assessed");
  });
  it("rejects unknown, hidden, repeated and self prerequisites and implicit empty gates",()=>{
    for(const ids of [['missing'],['foundation'],['a','a']]){const p=policy();p.concepts[4]!.prerequisites.conceptIds=ids;expect(()=>compile(p)).toThrow("invalid-training-concept-policy");}
    const p=policy();p.concepts.push({...definition('hidden'),observable:false});p.concepts[4]!.prerequisites.conceptIds=['hidden'];expect(()=>compile(p)).toThrow();
    for(const [numerator,denominator]of [[1,1],[0,2],[1,0],[2,1]]){const p=policy();p.concepts[0]!.prerequisites={conceptIds:[],numerator:numerator!,denominator:denominator!};expect(()=>compile(p)).toThrow();}
  });
  it("uses configured strict facet weights and monotone complexity/fundamentality rates",()=>{
    const r=request();r.conceptId='a';r.snapshot.concepts[0]!.understanding=0;
    r.method='experience';r.facets=['witnessing'];expect(assess(r)).toMatchObject({gain:2});r.facets=['experiencing'];expect(assess(r)).toMatchObject({gain:4});
    r.method='study';r.facets=['learning'];expect(assess(r)).toMatchObject({gain:8});r.facets=['witnessing','experiencing','learning'];expect(assess(r)).toMatchObject({gain:14});
    const p=policy();p.concepts[0]!.complexity=2;p.concepts[0]!.fundamentality=2;expect(assess(r,p)).toMatchObject({gain:7});
    for(const patch of [{witnessing:0},{experiencing:2},{learning:4},{learning:101},{learning:1.1}]){const p=policy();Object.assign(p.rates[0]!,patch);expect(()=>compile(p)).toThrow();}
    const faster=policy();Object.assign(faster.rates[1]!,{witnessing:3,experiencing:5,learning:9});expect(()=>compile(faster)).toThrow();
  });
  it("does not bypass foundation study by changing method, facets or claiming personality",()=>{
    const r=request();r.method='experience';r.facets=['experiencing'];expect(assess(r)).toEqual({status:"unavailable",reason:"not-observable"});
    r.conceptId='a';r.facets=['learning'];expect(assess(r)).toEqual({status:"unavailable",reason:"invalid-request"});
    r.method='study';r.facets=['experiencing'];expect(assess(r)).toEqual({status:"unavailable",reason:"invalid-request"});
    r.facets=['learning'];expect(compile().assess(JSON.stringify({...r,personality:'power-hungry'}),true)).toEqual({status:"unavailable",reason:"invalid-request"});
  });
  it("varies each difficulty axis independently under the declared rate table",()=>{
    const p=policy(),r=request();r.conceptId='a';r.snapshot.concepts[0]!.understanding=0;
    p.rates.push({complexity:2,fundamentality:1,witnessing:1,experiencing:3,learning:6},{complexity:1,fundamentality:2,witnessing:1,experiencing:2,learning:5});
    expect(assess(r,p)).toMatchObject({gain:8});p.concepts[0]!.complexity=2;expect(assess(r,p)).toMatchObject({gain:6});
    p.concepts[0]!.complexity=1;p.concepts[0]!.fundamentality=2;expect(assess(r,p)).toMatchObject({gain:5});
    p.concepts[0]!.complexity=2;expect(assess(r,p)).toMatchObject({gain:4});
    p.limits.prerequisites=3;expect(()=>compile(p)).toThrow('invalid-training-concept-policy');
  });
  it("allows repeated suitable study to reach full understanding without changing mastery or abilities",()=>{
    const r=request();r.snapshot.concepts[2]!.understanding=100;
    const existing={personality:'power-hungry',mastery:['delicate-magic'],inventory:['fine-focus']},before=structuredClone(existing);
    let last=0;
    for(let i=0;i<25;i++){
      const result=assess(r);if(result.status!=='assessed')throw Error('study unavailable');last=result.understanding;
      const previous=r.snapshot.concepts.find(c=>c.conceptId==='foundation');if(previous)previous.understanding=last;else r.snapshot.concepts.push({conceptId:'foundation',understanding:last});
      r.requestId='study'+(i+2);r.snapshot.revision++;
    }
    expect(last).toBe(100);expect(assess(r)).toMatchObject({gain:0,understanding:100});expect(existing).toEqual(before);expect(assess(r)).not.toHaveProperty('mastery');
  });
  it("requires complete matching actor/world/policy/scale snapshots",()=>{
    for(const patch of [{actorId:'other'},{worldId:'other'},{reference:''},{revision:-1},{revision:Number.MAX_SAFE_INTEGER+1},{understandingCap:99}]){const r=request();Object.assign(r.snapshot,patch);expect(assess(r).status).toBe('unavailable');}
    const r=request();r.snapshot.complete=false;expect(assess(r)).toEqual({status:'unavailable',reason:'incomplete-snapshot'});
    r.snapshot.complete=true;r.policyRevision='policy0';expect(assess(r)).toEqual({status:'unavailable',reason:'stale-policy'});
    r.policyRevision='policy1';r.worldId='other';r.snapshot.worldId='other';expect(assess(r)).toEqual({status:'unavailable',reason:'wrong-world'});
    r.worldId='world';r.snapshot.worldId='world';r.conceptId='undiscovered';expect(assess(r)).toEqual({status:'unavailable',reason:'unknown-concept'});
  });
  it("denies incomplete/foreign/duplicate knowledge and duplicate facets without losing source inputs",()=>{
    const mutations=[(r:ReturnType<typeof request>)=>r.snapshot.concepts.push({conceptId:'a',understanding:100}),(r:ReturnType<typeof request>)=>r.snapshot.concepts.push({conceptId:'foreign',understanding:100}),(r:ReturnType<typeof request>)=>r.facets.push('learning'),(r:ReturnType<typeof request>)=>r.facets=[],(r:ReturnType<typeof request>)=>r.facets=['invented'],(r:ReturnType<typeof request>)=>r.snapshot.concepts[0]!.understanding=101,(r:ReturnType<typeof request>)=>r.units=0,(r:ReturnType<typeof request>)=>r.units=0.5];
    for(const mutate of mutations){const r=request();mutate(r);const before=JSON.stringify(r);expect(assess(r)).toEqual({status:'unavailable',reason:'invalid-request'});expect(JSON.stringify(r)).toBe(before);}
  });
  it("caps exact gains before conversion even when intermediate sums/products exceed safe integers",()=>{
    const p=policy(),r=request();p.understandingCap=Number.MAX_SAFE_INTEGER;r.snapshot.understandingCap=p.understandingCap;
    p.rates=[{complexity:1,fundamentality:1,witnessing:p.understandingCap-2,experiencing:p.understandingCap-1,learning:p.understandingCap}];p.concepts=p.concepts.slice(0,4);r.conceptId='a';r.facets=['witnessing','experiencing','learning'];r.units=Number.MAX_SAFE_INTEGER;
    r.snapshot.concepts[0]!.understanding=p.understandingCap-1;expect(assess(r,p)).toMatchObject({understanding:Number.MAX_SAFE_INTEGER,gain:1});
  });
  it("is disabled by default and requires a literal enabled decision",()=>{
    const engine=compile();for(const enabled of [undefined,false,1,'true',null])expect(engine.assess(JSON.stringify(request()),enabled as never)).toEqual({status:'unavailable',reason:'disabled'});
  });
  it("uses bounded wire parsing and never executes serialization hooks or reveals private prerequisites",()=>{
    const engine=compile(),hook=vi.fn();
    for(const raw of [null,{toJSON:hook},'null','[]','{',' '.repeat(32769),'é'.repeat(20000),JSON.stringify({...request(),extra:'private-note'})])expect(engine.assess(raw,true)).toEqual({status:'unavailable',reason:'invalid-request'});
    expect(()=>createTrainingConceptStudyPolicy({toJSON:hook} as never)).toThrow();expect(hook).not.toHaveBeenCalled();
    expect(JSON.stringify(assess())).not.toMatch(/foundation|character|committed-root|conceptIds|numerator/);
    const r=request();r.snapshot.concepts[2]!.understanding=100;const before=JSON.stringify(r),out=assess(r);expect(Object.isFrozen(out)).toBe(true);expect(JSON.stringify(r)).toBe(before);expect(Object.isFrozen(engine)).toBe(true);
  });
  it("rejects malformed policies, limits, versions and unknown rate pairs",()=>{
    for(const patch of [{version:'2.0.0'},{type:'other'},{revision:''},{understandingCap:0},{understandingCap:NaN},{extra:true}])expect(()=>createTrainingConceptStudyPolicy(JSON.stringify({...policy(),...patch}))).toThrow();
    for(const raw of ['[]','null','{',' '.repeat(8388609)])expect(()=>createTrainingConceptStudyPolicy(raw)).toThrow();
    const missing=policy();missing.rates.pop();expect(()=>compile(missing)).toThrow();
    const duplicate=policy();duplicate.rates.push({...duplicate.rates[0]!});expect(()=>compile(duplicate)).toThrow();
    const concepts=policy();concepts.concepts.push({...concepts.concepts[0]!});expect(()=>compile(concepts)).toThrow();
    for(const patch of [{concepts:0},{prerequisites:0},{rates:0},{requestBytes:0},{concepts:4097},{rates:257},{requestBytes:1048577},{extra:1}]){const p=policy();Object.assign(p.limits,patch);expect(()=>compile(p)).toThrow();}
    const few=policy();few.limits.concepts=1;expect(()=>compile(few)).toThrow();few.limits.concepts=32;few.limits.rates=1;expect(()=>compile(few)).toThrow();
  });
});
