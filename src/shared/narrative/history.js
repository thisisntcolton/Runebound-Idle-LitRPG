// Index a bounded snapshot of the host's confirmed chronological records.
export function createNarrativeHistory(records=[],limit=128) {
  if(!Number.isInteger(limit)||limit<0||limit>10000) throw Error('Invalid history window');
  const recent=limit?structuredClone(records.slice(-limit)).reverse():[];
  const byType=new Map();
  const bySubject=new Map();
  for(const record of recent){
    if(typeof record?.type!=='string'||!record.type||typeof record.id!=='string'||!record.id) throw Error('Invalid confirmed history record');
    if(record.subjects!==undefined&&(!Array.isArray(record.subjects)||record.subjects.some(id=>typeof id!=='string'&&!Number.isFinite(id)))) {
      throw Error('Invalid confirmed history subjects');
    }
    if(!byType.has(record.type)) byType.set(record.type,[]);
    byType.get(record.type).push(record);
    for(const subject of new Set(record.subjects||[])){
      if(!bySubject.has(subject)) bySubject.set(subject,[]);
      bySubject.get(subject).push(record);
    }
  }
  return {
    query({type,subject,limit:count=10}={}){
      if(!Number.isInteger(count)||count<0||count>10000) throw Error('Invalid history query limit');
      const candidates=type!==undefined?byType.get(type)||[]:subject!==undefined?bySubject.get(subject)||[]:recent;
      return structuredClone((subject!==undefined&&type!==undefined?candidates.filter(record=>record.subjects?.includes(subject)):candidates).slice(0,count));
    },
  };
}
