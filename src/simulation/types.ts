export interface Position3D {
  x: number;
  y: number;
  z: number;
}

export interface Station {
  id: string;
  name: string;
  position: Position3D;
  index: number;
  isTransfer: boolean;
  transferLines?: string[];
  dwellTime: number;
}

export interface MetroLine {
  id: string;
  name: string;
  color: string;
  stations: Station[];
  totalLength: number;
}

export interface Train {
  id: string;
  lineId: string;
  direction: 1 | -1;
  position: number;
  speed: number;
  maxSpeed: number;
  acceleration: number;
  deceleration: number;
  currentStationIndex: number;
  nextStationIndex: number;
  state: 'idle' | 'accelerating' | 'cruising' | 'decelerating' | 'dwell' | 'boarding';
  dwellTimer: number;
  passengerCount: number;
  capacity: number;
  carsCount: number;
}

export interface PassengerFlow {
  stationId: string;
  timeOfDay: number;
  arrivalRate: number;
  departureRate: number;
}

export interface ODEntry {
  originId: string;
  destinationId: string;
  count: number;
  timeOfDay: number;
}

export interface ODMatrix {
  [originId: string]: {
    [destinationId: string]: number;
  };
}

export interface TimeControl {
  isRunning: boolean;
  speedMultiplier: number;
  currentTime: number;
  dayStart: number;
  dayEnd: number;
}

export interface SimulationStats {
  sectionFlows: { [sectionId: string]: number };
  stationLoadRates: { [stationId: string]: number };
  transferVolumes: { [stationId: string]: number };
  peakHourFactor: number;
  totalPassengersServed: number;
  averageLoadRate: number;
}

export interface ScenarioConfig {
  id: string;
  name: string;
  headway: number;
  trainCapacity: number;
  description: string;
}

export interface SimulationState {
  lines: MetroLine[];
  trains: Train[];
  timeControl: TimeControl;
  stats: SimulationStats;
  odMatrix: ODMatrix;
  scenarios: ScenarioConfig[];
  activeScenarioId: string;
  is3DView: boolean;
}

export type SectionKey = `${string}-${string}`;

export interface StationPassengerData {
  waiting: number;
  alighting: number;
  boarding: number;
}

export interface CrowdLevel {
  level: 'low' | 'medium' | 'high' | 'severe';
  ratio: number;
  color: string;
}
