// Scoped neutral fallback. Games opt into this result by emitting action/resolved.
export const universalNarration = {
  manifest:{schemaVersion:2,id:'universal-foundation',scope:'universal',count:1,files:{'neutral.json':1}},
  files:{'neutral.json':[{id:'universal.action.resolved',event:'action',outcome:'resolved',text:'The action concludes.'}]},
};
