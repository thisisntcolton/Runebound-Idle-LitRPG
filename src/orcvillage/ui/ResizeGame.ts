/** Synchronize Phaser's cached parent bounds before resizing in RESIZE mode. */
export function resizeGameToParent(game:{isBooted:boolean;scale:{width:number;height:number;getParentBounds():unknown;resize(width:number,height:number):unknown}}, parent:{clientWidth:number;clientHeight:number}) {
 const width=parent.clientWidth,height=parent.clientHeight;
 if(!game.isBooted||width<=0||height<=0||(game.scale.width===width&&game.scale.height===height))return;
 game.scale.getParentBounds();
 game.scale.resize(width,height);
}
