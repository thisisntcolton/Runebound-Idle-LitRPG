// Bounded, presentation-only sampling. No timer, saves, or rules-side randomness.
export function createNarrationBatches({windowMs=15000,maxKeys=32}={}) {
  const windows=new Map();
  return function collect(key,amount,now=Date.now()) {
    if(!windows.has(key) && windows.size>=maxKeys) windows.delete(windows.keys().next().value);
    const previous=windows.get(key);
    if(!previous || now-previous.at>=windowMs) {
      windows.set(key,{at:now,count:0,total:0});
      return {count:(previous?.count||0)+1,total:(previous?.total||0)+amount};
    }
    previous.count++;
    previous.total+=amount;
    return null;
  };
}
