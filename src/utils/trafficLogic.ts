import {
  DensityLevel,
  IRSensorState,
  RoadConfig,
  RoadId,
  ScenarioPreset,
  SimulationMode,
} from '../types/traffic';

export const ROAD_ORDER: RoadId[] = ['north', 'east', 'south', 'west'];

export const YELLOW_DURATION = 3;
export const FIXED_GREEN_DURATION = 10;

export const INITIAL_ROADS: RoadConfig[] = [
  {
    id: 'north',
    number: 1,
    label: 'Road 1',
    direction: 'North Approach',
    vehicles: 12,
    irPins: ['A0', 'A1', 'A2'],
    ledPins: { red: 'D2', yellow: 'D3', green: 'D4' },
  },
  {
    id: 'east',
    number: 2,
    label: 'Road 2',
    direction: 'East Approach',
    vehicles: 2,
    irPins: ['A3', 'A4', 'A5'],
    ledPins: { red: 'D5', yellow: 'D6', green: 'D7' },
  },
  {
    id: 'south',
    number: 3,
    label: 'Road 3',
    direction: 'South Approach',
    vehicles: 6,
    irPins: ['D14', 'D15', 'D16'],
    ledPins: { red: 'D8', yellow: 'D9', green: 'D10' },
  },
  {
    id: 'west',
    number: 4,
    label: 'Road 4',
    direction: 'West Approach',
    vehicles: 0,
    irPins: ['D17', 'D18', 'D19'],
    ledPins: { red: 'D11', yellow: 'D12', green: 'D13' },
  },
];

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'heavy-north',
    label: 'Congested Road 1',
    description: 'Heavy queue on Road 1, light flow on Road 2, empty Road 4',
    counts: { north: 12, east: 2, south: 6, west: 0 },
  },
  {
    id: 'dual-arterial',
    label: 'Dual Arterial Rush',
    description: 'High density on North-South corridor, minimal cross traffic',
    counts: { north: 14, east: 1, south: 11, west: 2 },
  },
  {
    id: 'balanced',
    label: 'Balanced Medium',
    description: 'Moderate equal demand across all four approaches',
    counts: { north: 5, east: 6, south: 5, west: 6 },
  },
  {
    id: 'gridlock',
    label: 'All Roads Heavy',
    description: 'Maximum urban congestion across all four roads',
    counts: { north: 13, east: 11, south: 14, west: 10 },
  },
];

export function evaluateIRSensors(vehicles: number): IRSensorState {
  return {
    ir1: vehicles >= 1,
    ir2: vehicles >= 4,
    ir3: vehicles >= 9,
  };
}

export function getDensityLevel(sensors: IRSensorState): DensityLevel {
  if (sensors.ir3) return 'HIGH';
  if (sensors.ir2) return 'MEDIUM';
  if (sensors.ir1) return 'LOW';
  return 'EMPTY';
}

export function getGreenDuration(
  vehicles: number,
  mode: SimulationMode,
  skipEmpty: boolean
): number {
  if (mode === 'fixed') {
    return FIXED_GREEN_DURATION;
  }
  const sensors = evaluateIRSensors(vehicles);
  const density = getDensityLevel(sensors);
  switch (density) {
    case 'HIGH':
      return 14;
    case 'MEDIUM':
      return 8;
    case 'LOW':
      return 4;
    case 'EMPTY':
      return skipEmpty ? 0 : 2;
  }
}

export function getDensityLabel(density: DensityLevel): string {
  switch (density) {
    case 'HIGH':
      return 'High Density';
    case 'MEDIUM':
      return 'Medium Density';
    case 'LOW':
      return 'Low Density';
    case 'EMPTY':
      return 'No Vehicles';
  }
}

export function computeCycleComparison(
  counts: Record<RoadId, number>,
  skipEmpty: boolean
) {
  const roads = ROAD_ORDER.map((id) => {
    const vehicles = counts[id];
    const sensors = evaluateIRSensors(vehicles);
    const density = getDensityLevel(sensors);
    const densityGreen = getGreenDuration(vehicles, 'density', skipEmpty);
    const fixedGreen = FIXED_GREEN_DURATION;

    // Estimated time needed to clear current queue (~1.1s per vehicle, minimum 2s if >0)
    const idealClearTime = vehicles === 0 ? 0 : Math.min(14, Math.max(2, Math.ceil(vehicles * 1.1)));
    const fixedWasted = Math.max(0, fixedGreen - idealClearTime);
    const densityWasted = Math.max(0, densityGreen - idealClearTime);

    return {
      id,
      vehicles,
      density,
      densityGreen,
      fixedGreen,
      fixedWasted,
      densityWasted,
    };
  });

  const totalDensityCycle = roads.reduce(
    (sum, r) => sum + (r.densityGreen > 0 ? r.densityGreen + YELLOW_DURATION : 0),
    0
  );
  const totalFixedCycle = roads.length * (FIXED_GREEN_DURATION + YELLOW_DURATION);

  const totalFixedWasted = roads.reduce((sum, r) => sum + r.fixedWasted, 0);
  const totalDensityWasted = roads.reduce((sum, r) => sum + r.densityWasted, 0);

  // Weighted average wait time across vehicles (vehicles wait while other roads are green+yellow)
  const totalVehicles = roads.reduce((sum, r) => sum + r.vehicles, 0);
  const weightedFixedWait =
    totalVehicles === 0
      ? 0
      : roads.reduce((sum, r) => sum + r.vehicles * ((totalFixedCycle - r.fixedGreen) / 2), 0) /
        totalVehicles;
  const weightedDensityWait =
    totalVehicles === 0
      ? 0
      : roads.reduce(
          (sum, r) =>
            sum +
            r.vehicles * (Math.max(0, totalDensityCycle - (r.densityGreen > 0 ? r.densityGreen : 0)) / 2),
          0
        ) / totalVehicles;

  const waitReductionPct =
    weightedFixedWait > 0
      ? Math.max(0, Math.round(((weightedFixedWait - weightedDensityWait) / weightedFixedWait) * 100))
      : 0;

  return {
    roads,
    totalDensityCycle,
    totalFixedCycle,
    totalFixedWasted,
    totalDensityWasted,
    weightedFixedWait: Math.round(weightedFixedWait * 10) / 10,
    weightedDensityWait: Math.round(weightedDensityWait * 10) / 10,
    waitReductionPct,
  };
}

export const ARDUINO_SKETCH = `// 4-Road Density-Based Traffic Signal Controller (Arduino Mega / UNO + MUX)
// Each road uses 3 IR Obstacle Sensors (Near, Mid, Far) and 3 LEDs (Red, Yellow, Green)

struct Road {
  int irNear;
  int irMid;
  int irFar;
  int ledRed;
  int ledYellow;
  int ledGreen;
};

// Pin assignments for Roads 1 to 4 (Arduino Mega / UNO expanded I/O)
Road roads[4] = {
  {A0, A1, A2, 2, 3, 4},     // Road 1 (North)
  {A3, A4, A5, 5, 6, 7},     // Road 2 (East)
  {A6, A7, A8, 8, 9, 10},    // Road 3 (South)
  {A9, A10, A11, 11, 12, 13} // Road 4 (West)
};

const int YELLOW_TIME_MS = 3000;

void setup() {
  Serial.begin(9600);
  for (int i = 0; i < 4; i++) {
    pinMode(roads[i].irNear, INPUT);
    pinMode(roads[i].irMid,  INPUT);
    pinMode(roads[i].irFar,  INPUT);

    pinMode(roads[i].ledRed,    OUTPUT);
    pinMode(roads[i].ledYellow, OUTPUT);
    pinMode(roads[i].ledGreen,  OUTPUT);

    // Initialize all signals to RED
    setSignal(i, true, false, false);
  }
}

// IR obstacle sensors output LOW (0) when a vehicle reflects the IR beam
int calculateGreenTime(int roadIndex) {
  bool nearBlocked = (digitalRead(roads[roadIndex].irNear) == LOW);
  bool midBlocked  = (digitalRead(roads[roadIndex].irMid)  == LOW);
  bool farBlocked  = (digitalRead(roads[roadIndex].irFar)  == LOW);

  if (farBlocked) {
    return 14000; // High density (9+ vehicles): 14s Green
  } else if (midBlocked) {
    return 8000;  // Medium density (4-8 vehicles): 8s Green
  } else if (nearBlocked) {
    return 4000;  // Low density (1-3 vehicles): 4s Green
  }
  return 0;       // Empty road: skip cycle to prevent wasted green time
}

void setSignal(int roadIndex, bool red, bool yellow, bool green) {
  digitalWrite(roads[roadIndex].ledRed,    red    ? HIGH : LOW);
  digitalWrite(roads[roadIndex].ledYellow, yellow ? HIGH : LOW);
  digitalWrite(roads[roadIndex].ledGreen,  green  ? HIGH : LOW);
}

void loop() {
  for (int active = 0; active < 4; active++) {
    int greenDuration = calculateGreenTime(active);

    // Skip empty road if no vehicles are waiting on its IR sensors
    if (greenDuration == 0) {
      Serial.print("Road "); Serial.print(active + 1);
      Serial.println(": EMPTY -> Skipped");
      continue;
    }

    // Ensure all other roads remain RED
    for (int r = 0; r < 4; r++) {
      if (r != active) setSignal(r, true, false, false);
    }

    // Activate GREEN phase scaled by detected vehicle density
    Serial.print("Road "); Serial.print(active + 1);
    Serial.print(" GREEN for "); Serial.print(greenDuration / 1000); Serial.println("s");
    setSignal(active, false, false, true);
    delay(greenDuration);

    // Transition through YELLOW warning phase
    setSignal(active, false, true, false);
    delay(YELLOW_TIME_MS);

    // Return to RED before advancing to next road
    setSignal(active, true, false, false);
  }
}`;
