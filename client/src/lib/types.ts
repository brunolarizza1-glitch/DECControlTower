export interface CalendarDay {
  date: string;
  scenes: any[];
  gags: any[];
}

export interface CalendarData {
  [dateKey: string]: CalendarDay;
}

export type UserRole = 'coordinator' | 'shop_key' | 'rigging_key' | 'on_set_key';

export type StatusType = 'blocked' | 'in_progress' | 'ready' | 'not_started' | 'struck';

export type GagCategory = 'blood' | 'debris' | 'fire' | 'atmo' | 'water' | 'rigging_mech' | 'pyro';

export type LaneType = 'prep' | 'test' | 'shoot';

export interface GagTemplate {
  title: string;
  category: GagCategory;
  risk: 'L' | 'M' | 'H';
  defaultTasks: string[];
  packListTemplate: string;
}

export const GAG_TEMPLATES: GagTemplate[] = [
  {
    title: "Blood Spray",
    category: "blood",
    risk: "L",
    defaultTasks: ["Build blood rig", "Test spray pattern", "Safety check", "Pack for transport"],
    packListTemplate: "Blood bags, tubing, pump system, safety equipment"
  },
  {
    title: "Breakaway Glass",
    category: "debris",
    risk: "M",
    defaultTasks: ["Prepare breakaway panels", "Test break pattern", "Safety briefing", "Install on set"],
    packListTemplate: "Breakaway glass panels, safety equipment, installation hardware"
  },
  {
    title: "Steam Pipe",
    category: "atmo",
    risk: "M",
    defaultTasks: ["Build steam system", "Test pressure", "Safety check", "Install piping"],
    packListTemplate: "Steam generator, piping, pressure valves, safety equipment"
  },
  {
    title: "Dust Hit",
    category: "debris",
    risk: "L",
    defaultTasks: ["Prepare dust charges", "Test dispersal", "Safety brief", "Set charges"],
    packListTemplate: "Dust charges, dispersal system, safety gear"
  },
  {
    title: "Fire Bar",
    category: "fire",
    risk: "H",
    defaultTasks: ["Build fire system", "Permit approval", "Safety briefing", "Test burn", "Install on set"],
    packListTemplate: "Fire bars, fuel system, safety equipment, fire extinguishers"
  },
  {
    title: "Pyro Hit",
    category: "pyro",
    risk: "H",
    defaultTasks: ["Prepare charges", "Permit approval", "Safety briefing", "Test fire", "Install squibs"],
    packListTemplate: "Pyro charges, detonators, safety equipment, fire suppression"
  }
];

export const ROLE_LABELS: Record<UserRole, string> = {
  coordinator: "Coordinator",
  shop_key: "Shop Key",
  rigging_key: "Rigging Key",
  on_set_key: "On-Set Key"
};
