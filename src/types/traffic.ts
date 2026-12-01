export type RoadId = 'north' | 'east' | 'south' | 'west';

export type SignalColor = 'GREEN' | 'YELLOW' | 'RED';

export type DensityLevel = 'EMPTY' | 'LOW' | 'MEDIUM' | 'HIGH';

export type SimulationMode = 'density' | 'fixed';

export type FlowBehavior = 'steady' | 'drain';

export interface IRSensorState {
  ir1: boolean; // Near stop line (triggers at >= 1 vehicle)
  ir2: boolean; // Mid lane (triggers at >= 4 vehicles)
  ir3: boolean; // Far lane (triggers at >= 9 vehicles)
}

export interface RoadConfig {
  id: RoadId;
  number: 1 | 2 | 3 | 4;
  label: string;
  direction: string;
  vehicles: number;
  irPins: [string, string, string];
  ledPins: {
    red: string;
    yellow: string;
    green: string;
  };
}

export interface RoadComputed extends RoadConfig {
  sensors: IRSensorState;
  density: DensityLevel;
  allocatedGreen: number;
  signal: SignalColor;
  remainingSeconds: number;
}

export interface ScenarioPreset {
  id: string;
  label: string;
  description: string;
  counts: Record<RoadId, number>;
}
