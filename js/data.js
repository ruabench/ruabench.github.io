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

// dexterous-hand expert rollouts (successful runs only; HF single-arm-dexterous). Clips under media/embod/.
window.RONDO_HAND = [
  { id: 'C-TR-01', name: 'Drop conveyor parcels into the basket', robot: 'FR3 + Sharpa Wave01' },
  { id: 'W-U12', name: 'Probe an unknown button mapping and divert', robot: 'FR3 + Sharpa Wave01' },
  { id: 'DX-SIEVE-01', name: 'Catch the balls and sieve them into bins', robot: 'ARX5 + Sharpa Wave01' },
  { id: 'BASKET-RECOVER-01', name: 'Stop a rolling ball, set the basket upright', robot: 'FR3 + Sharpa Wave01' },
  { id: 'D-LEAK-02', name: 'Contain several leaks at once', robot: 'FR3 + Sharpa Wave01' },
];
