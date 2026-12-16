// The single source of truth for colors. Values were sampled from the
// reference renders; every other file imports from here.
export const tokens = {
  bg: '#F4F4F6',
  floor: '#DCDCDC',
  orange: '#F5570A',
  black: '#1A1919',
  cream: '#F6E8E0',
  chrome: '#D3D1D6',
  yellow: '#F9B605',
  skyblue: '#90A6C1',
  mint: '#54DABF',
  pink: '#F7D9D7',
  white: '#FFFFFF',
  danger: '#E5393B',
  // The status symbols above the character's head, sampled from the front faces of the owner's five pictures:
  // an exclamation mark (something went wrong), three Z's (resting), and a ring that is orange when a task is
  // finished, yellow while the character thinks and green while it is at work.
  badgeRed: '#E93A3C',
  badgeGrey: '#7A7A7A',
  badgeOrange: '#D98C32',
  badgeYellow: '#E0CD74',
  badgeGreen: '#CDDC61',
  // The hoodies of the three characters of the owner's pictures, sampled from their chests; the yellow one has spots.
  hoodieBlue: '#60A6E2',
  hoodieCream: '#EAD6BA',
  hoodieYellow: '#FCC543',
  hoodieSpot: '#CF962F',
  // The colours the workers' hoodies turn to with the stage of work their skill belongs to (see `building/phases.ts`):
  // review purple, debugging coral, finishing green; planning, setting up and building wear yellow, cream and blue.
  hoodiePurple: '#A98BF0',
  hoodieCoral: '#FF8A7A',
  hoodieGreen: '#6FCF7F',
  // Their faces and hands, and their soles: brown under the yellow hoodie, grey under the other two.
  skin: '#FCC59A',
  soleBrown: '#9D6B3D',
  soleGrey: '#77797C',
  // The owner's furniture pictures: the blue of the screen's panel and of the storage cubes, and the pink and
  // blue of the notes on the whiteboard (its yellow notes are `yellow`).
  panelBlue: '#6FA8D6',
  notePink: '#FF8FB1',
  noteBlue: '#8FD3EE',
  // The planning floor is a very pale pastel yellow all over: its floor, its walls (paler still) and the band
  // under its floor (deeper, so that the floor can be told from the others of the building).
  planningFloor: '#FAF4D8',
  planningWall: '#FEFBEC',
  planningBand: '#F3D878',
  // The other floors, each a very pale pastel all over, as the planning floor is yellow: development blue,
  // the archive lavender. Floor, walls (paler), band (deeper).
  devFloor: '#E3EEF9',
  devWall: '#F3F8FD',
  devBand: '#9CC4EA',
  // The green band of the owner's floor of the four-floor building, which is gone; the sage hoodie wears it.
  ownerBand: '#9FD3A0',
  archiveFloor: '#ECE7F6',
  archiveWall: '#F7F4FB',
  archiveBand: '#B9A8E0',
  // The Claude building's floors (§5.2), as pale as the others: the staff floor peach, the owner's office (대표실)
  // teal, the memory a cool grey-blue.
  staffFloor: '#FBEBDD',
  staffWall: '#FEF6EF',
  staffBand: '#F2B88C',
  chiefFloor: '#DFF2F0',
  chiefWall: '#F1FAF9',
  chiefBand: '#86CFC4',
  memoryFloor: '#E6E9F0',
  memoryWall: '#F4F5F9',
  memoryBand: '#A3AEC8',
  // A company's workshop (§5.3): a pale sand, its band a tan like a workbench's.
  workshopFloor: '#F3EEE4',
  workshopWall: '#FBF8F3',
  workshopBand: '#D4B88E',
  // The departments of an office built from a layout table (the office kit), in the table's order: mint, butter,
  // lavender, rose, sky and lime, each as pale as the other floors, with one wall for all and a band of its own each.
  // Every floor of a department is in its colours.
  kitFloor1: '#E2F5EC',
  kitFloor2: '#FBF2D4',
  kitFloor3: '#EEE9FA',
  kitFloor4: '#FBE8F0',
  kitFloor5: '#E1EFFB',
  kitFloor6: '#EEF6DC',
  kitWall: '#FAF9F6',
  kitBand1: '#8ED5B3',
  kitBand2: '#EFCB62',
  kitBand3: '#B4A3EB',
  kitBand4: '#EFA4C4',
  kitBand5: '#8CC2EE',
  kitBand6: '#B9D86E',
  // The dark of a server rack and of the compactor, and the cork of the mood board.
  machineDark: '#2B2B33',
  cork: '#E3CDB2',
  // Small props in the office scene (books, plants, laptop).
  plantGreen: '#5F8A2B',
  bookOlive: '#A5AD82',
  bookRed: '#FB5E45',
  bookBlue: '#4F80CB',
  navy: '#263768',
  laptopGray: '#B5B4B6',

  // The city (spec §5.1): its ground, its roads, the paving of its lots, and the pale concrete of a site's slabs.
  /**
   * The city's ground (2026-12-08, after the owner's isometric town picture): its roads and its paving of one
   * family, a soft lavender, the roads the deeper, so that the ground keeps quiet and what stands on it shows.
   */
  cityGround: '#ECE8F4',
  /** The sides of the city's board: a thin pale lip under its paving, then orange. */
  cityLandLip: '#DCD7EA',
  cityEarth: '#EF7E22',
  cityRoad: '#9A94BE',
  /** The power plant's lot: a grey a shade darker than the plaza and the pavement round it. */
  cityLot: '#CDCAD4',
  citySlab: '#E9E6E1',
  // The city plan (2026-11-30), after the owner's low-poly picture: the light pavement round every block, the
  // green of the lawns of the blocks away from the avenue and the deeper green of the parks, the paler asphalt of
  // the alleys and the car parks, the white of the lane dashes, crossings and bays, the pale slab of an empty lot
  // and its dashed edge, the cream stone of the Claude plaza, the playground's sand, its red slide, its yellow
  // chute and its blue ball, the round trees, and the street lamps' posts and lights.
  cityPavement: '#E2DEEE',
  /** The pale band round the top edge of the pavement, where its edge is rounded off. */
  cityKerb: '#F1EFF8',
  cityLawn: '#A6DC6E',
  cityPark: '#98D461',
  /** The wires strung between utility poles. */
  cityWire: '#3A3A40',
  cityParking: '#A9A3CB',
  cityMarking: '#FFFFFF',
  cityPlaza: '#EFECF6',
  citySand: '#F6DDA0',
  citySlide: '#F47B78',
  cityChute: '#F6BC1A',
  cityMerryGoRound: '#1E68E8',
  cityTree: '#6FA65B',
  /** The light in the windows of a building at work: warm white, as of lamps lit inside. */
  cityWindowLight: '#FFF2A6',
  /** What a building at rest is dimmed by: its colours times this, a little toward dusk blue. */
  cityAsleep: '#8A8FA6',
  // The Claude building in the city (§5.1): Claude's own clay.
  claudeHouse: '#D97757',

  // --- The 2D interface, sampled from the reference screens (1728 px wide) ---
  // The progress pill and the pin of the office pill (ref 1).
  uiOrange: '#FF7647',
  // Dark surfaces: office pill, bell, dock, prompt panel (ref 2). It is what 80 % black looks like over the wall.
  uiDark: '#323232',
  // The logo, the active tab, the outline of the prompt panel, icons on white discs (ref 2).
  uiBlack: '#000000',
  // The round buttons of the dock (ref 2).
  uiButton: '#474747',
  // The face of the send button (ref 2).
  uiSend: '#5B5B5B',
  // The face of the model chip and the caret disc of the office pill (ref 2); muted text on white.
  uiGrey: '#707070',
  // The prompt field and the ring of the send button (ref 2).
  uiField: '#999999',
  // The outline of the model chip (ref 2).
  uiChipEdge: '#C6C6C6',
  // The ring round whatever has the keyboard's focus: a blue that shows on the pale page and on the dark surfaces.
  uiFocus: '#0E8BF3',
  // The search pill of the library panel (ref 2); hairlines and muted text on dark surfaces.
  uiSilver: '#D6D6D6',
  // The usage meter's shares, on the dark of the bar: green below 70 %, yellow from 70 %, red from 90 % (spec §5.5).
  usageGreen: '#6FD98C',
  usageYellow: '#FFD23F',
  usageRed: '#FF6B6B',
  // The speech bubble, shaded from its top edge to its bottom edge (refs 1 and 3).
  bubbleTop: '#F0EFF4',
  bubbleBottom: '#F7F6F9',
} as const
