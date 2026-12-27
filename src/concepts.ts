/** Stored rollout is evaluated by the host; this pure helper owns no control plane. */
export const TRAINING_CONCEPT_KNOWLEDGE_FEATURE_FLAG_ID="harmony.actor.knowledge.enabled";
export type TrainingConceptFacet="witnessing"|"experiencing"|"learning";
export interface TrainingConceptDefinition {
  readonly conceptId:string;readonly revision:string;readonly observable:boolean;
  readonly complexity:number;readonly fundamentality:number;
  readonly prerequisites:{readonly conceptIds:readonly string[];readonly numerator:number;readonly denominator:number};
}
/** Explicit integer gains per verified evidence unit; these are not world defaults. */
export interface TrainingConceptRate {
  readonly complexity:number;readonly fundamentality:number;
  readonly witnessing:number;readonly experiencing:number;readonly learning:number;
}
export interface TrainingConceptPolicy {
  readonly type:"trainingConceptPolicy";readonly version:"1.0.0";
  readonly revision:string;readonly worldId:string;readonly understandingCap:number;
  readonly limits:{readonly concepts:number;readonly prerequisites:number;readonly rates:number;readonly requestBytes:number};
  readonly concepts:readonly TrainingConceptDefinition[];readonly rates:readonly TrainingConceptRate[];
}
/** A complete policy-scoped view from the exact committed actor knowledge root.
 * Shape/revision equality is not authentication; the host supplies actual sources.
 */
export interface TrainingConceptStudyRequest {
  readonly type:"trainingConceptStudy";readonly version:"1.0.0";
  readonly requestId:string;readonly actorId:string;readonly worldId:string;
  readonly policyRevision:string;readonly conceptId:string;readonly method:"study"|"experience";
  readonly facets:readonly TrainingConceptFacet[];readonly units:number;
  readonly snapshot:{
    readonly actorId:string;readonly worldId:string;readonly reference:string;readonly revision:number;
    readonly complete:boolean;readonly understandingCap:number;
    readonly concepts:readonly {readonly conceptId:string;readonly understanding:number}[];
  };
}
type Reason="disabled"|"invalid-request"|"incomplete-snapshot"|"stale-policy"|"wrong-world"|"unknown-concept"|"prerequisites"|"not-observable";
/** A host-private proposed arithmetic outcome, not a receipt, mastery or permission. */
export type TrainingConceptStudyAssessment={
  readonly status:"assessed";readonly requestId:string;readonly actorId:string;readonly worldId:string;
  readonly policyRevision:string;readonly conceptId:string;readonly definitionRevision:string;
  readonly snapshotRef:string;readonly snapshotRevision:number;
  readonly previousUnderstanding:number;readonly understanding:number;readonly gain:number;
}|{readonly status:"unavailable";readonly reason:Reason};

const own=(v:unknown):v is Record<string,unknown>=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const exact=(v:unknown,keys:readonly string[]):v is Record<string,unknown>=>own(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const id=(v:unknown):v is string=>typeof v==="string"&&v.length<=64&&/^[a-zA-Z0-9][a-zA-Z0-9._:-]*$/.test(v);
const count=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
const positive=(v:unknown):v is number=>count(v)&&v>0;
const facets:readonly TrainingConceptFacet[]=["witnessing","experiencing","learning"];
const rateKey=(r:Pick<TrainingConceptRate,"complexity"|"fundamentality">)=>r.complexity+":"+r.fundamentality;
function wire(raw:unknown,maxBytes:number):unknown {
  if(typeof raw!=="string"||raw.length>maxBytes||new TextEncoder().encode(raw).byteLength>maxBytes)throw new TypeError();
  return JSON.parse(raw);
}
function policy(raw:unknown):TrainingConceptPolicy {
  try{
    const p=wire(raw,8388608);
    if(!exact(p,["type","version","revision","worldId","understandingCap","limits","concepts","rates"])
      ||p.type!=="trainingConceptPolicy"||p.version!=="1.0.0"||!id(p.revision)||!id(p.worldId)||!positive(p.understandingCap)
      ||!exact(p.limits,["concepts","prerequisites","rates","requestBytes"]))throw new TypeError();
    const l=p.limits,cap=p.understandingCap;
    if(!positive(l.concepts)||l.concepts>4096||!positive(l.prerequisites)||l.prerequisites>4096
      ||!positive(l.rates)||l.rates>256||!positive(l.requestBytes)||l.requestBytes>1048576
      ||!Array.isArray(p.rates)||p.rates.length>l.rates||!Array.isArray(p.concepts)||p.concepts.length>l.concepts)throw new TypeError();
    const rows=new Map<string,TrainingConceptRate>();
    for(const r of p.rates){
      if(!exact(r,["complexity","fundamentality",...facets])||!positive(r.complexity)||!positive(r.fundamentality)
        ||!facets.every(f=>positive(r[f])&&(r[f] as number)<=cap))throw new TypeError();
      const row=r as unknown as TrainingConceptRate;
      if(row.witnessing>=row.experiencing||row.experiencing>=row.learning||rows.has(rateKey(row)))throw new TypeError();
      rows.set(rateKey(row),row);
    }
    for(const a of rows.values())for(const b of rows.values()){
      if(a.complexity<=b.complexity&&a.fundamentality<=b.fundamentality&&facets.some(f=>a[f]<b[f]))throw new TypeError();
    }
    const definitions=new Map<string,TrainingConceptDefinition>();
    for(const c of p.concepts){
      if(!exact(c,["conceptId","revision","observable","complexity","fundamentality","prerequisites"])
        ||!id(c.conceptId)||!id(c.revision)||typeof c.observable!=="boolean"||!positive(c.complexity)||!positive(c.fundamentality)
        ||!exact(c.prerequisites,["conceptIds","numerator","denominator"]))throw new TypeError();
      const q=c.prerequisites;
      if(!Array.isArray(q.conceptIds)||q.conceptIds.length>l.prerequisites||!q.conceptIds.every(id)||new Set(q.conceptIds).size!==q.conceptIds.length
        ||!count(q.numerator)||!positive(q.denominator)||q.numerator>q.denominator
        ||q.conceptIds.length===0&&(q.numerator!==0||q.denominator!==1))throw new TypeError();
      const d=c as unknown as TrainingConceptDefinition;
      if(definitions.has(d.conceptId)||!rows.has(rateKey(d)))throw new TypeError();
      definitions.set(d.conceptId,d);
    }
    for(const c of definitions.values())for(const name of c.prerequisites.conceptIds){
      if(name===c.conceptId||definitions.get(name)?.observable!==true)throw new TypeError();
    }
    return p as unknown as TrainingConceptPolicy;
  }catch{throw new TypeError("invalid-training-concept-policy");}
}
function request(raw:unknown,p:TrainingConceptPolicy):TrainingConceptStudyRequest {
  const r=wire(raw,p.limits.requestBytes);
  if(!exact(r,["type","version","requestId","actorId","worldId","policyRevision","conceptId","method","facets","units","snapshot"])
    ||r.type!=="trainingConceptStudy"||r.version!=="1.0.0"||![r.requestId,r.actorId,r.worldId,r.policyRevision,r.conceptId].every(id)
    ||(r.method!=="study"&&r.method!=="experience")||!positive(r.units)||!Array.isArray(r.facets)||r.facets.length===0
    ||r.facets.length>3||new Set(r.facets).size!==r.facets.length||!r.facets.every(f=>facets.includes(f))
    ||(r.method==="study"?!r.facets.includes("learning"):r.facets.includes("learning"))
    ||!exact(r.snapshot,["actorId","worldId","reference","revision","complete","understandingCap","concepts"]))throw new TypeError();
  const s=r.snapshot;
  if(s.actorId!==r.actorId||s.worldId!==r.worldId||!id(s.reference)||!count(s.revision)||typeof s.complete!=="boolean"
    ||s.understandingCap!==p.understandingCap||!Array.isArray(s.concepts)||s.concepts.length>p.limits.concepts)throw new TypeError();
  const known=new Set(p.concepts.map(c=>c.conceptId)),seen=new Set<string>();
  for(const c of s.concepts){
    if(!exact(c,["conceptId","understanding"])||!id(c.conceptId)||!known.has(c.conceptId)||seen.has(c.conceptId)
      ||!count(c.understanding)||c.understanding>p.understandingCap)throw new TypeError();
    seen.add(c.conceptId);
  }
  return r as unknown as TrainingConceptStudyRequest;
}
/**
 * Compile immutable configured study arithmetic. Authenticate actual sources,
 * preserve idempotency and atomically publish accepted outcomes at the host.
 * This function performs no inference, I/O, world effects or mastery updates.
 */
export function createTrainingConceptStudyPolicy(rawPolicy:unknown) {
  const p=policy(rawPolicy),definitions=new Map(p.concepts.map(c=>[c.conceptId,c])),rates=new Map(p.rates.map(r=>[rateKey(r),r]));
  return Object.freeze({
    /** Missing rollout is disabled. Returned metadata cannot authenticate an award. */
    assess(raw:unknown,enabled=false):TrainingConceptStudyAssessment {
      const unavailable=(reason:Reason):TrainingConceptStudyAssessment=>Object.freeze({status:"unavailable",reason});
      if(enabled!==true)return unavailable("disabled");
      let r:TrainingConceptStudyRequest;try{r=request(raw,p);}catch{return unavailable("invalid-request");}
      if(r.worldId!==p.worldId)return unavailable("wrong-world");
      if(r.policyRevision!==p.revision)return unavailable("stale-policy");
      if(!r.snapshot.complete)return unavailable("incomplete-snapshot");
      const d=definitions.get(r.conceptId);if(!d)return unavailable("unknown-concept");
      const values=new Map(r.snapshot.concepts.map(c=>[c.conceptId,c.understanding]));
      if(r.method==="study"){
        const q=d.prerequisites,fullyUnderstood=q.conceptIds.filter(name=>values.get(name)===p.understandingCap).length;
        if(BigInt(fullyUnderstood)*BigInt(q.denominator)<BigInt(q.conceptIds.length)*BigInt(q.numerator))return unavailable("prerequisites");
      }else if(!d.observable)return unavailable("not-observable");
      const row=rates.get(rateKey(d))!,previous=values.get(d.conceptId)??0;
      const earned=r.facets.reduce((sum,f)=>sum+BigInt(row[f]),0n)*BigInt(r.units),proposed=BigInt(previous)+earned;
      const understanding=Number(proposed>BigInt(p.understandingCap)?BigInt(p.understandingCap):proposed);
      return Object.freeze({status:"assessed",requestId:r.requestId,actorId:r.actorId,worldId:r.worldId,policyRevision:p.revision,
        conceptId:d.conceptId,definitionRevision:d.revision,snapshotRef:r.snapshot.reference,snapshotRevision:r.snapshot.revision,
        previousUnderstanding:previous,understanding,gain:understanding-previous});
    },
  });
}
