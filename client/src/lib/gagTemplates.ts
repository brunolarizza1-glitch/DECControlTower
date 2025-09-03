export interface GagTemplate {
  id: string;
  name: string;
  category: string;
  risk: 'L' | 'M' | 'H';
  defaultTasks: Array<{
    title: string;
    assignee: string;
  }>;
  defaultChecklist: {
    materials: boolean;
    build: boolean;
    test: boolean;
    safety: boolean;
    packed: boolean;
  };
  packList: string;
  description: string;
}

export const GAG_TEMPLATES: GagTemplate[] = [
  {
    id: 'blood-spray',
    name: 'Blood Spray',
    category: 'blood',
    risk: 'M',
    defaultTasks: [
      { title: 'Source blood mix and pumping system', assignee: 'Shop Key' },
      { title: 'Test pump pressure and spray pattern', assignee: 'Rigging Key' },
      { title: 'Rig tubing and trigger mechanism', assignee: 'Rigging Key' },
      { title: 'Coordinate with costume for blood protection', assignee: 'On-Set Key' },
      { title: 'Setup cleanup materials and towels', assignee: 'On-Set Key' }
    ],
    defaultChecklist: {
      materials: true,
      build: true,
      test: true,
      safety: false,
      packed: false
    },
    packList: 'Blood mix (2L)\nPump system\nTubing & fittings\nTrigger mechanism\nCleanup towels\nPlastic sheeting\nSpare blood mix (500ml)',
    description: 'Pressurized blood spray effect using pump system'
  },
  {
    id: 'breakaway-glass',
    name: 'Breakaway Glass',
    category: 'debris',
    risk: 'H',
    defaultTasks: [
      { title: 'Fabricate sugar glass panels', assignee: 'Shop Key' },
      { title: 'Test breakaway mechanism and safety', assignee: 'Shop Key' },
      { title: 'Install mounting system on set', assignee: 'Rigging Key' },
      { title: 'Brief talent on safety procedures', assignee: 'On-Set Key' },
      { title: 'Setup safety perimeter and cleanup crew', assignee: 'On-Set Key' }
    ],
    defaultChecklist: {
      materials: true,
      build: true,
      test: true,
      safety: true,
      packed: false
    },
    packList: 'Sugar glass panels (3x backup)\nMounting hardware\nSafety goggles\nBroom & dustpan\nVacuum cleaner\nDrop cloths\nFirst aid kit',
    description: 'Safe breakaway glass effect using sugar glass'
  },
  {
    id: 'steam-pipe',
    name: 'Steam Pipe',
    category: 'atmospheric',
    risk: 'M',
    defaultTasks: [
      { title: 'Setup steam generator and plumbing', assignee: 'Rigging Key' },
      { title: 'Test steam output and pressure', assignee: 'Rigging Key' },
      { title: 'Install trigger and safety shutoff', assignee: 'Rigging Key' },
      { title: 'Check ventilation and heat safety', assignee: 'On-Set Key' },
      { title: 'Coordinate with lighting for atmosphere', assignee: 'On-Set Key' }
    ],
    defaultChecklist: {
      materials: true,
      build: true,
      test: false,
      safety: false,
      packed: false
    },
    packList: 'Steam generator\nHoses & fittings\nTrigger valve\nSafety shutoff\nWater supply\nExtension cords\nHeat shields',
    description: 'Steam effect using controlled vapor generation'
  },
  {
    id: 'dust-hit',
    name: 'Dust Hit',
    category: 'debris',
    risk: 'L',
    defaultTasks: [
      { title: 'Prepare dust mix (Fuller\'s earth + cocoa)', assignee: 'Shop Key' },
      { title: 'Setup air mortar and trigger system', assignee: 'Rigging Key' },
      { title: 'Test trajectory and spread pattern', assignee: 'Rigging Key' },
      { title: 'Mark talent positions and timing', assignee: 'On-Set Key' },
      { title: 'Prep cleanup and reset materials', assignee: 'On-Set Key' }
    ],
    defaultChecklist: {
      materials: true,
      build: false,
      test: false,
      safety: false,
      packed: false
    },
    packList: 'Fuller\'s earth (2kg)\nCocoa powder (500g)\nAir mortar\nCompressed air system\nTrigger mechanism\nTarps for cleanup\nBrooms & brushes',
    description: 'Safe dust impact effect using air mortar system'
  },
  {
    id: 'wet-down',
    name: 'Wet-down',
    category: 'water',
    risk: 'L',
    defaultTasks: [
      { title: 'Setup water supply and pumping system', assignee: 'Rigging Key' },
      { title: 'Install sprinkler grid and controls', assignee: 'Rigging Key' },
      { title: 'Test water pressure and coverage', assignee: 'Rigging Key' },
      { title: 'Waterproof electrical equipment', assignee: 'On-Set Key' },
      { title: 'Coordinate with wardrobe for costume prep', assignee: 'On-Set Key' }
    ],
    defaultChecklist: {
      materials: true,
      build: false,
      test: false,
      safety: false,
      packed: false
    },
    packList: 'Water supply hoses\nSprinkler heads\nPump system\nFlow controls\nWaterproof covers\nTowels & mops\nBackup costumes',
    description: 'Controlled water effect for rain or wet environments'
  },
  {
    id: 'fire-bar',
    name: 'Fire Bar',
    category: 'fire',
    risk: 'H',
    defaultTasks: [
      { title: 'Install gas lines and fire bar system', assignee: 'Rigging Key' },
      { title: 'Test ignition and flame control', assignee: 'Rigging Key' },
      { title: 'Setup fire safety and extinguishers', assignee: 'On-Set Key' },
      { title: 'Coordinate with fire safety officer', assignee: 'On-Set Key' },
      { title: 'Brief all crew on fire procedures', assignee: 'On-Set Key' }
    ],
    defaultChecklist: {
      materials: true,
      build: true,
      test: true,
      safety: true,
      packed: false
    },
    packList: 'Fire bar assembly\nGas lines & regulators\nIgnition system\nFire extinguishers (CO2 & foam)\nFire blankets\nSafety equipment\nGas leak detector',
    description: 'Controlled flame effect using gas-fed fire bar'
  },
  {
    id: 'pyro-hit',
    name: 'Pyro Hit',
    category: 'pyro',
    risk: 'H',
    defaultTasks: [
      { title: 'Prepare squib charges and wiring', assignee: 'Shop Key' },
      { title: 'Install firing system and safety locks', assignee: 'Rigging Key' },
      { title: 'Test electrical continuity and timing', assignee: 'Rigging Key' },
      { title: 'Clear set and establish safety perimeter', assignee: 'On-Set Key' },
      { title: 'Coordinate with pyro technician on timing', assignee: 'On-Set Key' }
    ],
    defaultChecklist: {
      materials: true,
      build: true,
      test: true,
      safety: true,
      packed: false
    },
    packList: 'Squib charges\nFiring system\nElectrical cables\nSafety keys\nMultimeter\nFirst aid kit\nFire extinguisher\nBarrier tape',
    description: 'Controlled explosive effect using electric squibs'
  }
];