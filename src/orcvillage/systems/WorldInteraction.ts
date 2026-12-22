/** A scheduled visual impact may settle once while its original target is still valid. */
export function worldImpact(impact:()=>void){
 let pending=true;
 return {
  cancel(){pending=false;},
  resolve(valid:boolean){
   if(!pending)return false;
   pending=false;
   if(!valid)return false;
   impact();
   return true;
  },
 };
}

export function gatherFeedback(amount:number,resource:string,xp:number,skill:string){
 const collected=`+${amount} ${resource}`;
 return xp>0?`${collected}\n+${xp} ${skill} XP`:collected;
}
