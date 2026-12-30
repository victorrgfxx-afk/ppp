// (V137) The export to Blender and Unreal: what of the map is exported in full detail. The game opened with ?export in its
// address builds the same world, but every thing apart (util.js TAG) and, within CORE, every house whole: its windows cut
// into the walls (buildings.js), its eaves, gutters and chimney caps.
// CORE: the user's street and its surroundings, and round every place of the photos ([x, z], game metres; the numbers are
// the photos'; main.js PHOTO_VIEWS)
export const NEAR = 800, ROUND = 120;
export const PLACES = [
  [-748, -1699],                                                      // 24, 60: the cross and the flag on the hill
  [-594, -155], [-565, -213], [-811, -17], [-916, 104], [-1023, 262], [-1132, 445],   // 25-35: underpass, bridge, parks
  [368, 410], [497, 403], [1936, 403],                                // 36-39: DN1 at Cornu, the Etu station
  [-1087, -682], [-584, -532], [-695, -603], [-720, -724],            // 40-45: Pițigaia, Măgurii
  [-726, -106], [-536, -363], [200, -313], [383, -247], [510, -185],  // 46-59: Strada Gării, the monument, Cantacuzino
  [1611, -172], [1426, 110], [2230, 615], [2519, 847], [3507, 1499], [4114, 1891], [4166, 2017],   // 61-72: DN1, Breaza
  [110, -434], [-450, -382], [-167, -462],                            // 73-83: the church, Strada Uzinei
  [-2798, -1974], [-516, -2400], [-580, -2260],                       // 84-86, the clip, the Maybach
];
export const inCore = (x, z) => x * x + z * z < NEAR * NEAR || PLACES.some(([a, b]) => (x - a) * (x - a) + (z - b) * (z - b) < ROUND * ROUND);
