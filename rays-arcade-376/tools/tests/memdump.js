// memory-infra dump: totals of the allocators that hold image data, in MiB.
module.exports=async function dump(cdp){
  const chunks=[];const h=d=>chunks.push(...d.value);cdp.on('Tracing.dataCollected',h);
  await cdp.send('Tracing.start',{traceConfig:{includedCategories:['disabled-by-default-memory-infra'],memoryDumpConfig:{triggers:[]}},transferMode:'ReportEvents'});
  await cdp.send('Tracing.requestMemoryDump',{levelOfDetail:'detailed'});
  const done=new Promise(r=>cdp.once('Tracing.tracingComplete',r));await cdp.send('Tracing.end');await done;cdp.off('Tracing.dataCollected',h);
  const out={};
  for(const e of chunks){const ad=e.args?.dumps?.allocators;if(!ad)continue;
    for(const [name,v] of Object.entries(ad)){const sz=v.attrs?.size?.value;if(!sz)continue;
      const key=name.match(/^(web_cache\/Image_resources|discardable|cc\/image_memory|skia\/sk_resource_cache|gpu\/gl|malloc|partition_alloc\/partitions\/buffer|blink_gc)$/)?.[0];
      if(key) out[key]=(out[key]||0)+parseInt(sz,16)/1048576}}
  for(const k in out) out[k]=+out[k].toFixed(1);return out};
