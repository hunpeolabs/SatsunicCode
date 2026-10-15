/** Deadline for read-only dependencies only. A timeout does not authorize
 * retries or assume cancellation of an already transmitted request. */
export async function boundedDsaRuntimeRead<T>(read:()=>Promise<T>,timeoutMs:number){
  if(!Number.isFinite(timeoutMs)||timeoutMs<=0||timeoutMs>10000)throw Error("DSA_CONFIGURATION_UNAVAILABLE");
  let timer:ReturnType<typeof setTimeout>|undefined;
  try{return await Promise.race([read(),new Promise<never>((_resolve,reject)=>{
    timer=setTimeout(()=>reject(Error("DSA_CONFIGURATION_UNAVAILABLE")),timeoutMs);
  })]);}finally{if(timer)clearTimeout(timer);}
}
