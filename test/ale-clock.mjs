/**
 * Page script that runs the unchanged game faster: every real frame delivers several ordinary 60 Hz frames.
 * The game still receives normal frame times, so its own limits and rules apply exactly as in real play.
 */
export const fastClock = speed => `(()=>{
  const nativeFrame=window.requestAnimationFrame.bind(window),step=1000/60;
  let now=performance.now(),id=0,queue=new Map();
  performance.now=()=>now;
  const start=Date.now();Date.now=()=>start+Math.round(now);
  window.requestAnimationFrame=callback=>{queue.set(++id,callback);return id};
  window.cancelAnimationFrame=key=>{queue.delete(key)};
  const run=()=>{for(let i=0;i<${speed};i++){now+=step;const due=queue;queue=new Map();for(const callback of due.values())callback(now)}nativeFrame(run)};
  nativeFrame(run);
})()`;
