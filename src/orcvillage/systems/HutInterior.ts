/** The interior shares world coordinates but has independent walkable geometry. */
export const hutEntry = {x:180,y:410};
export function hutBlocked(x:number,y:number):boolean {
 return x<72||x>288||y<172||y>430 || (x<135&&y<250) || (x>225&&y<240);
}
export function hutAction(x:number,y:number):'REST'|'LEAVE HUT'|'—' {
 if(y>=392&&Math.abs(x-180)<35)return 'LEAVE HUT';
 if(x<150&&y<282)return 'REST';
 return '—';
}
