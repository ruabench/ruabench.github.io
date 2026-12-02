/* Rondo preview — task list and baselines. Categories are provisional (preview only).
   dyn: motion = objects in motion, process = process evolution, info = task-information update
   emb: H = FR3 + dexterous hand, B = bimanual; every task runs on the Panda gripper. */
window.RONDO_TASKS = [
  { id: 'C-TR-01', name: 'Drop conveyor parcels into the basket', sc: 'logistics', dyn: ['motion'], emb: ['H', 'B'], scene: 'conveyor' },
  { id: 'C-TR-02', name: 'Sort parcels by shape on a running belt', sc: 'logistics', dyn: ['motion'], emb: [], scene: 'conveyor' },
  { id: 'W-U01', name: 'Grasp and transfer a moving cup', sc: 'logistics', dyn: ['motion'], emb: ['H', 'B'], scene: 'filling' },
  { id: 'W-U02', name: 'Collect and nest bowls', sc: 'household', dyn: ['motion'], emb: ['H', 'B'], scene: 'turntable' },
  { id: 'W-U03', name: 'Return tools to their slots', sc: 'logistics', dyn: ['motion'], emb: ['H', 'B'], scene: 'cabinet' },
  { id: 'W-U07', name: 'Hang a cup on a moving hook', sc: 'household', dyn: ['motion'], emb: ['H', 'B'], scene: 'conveyor' },
  { id: 'W-U08', name: 'Stamp a moving card', sc: 'logistics', dyn: ['motion'], emb: ['B'], scene: 'conveyor' },
  { id: 'W-U12', name: 'Probe an unknown button mapping and divert', sc: 'logistics', dyn: ['motion', 'info'], emb: [], scene: 'conveyor' },
  { id: 'W-U14', name: 'Load cargo while the order changes', sc: 'logistics', dyn: ['motion', 'info'], emb: ['B'], scene: 'conveyor' },
  { id: 'W-U15', name: 'Arrange digits into the largest number', sc: 'logistics', dyn: ['motion'], emb: ['H', 'B'], scene: 'turntable' },
  { id: 'W-U17', name: 'Match rod length to the right channel', sc: 'logistics', dyn: ['motion'], emb: [], scene: 'conveyor' },
  { id: 'D-ROLL-02', name: 'Intercept two rolling objects', sc: 'household', dyn: ['motion'], emb: [], scene: 'rolling' },
  { id: 'D-LEAK-02', name: 'Contain several leaks at once', sc: 'household', dyn: ['process'], emb: ['H', 'B'], scene: 'filling' },
  { id: 'F-DEV-01', name: 'Catch a continuous pour, deliver a full cup', sc: 'household', dyn: ['process', 'motion'], emb: [], scene: 'filling' },
  { id: 'BASKET-RECOVER-01', name: 'Stop a rolling ball, set the basket upright', sc: 'household', dyn: ['motion'], emb: ['H', 'B'], scene: 'rolling' },
  { id: 'BALL-REFLECT-01', name: 'Place a rebound board to land the ball', sc: 'household', dyn: ['motion'], emb: [], scene: 'rolling' },
  { id: 'TRACK-CLEAR-01', name: 'Clear the loop track for a full lap', sc: 'household', dyn: ['motion'], emb: ['B'], scene: 'rolling' },
  { id: 'WIND-SHIELD-01', name: 'Shield two balls from the wind', sc: 'household', dyn: ['motion', 'process'], emb: [], scene: 'rolling' },
  { id: 'CUP-SEARCH-01', name: 'Spin the turntable, find the ball, bowl it', sc: 'household', dyn: ['motion'], emb: ['H', 'B'], scene: 'turntable' },
  { id: 'WORD-ASSEMBLY-01', name: 'Spell R-O-N-D-O with letter blocks', sc: 'household', dyn: ['motion'], emb: ['H', 'B'], scene: 'turntable' },
  { id: 'BOOK-EXTRACT-01', name: 'Pull out the yellow book and lay it flat', sc: 'household', dyn: ['motion'], emb: ['H', 'B'], scene: 'cabinet' },
  { id: 'COLD-RETRIEVE-01', name: 'Take a drink, close the mini-fridge', sc: 'household', dyn: ['process'], emb: ['B'], scene: 'cabinet' },
  { id: 'LID-PROP-01', name: 'Take out the wrench, place it on target', sc: 'household', dyn: ['motion'], emb: ['H', 'B'], scene: 'cabinet' },
  { id: 'CARTON-SHIP-01', name: 'Close the carton, load the moving tray', sc: 'logistics', dyn: ['motion'], emb: ['H', 'B'], scene: 'conveyor' },
  { id: 'PANCAKE-FLIP-01', name: 'Sear one side, plate it, return the spatula', sc: 'household', dyn: ['process'], emb: ['H'], scene: 'sparks' },
  { id: 'L-TITRATE-01', name: 'Titrate dropwise, stop at the endpoint', sc: 'laboratory', dyn: ['process'], emb: ['H'], scene: 'titration' },
  { id: 'L-EXTRACT-01', name: 'Mix, settle, close the valve early', sc: 'laboratory', dyn: ['process'], emb: ['H'], scene: 'titration' },
  { id: 'L-DISTILL-01', name: 'Collect distillate, snuff the lamp in time', sc: 'laboratory', dyn: ['process'], emb: [], scene: 'sparks' },
  { id: 'L-CARBONATE-01', name: 'Stop limewater carbonation at the endpoint', sc: 'laboratory', dyn: ['process'], emb: [], scene: 'titration' },
  { id: 'R-FOAM-01', name: 'Dose antifoam only when needed', sc: 'laboratory', dyn: ['process'], emb: [], scene: 'titration' },
  { id: 'R-PICKLE-01', name: 'Acid-pickle a part, pull it out in time', sc: 'laboratory', dyn: ['process'], emb: [], scene: 'titration' },
  { id: 'R-ELECTRORECOVERY-01', name: 'Recover copper by selective electrolysis', sc: 'laboratory', dyn: ['process'], emb: [], scene: 'titration' },
  { id: 'R-IRON-OXYGEN-01', name: 'Burn iron wire in oxygen', sc: 'laboratory', dyn: ['process'], emb: ['H', 'B'], scene: 'sparks' },
  // held-out compositional examples
  { id: 'C-EXTRACT-TITRATE', name: 'Extract into a cup, then titrate the sample', sc: 'laboratory', dyn: ['process'], emb: [], scene: 'titration', held: true },
  { id: 'C-MOVING-CUP-WATER', name: 'Catch a moving cup, fill it, deliver it', sc: 'household', dyn: ['motion', 'process'], emb: [], scene: 'filling', held: true },
  { id: 'C-PICKLE-IRON-OXYGEN', name: 'Pickle the iron part, then burn it in oxygen', sc: 'laboratory', dyn: ['process'], emb: [], scene: 'sparks', held: true },
];

// held-out compositional tasks shown as "A + B → C" (base tasks are training tasks)
window.RONDO_COMPOSE = [
  { c: 'C-EXTRACT-TITRATE', a: 'L-EXTRACT-01', b: 'L-TITRATE-01', sa: 'Extract into the receiving cup', sb: 'Titrate the collected sample', carry: 'volume · composition · elapsed ' + tex(String.raw`t_{\text{sim}}`) + '' },
  { c: 'C-PICKLE-IRON-OXYGEN', a: 'R-PICKLE-01', b: 'R-IRON-OXYGEN-01', sa: 'Pickle the part, pull it out in time', sb: 'Burn it in oxygen', carry: 'surface state · elapsed ' + tex(String.raw`t_{\text{sim}}`) + '' },
  { c: 'C-MOVING-CUP-WATER', a: 'W-U01', b: 'F-DEV-01', sa: 'Grasp the moving cup', sb: 'Catch the pour, deliver a full cup', carry: 'cup pose · fill level · elapsed ' + tex(String.raw`t_{\text{sim}}`) + '' },
];

window.RONDO_BASELINES = [
  { group: 'Vision–language–action models', rows: [
    { name: 'GR00T N1.7', fam: 'VLA' },
    { name: 'π0.5', fam: 'VLA' },
  ] },
  { group: 'World-model-based policies (tentative)', rows: [
    { name: 'DreamZero', fam: 'WAM' },
    { name: 'Cosmos Policy', fam: 'video model' },
  ] },
  { group: 'Agents · shared execution harness', rows: [
    { name: 'GPT-6 Astra', fam: 'agent' },
    { name: 'Claude Opus 5.5', fam: 'agent' },
    { name: 'DeepSeek-V4.1-Flash', fam: 'agent' },
    { name: 'Gemini-4-Argon', fam: 'agent' },
  ] },
];


/* 02 Tasks gallery: the official grouped task list (77 items), in its order and numbering.
   Footage = latest HF EDuoLong/tasks-show: single-arm-gripper/<ID> → media/<ID>/, single-arm-dexterous/<ID> → media/hand/<ID>/.
   v: 1 = footage published; tasks without footage show as "Recording" cards. */
(() => {
  const L = rows => rows.map(([no, id, name, v]) => ({ no, id, name, v: !!v }));
  window.RONDO_GROUPS = [
    { k: 'arm-grip', name: 'Single-arm · gripper', dir: '', secs: [
      { name: 'Atomic', items: L([
        ['01','C-TR-01','Put the conveyor parcel in the basket',1], ['02','C-TR-02','Sort parcels on the conveyor',1], ['03','W-U15','Form the largest three-digit number',1],
        ['04','W-U17','Match rod lengths to channels',1], ['05','W-U12','Probe unknown buttons, divert the ball',1], ['06','F-DEV-01','Catch a continuous pour, deliver a full cup',1],
        ['07','D-LEAK-02','Handle several leaks at once',1], ['08','L-DISTILL-01','Collect distillate, cap the lamp early',1], ['09','W-U01','Grasp and transfer a moving cup',1],
        ['10','W-U02','Collect and nest bowls',1], ['11','W-U03','Return tools to their slots',1], ['12','W-U07','Hang a cup on a moving hook',1],
        ['13','W-U08','Stamp moving cards',1], ['14','W-U14','Load trays as the order changes',1], ['15','L-TITRATE-01','Titrate in portions, stop after mixing',1],
        ['16','L-EXTRACT-01','Mix, settle, close the valve early',1], ['17','BOOK-EXTRACT-01','Pull out the yellow book, lay it flat',1], ['18','BASKET-RECOVER-01','Stop the rolling ball, set the basket upright',1],
        ['19','COLD-RETRIEVE-01','Take a bottled drink, close the mini-fridge',1], ['20','CARTON-SHIP-01','Close the carton, load it on the moving tray',1], ['21','LID-PROP-01','Take out the wrench, place it on target',1],
        ['22','WORD-ASSEMBLY-01','Spell RONDO in capitals',1], ['23','WIND-SHIELD-01','Set the windshield, protect two balls',1], ['24','BALL-REFLECT-01','Place a rebound board to land the ball',1],
        ['25','TRACK-CLEAR-01','Clear the loop track for a full lap',1], ['26','CUP-SEARCH-01','Spin the turntable, find the ball, bowl it',1], ['27','PANCAKE-FLIP-01','Sear one side, plate it, return the spatula',1],
        ['28','R-FOAM-01','Dose antifoam only when needed',1], ['29','R-PICKLE-01','Acid-pickle a part, pull it out in time',1], ['30','R-ELECTRORECOVERY-01','Recover copper by selective electrolysis',1],
        ['31','R-IRON-OXYGEN-01','Burn iron wire in oxygen',1], ['32','L-CARBONATE-01','Stop limewater carbonation at the endpoint',1],
      ]) },
      { name: 'Composite', items: L([
        ['36','TRACK-PACK-01','Clear the track, pack and recover',1], ['37','CUP-BOUNCE-01','Find the ball, bounce it into the basket',1], ['40','C-ORDER-CARTON-LAPTOP','Pack a random order, ship on the moving tray',1],
        ['41','C-BOWL-SETS','Sort and nest tableware, deliver to moving trays',1], ['43','C-EXTRACT-TITRATE','Separate and collect, then titrate the sample',1], ['44','C-PICKLE-IRON-OXYGEN','Derust, heat and burn the same iron wire',1],
        ['45','DRAWER-DISPATCH-01','Find the part in a drawer, dispatch on a tray',1], ['46','W-CUP-RESCUE-01','Keep two cups from the water, store them on the rack',1], ['48','C-STEAK-SERVICE','Prep from the fridge, plate a steak (demo)',1],
        ['53','C-PROP-TOOL-SORT-01','Prop the box open, match tools to moving boxes'],
      ]) },
    ] },
    { k: 'arm-hand', name: 'Single-arm · dexterous hand', dir: 'hand/', secs: [{ items: L([
      ['01','W-U08','Stamp cards on the conveyor'], ['02','W-U02','Collect and nest bowls'], ['03','CUP-SEARCH-01','Lift the cups, find the ball',1],
      ['04','WORD-ASSEMBLY-01','Spell the word',1], ['05','BOOK-EXTRACT-01','Pull out the yellow book'], ['06','D-LEAK-02','Save the parcels from the leak, close the tap',1],
      ['07','COLD-RETRIEVE-01','Take a bottle from the fridge',1], ['08','W-U01','Take the bowl, slice the banana, return the bowl',1], ['09','W-U15','Flip the cards, form the largest three-digit number',1],
      ['10','CARTON-SHIP-01','Pack four items, close the lid, ship'],
    ]) }] },
    { k: 'bi-grip', name: 'Bimanual · gripper', dir: 'bi/', secs: [{ items: L([
      ['01','WTY-TOOLBOX-01','Take items from a moving toolbox'], ['02','B-LABEL-UP-03','Flip parcels label-side up'], ['03','B-COFFEE-01','Brew pour-over coffee, put the tools back'],
      ['04','B-MATCH-LAMP-01','Light the alcohol lamp, recover the match'], ['05','B-TRAY-BALL-01','Tilt a tray to steer the ball to the target'], ['06','B-KIT-COMPLETE-01','Check a kit, add the missing parts'],
      ['07','B-ORDER-KIT-01','Assemble a two-part kit to the work order'], ['08','B-ROT-INSERT-01','Dynamic dual-peg insertion'], ['09','B-TOMATO-CONVEYOR-01','Pick leafless tomatoes off a conveyor'],
      ['10','B-LEGO-PYRAMID-CONVEYOR-01','Build a LEGO pyramid from conveyor-fed bricks'], ['16','B-CUP-SEARCH-01','Flip cups on a turntable, find and hand over the ball'], ['17','B-WORD-ASSEMBLY-01','Spell RONDO'],
      ['18','BOOK-EXTRACT-DUAL-01','Hold the book row, pull out the target'], ['19','BASKET-RECOVER-DUAL-01','Stop the rolling ball, recover the basket'], ['20','COLD-RETRIEVE-DUAL-01','Take out the chilled item, close the door'],
      ['21','D-LEAK-02-DUAL','Close the tap, move the parcels'], ['22','TRACK-CLEAR-DUAL-01','Clear the loop track, let the train run'], ['23','W-U02-DUAL','Collect and nest bowls from the conveyor'],
      ['24','W-U08 (two_stamps)','Stamp moving cards with two stamps in sync'], ['25','W-U15-DUAL','Form the largest three-digit number'],
    ]) }] },
    { k: 'bi-hand', name: 'Bimanual · dexterous hand', dir: 'bi-hand/', secs: [{ items: L([
      ['11','DX-EGG-01','Load eggs onto a moving tray, sort out rejects'], ['12','DX-JET-01','Catch a jet from a small hole'], ['13','DX-PETRI-01','Pour hot agar into Petri dishes, return the flask'],
      ['14','DX-TITRATE-01','Two-handed titration'], ['15','DX-TEA-01','Hold the lid, pour tea evenly'],
    ]) }] },
  ];
})();
