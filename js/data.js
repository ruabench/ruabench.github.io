/* Rondo preview — task list and baselines. Categories are provisional (preview only).
   dyn: motion = objects in motion, process = process evolution, info = task-information update
   emb: H = FR3 + dexterous hand, B = bimanual; every task runs on the Panda gripper. */
window.RONDO_TASKS = [
  { id: 'C-TR-01', name: 'pick_parcel', sc: 'logistics', dyn: ['motion'], emb: ['H', 'B'], scene: 'conveyor' },
  { id: 'C-TR-02', name: 'sort_parcels', sc: 'logistics', dyn: ['motion'], emb: [], scene: 'conveyor' },
  { id: 'W-U01', name: 'slice_banana', sc: 'logistics', dyn: ['motion'], emb: ['H', 'B'], scene: 'filling' },
  { id: 'W-U02', name: 'nest_bowls', sc: 'household', dyn: ['motion'], emb: ['H', 'B'], scene: 'turntable' },
  { id: 'W-U03', name: 'slot_tools', sc: 'logistics', dyn: ['motion'], emb: ['H', 'B'], scene: 'cabinet' },
  { id: 'W-U07', name: 'hang_mug', sc: 'household', dyn: ['motion'], emb: ['H', 'B'], scene: 'conveyor' },
  { id: 'W-U08', name: 'stamp_sheets', sc: 'logistics', dyn: ['motion'], emb: ['B'], scene: 'conveyor' },
  { id: 'W-U12', name: 'route_ball', sc: 'logistics', dyn: ['motion', 'info'], emb: [], scene: 'conveyor' },
  { id: 'W-U14', name: 'load_order', sc: 'logistics', dyn: ['motion', 'info'], emb: ['B'], scene: 'conveyor' },
  { id: 'W-U15', name: 'largest_number', sc: 'logistics', dyn: ['motion'], emb: ['H', 'B'], scene: 'turntable' },
  { id: 'W-U17', name: 'match_rods', sc: 'logistics', dyn: ['motion'], emb: [], scene: 'conveyor' },
  { id: 'D-ROLL-02', name: 'stop_rollers', sc: 'household', dyn: ['motion'], emb: [], scene: 'rolling' },
  { id: 'D-LEAK-02', name: 'stop_leak', sc: 'household', dyn: ['process'], emb: ['H', 'B'], scene: 'filling' },
  { id: 'F-DEV-01', name: 'fill_cup', sc: 'household', dyn: ['process', 'motion'], emb: [], scene: 'filling' },
  { id: 'BASKET-RECOVER-01', name: 'catch_balls', sc: 'household', dyn: ['motion'], emb: ['H', 'B'], scene: 'rolling' },
  { id: 'BALL-REFLECT-01', name: 'bank_ball', sc: 'household', dyn: ['motion'], emb: [], scene: 'rolling' },
  { id: 'TRACK-CLEAR-01', name: 'clear_track', sc: 'household', dyn: ['motion'], emb: ['B'], scene: 'rolling' },
  { id: 'WIND-SHIELD-01', name: 'block_wind', sc: 'household', dyn: ['motion', 'process'], emb: [], scene: 'rolling' },
  { id: 'CUP-SEARCH-01', name: 'find_ball', sc: 'household', dyn: ['motion'], emb: ['H', 'B'], scene: 'turntable' },
  { id: 'WORD-ASSEMBLY-01', name: 'spell_rondo', sc: 'household', dyn: ['motion'], emb: ['H', 'B'], scene: 'turntable' },
  { id: 'BOOK-EXTRACT-01', name: 'pull_book', sc: 'household', dyn: ['motion'], emb: ['H', 'B'], scene: 'cabinet' },
  { id: 'COLD-RETRIEVE-01', name: 'fetch_drink', sc: 'household', dyn: ['process'], emb: ['B'], scene: 'cabinet' },
  { id: 'LID-PROP-01', name: 'prop_lid', sc: 'household', dyn: ['motion'], emb: ['H', 'B'], scene: 'cabinet' },
  { id: 'CARTON-SHIP-01', name: 'ship_carton', sc: 'logistics', dyn: ['motion'], emb: ['H', 'B'], scene: 'conveyor' },
  { id: 'PANCAKE-FLIP-01', name: 'sear_steak', sc: 'household', dyn: ['process'], emb: ['H'], scene: 'sparks' },
  { id: 'L-TITRATE-01', name: 'titrate', sc: 'laboratory', dyn: ['process'], emb: ['H'], scene: 'titration' },
  { id: 'L-EXTRACT-01', name: 'separate_layers', sc: 'laboratory', dyn: ['process'], emb: ['H'], scene: 'titration' },
  { id: 'L-DISTILL-01', name: 'distill', sc: 'laboratory', dyn: ['process'], emb: [], scene: 'sparks' },
  { id: 'L-CARBONATE-01', name: 'cloud_limewater', sc: 'laboratory', dyn: ['process'], emb: [], scene: 'titration' },
  { id: 'R-FOAM-01', name: 'dose_antifoam', sc: 'laboratory', dyn: ['process'], emb: [], scene: 'titration' },
  { id: 'R-PICKLE-01', name: 'derust_plate', sc: 'laboratory', dyn: ['process'], emb: [], scene: 'titration' },
  { id: 'R-ELECTRORECOVERY-01', name: 'plate_copper', sc: 'laboratory', dyn: ['process'], emb: [], scene: 'titration' },
  { id: 'R-IRON-OXYGEN-01', name: 'burn_iron', sc: 'laboratory', dyn: ['process'], emb: ['H', 'B'], scene: 'sparks' },
  // held-out compositional examples
  { id: 'C-EXTRACT-TITRATE', name: 'extract_and_titrate', sc: 'laboratory', dyn: ['process'], emb: [], scene: 'titration', held: true },
  { id: 'C-MOVING-CUP-WATER', name: 'fill_moving_cup', sc: 'household', dyn: ['motion', 'process'], emb: [], scene: 'filling', held: true },
  { id: 'C-PICKLE-IRON-OXYGEN', name: 'derust_and_burn', sc: 'laboratory', dyn: ['process'], emb: [], scene: 'sparks', held: true },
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
   Footage = latest HF EDuoLong/tasks-show: single-arm-gripper/<ID> → media/<ID>/, single-arm-dexterous/verified/<ID> → media/hand/<ID>/ (successful runs only; the top-level hand clips are 0/100 attempts),
   dual-arm-gripper/<ID> → media/bi/<ID>/, dual-arm-dexterous/<ID> → media/bi-hand/<ID>/.
   v: 1 = footage published; tasks without footage show as "Recording" cards. */
(() => {
  const L = rows => rows.map(([no, id, name, v]) => ({ no, id, name, v: !!v }));
  window.RONDO_GROUPS = [
    { k: 'arm-grip', name: 'Single-arm · gripper', dir: '', secs: [
      { name: 'Atomic', items: L([
        ['01','C-TR-01','pick_parcel',1], ['02','C-TR-02','sort_parcels',1], ['03','W-U15','largest_number',1],
        ['04','W-U17','match_rods',1], ['05','W-U12','route_ball',1], ['06','F-DEV-01','fill_cup',1],
        ['07','D-LEAK-02','stop_leak',1], ['08','L-DISTILL-01','distill',1], ['09','W-U01','slice_banana',1],
        ['10','W-U02','nest_bowls',1], ['11','W-U03','slot_tools',1], ['12','W-U07','hang_mug',1],
        ['13','W-U08','stamp_sheets',1], ['14','W-U14','load_order',1], ['15','L-TITRATE-01','titrate',1],
        ['16','L-EXTRACT-01','separate_layers',1], ['17','BOOK-EXTRACT-01','pull_book',1], ['18','BASKET-RECOVER-01','catch_balls',1],
        ['19','COLD-RETRIEVE-01','fetch_drink',1], ['20','CARTON-SHIP-01','ship_carton',1], ['21','LID-PROP-01','prop_lid',1],
        ['22','WORD-ASSEMBLY-01','spell_rondo',1], ['23','WIND-SHIELD-01','block_wind',1], ['24','BALL-REFLECT-01','bank_ball',1],
        ['25','TRACK-CLEAR-01','clear_track',1], ['26','CUP-SEARCH-01','find_ball',1], ['27','PANCAKE-FLIP-01','sear_steak',1],
        ['28','R-FOAM-01','dose_antifoam',1], ['29','R-PICKLE-01','derust_plate',1], ['30','R-ELECTRORECOVERY-01','plate_copper',1],
        ['31','R-IRON-OXYGEN-01','burn_iron',1], ['32','L-CARBONATE-01','cloud_limewater',1],
      ]) },
      { name: 'Composite', items: L([
        ['33','TRACK-PACK-01','clear_and_pack',1], ['34','CUP-BOUNCE-01','find_and_bank',1], ['35','C-ORDER-CARTON-LAPTOP','pack_order',1],
        ['36','C-BOWL-SETS','nest_bowl_sets',1], ['37','C-EXTRACT-TITRATE','extract_and_titrate',1], ['38','C-PICKLE-IRON-OXYGEN','derust_and_burn',1],
        ['39','DRAWER-DISPATCH-01','dispatch_parcels',1], ['40','W-CUP-RESCUE-01','rack_mugs',1], ['41','C-STEAK-SERVICE','serve_steak',1],
        ['42','C-PROP-TOOL-SORT-01','prop_and_sort',1],
      ]) },
    ] },
    { k: 'arm-hand', name: 'Single-arm · dexterous hand', dir: 'hand/', secs: [{ items: L([
      ['03','W-U15','largest_number'], ['07','D-LEAK-02','stop_leak',1], ['09','W-U01','slice_banana'],
      ['10','W-U02','nest_bowls'], ['13','W-U08','stamp_sheets'], ['17','BOOK-EXTRACT-01','pull_book'],
      ['19','COLD-RETRIEVE-01','fetch_drink'], ['20','CARTON-SHIP-01','ship_carton'], ['22','WORD-ASSEMBLY-01','spell_rondo'],
      ['26','CUP-SEARCH-01','find_ball'],
    ]) }] },
    { k: 'bi-grip', name: 'Bimanual · gripper', dir: 'bi/', secs: [{ items: L([
      ['03','W-U15-DUAL','largest_number',1], ['07','D-LEAK-02-DUAL','stop_leak',1], ['10','W-U02-DUAL','nest_bowls',1],
      ['13','W-U08','stamp_sheets',1], ['17','BOOK-EXTRACT-DUAL-01','pull_book',1], ['18','BASKET-RECOVER-DUAL-01','catch_balls',1],
      ['19','COLD-RETRIEVE-DUAL-01','fetch_drink',1], ['22','B-WORD-ASSEMBLY-01','spell_rondo',1], ['25','TRACK-CLEAR-DUAL-01','clear_track',1],
      ['26','B-CUP-SEARCH-01','find_ball',1], ['43','B-TOOLBOX-01','fetch_tool',1], ['44','B-LABEL-UP-03','label_up',1],
      ['45','B-COFFEE-01','brew_coffee',1], ['46','B-MATCH-LAMP-01','light_lamp',1], ['47','B-TRAY-BALL-01','tilt_tray',1],
      ['48','B-KIT-COMPLETE-01','complete_kit',1], ['49','B-ORDER-KIT-01','kit_by_order',1], ['50','B-ROT-INSERT-01','rotary_insert',1],
      ['51','B-TOMATO-CONVEYOR-01','harvest_tomato',1], ['52','B-LEGO-PYRAMID-CONVEYOR-01','build_pyramid',1],
    ]) }] },
    { k: 'bi-hand', name: 'Bimanual · dexterous hand', dir: 'bi-hand/', secs: [{ items: L([
      ['53','DX-EGG-01','load_eggs',1], ['54','DX-JET-01','catch_jet',1], ['55','DX-PETRI-01','pour_agar',1],
      ['56','DX-TITRATE-01','swirl_and_titrate',1], ['57','DX-TEA-01','pour_tea',1],
    ]) }] },
  ];
})();
