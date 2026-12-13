// Small, opt-in affordances attached to existing scenes.
export const affordances = {
  mm_013: [
    {id:'inspect-box',text:'Inspect the untouched money box',clue:'The money box is intact. Ordinary coin does not appear to be the motive.'},
  ],
  mm_017: [
    {id:'revisit-wagon',text:'Return to the overturned wagon',revisit:'mm_013'},
  ],
  mm_022: [
    {id:'heal-pip',text:'Cast Cure Wounds on Pip',spell:'cure',clue:'Pip can put weight on his ankle again.',flag:'mm_helped_pip'},
  ],
  mm_093: [
    {id:'light-culvert',text:'Cast Light before following the ledge',spell:'light',duration:60,
      clue:'Your light picks out safer handholds on the flooded ledge.'},
  ],
};
