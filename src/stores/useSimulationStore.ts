import { create } from 'zustand';
import type {
  MetroLine,
  Train,
  TimeControl,
  SimulationStats,
  ODMatrix,
  ScenarioConfig,
} from '../simulation/types';
import {
  createDefaultLines,
  createInitialTrains,
  createDefaultODMatrix,
  createDefaultScenarios,
} from '../simulation/data';
import { SimulationEngine } from '../simulation/engine';

interface SimulationStore {
  lines: MetroLine[];
  trains: Train[];
  timeControl: TimeControl;
  stats: SimulationStats;
  odMatrix: ODMatrix;
  scenarios: ScenarioConfig[];
  activeScenarioId: string;
  is3DView: boolean;
  engine: SimulationEngine | null;
  selectedStationId: string | null;
  selectedTrainId: string | null;
  comparisonStats: SimulationStats | null;

  initEngine: () => void;
  updateSimulation: (delta: number) => void;
  togglePlay: () => void;
  setSpeed: (speed: number) => void;
  jumpToTime: (timeSeconds: number) => void;
  resetSimulation: () => void;
  setActiveScenario: (scenarioId: string) => void;
  toggleView: () => void;
  selectStation: (stationId: string | null) => void;
  selectTrain: (trainId: string | null) => void;
  loadODMatrix: (matrix: ODMatrix) => void;
  setComparisonStats: (stats: SimulationStats | null) => void;
}

const defaultTimeControl: TimeControl = {
  isRunning: false,
  speedMultiplier: 60,
  currentTime: 6 * 3600,
  dayStart: 5 * 3600,
  dayEnd: 23 * 3600,
};

const defaultStats: SimulationStats = {
  sectionFlows: {},
  stationLoadRates: {},
  transferVolumes: {},
  peakHourFactor: 0,
  totalPassengersServed: 0,
  averageLoadRate: 0,
};

export const useSimulationStore = create<SimulationStore>((set, get) => ({
  lines: [],
  trains: [],
  timeControl: defaultTimeControl,
  stats: defaultStats,
  odMatrix: {},
  scenarios: [],
  activeScenarioId: 'baseline',
  is3DView: true,
  engine: null,
  selectedStationId: null,
  selectedTrainId: null,
  comparisonStats: null,

  initEngine: () => {
    const lines = createDefaultLines();
    const scenarios = createDefaultScenarios();
    const activeScenario = scenarios.find((s) => s.id === 'baseline') || scenarios[0];
    const trains = createInitialTrains(lines, activeScenario.headway, activeScenario.trainCapacity);
    const odMatrix = createDefaultODMatrix(lines);
    const timeControl = { ...defaultTimeControl };

    const engine = new SimulationEngine(lines, trains, timeControl, odMatrix);

    set({
      lines,
      trains,
      timeControl,
      odMatrix,
      scenarios,
      activeScenarioId: activeScenario.id,
      engine,
      stats: engine.getStats(),
    });
  },

  updateSimulation: (delta: number) => {
    const { engine } = get();
    if (!engine) return;

    engine.update(delta);

    set({
      trains: engine.getTrains(),
      timeControl: engine.getTimeControl(),
      stats: engine.getStats(),
    });
  },

  togglePlay: () => {
    const { engine, timeControl } = get();
    if (!engine) return;

    const newIsRunning = !timeControl.isRunning;
    engine.setTimeControl({ isRunning: newIsRunning });
    set({ timeControl: engine.getTimeControl() });
  },

  setSpeed: (speed: number) => {
    const { engine } = get();
    if (!engine) return;

    engine.setTimeControl({ speedMultiplier: speed });
    set({ timeControl: engine.getTimeControl() });
  },

  jumpToTime: (timeSeconds: number) => {
    const { engine } = get();
    if (!engine) return;

    engine.jumpToTime(timeSeconds);
    set({
      timeControl: engine.getTimeControl(),
      stats: engine.getStats(),
    });
  },

  resetSimulation: () => {
    const { engine } = get();
    if (!engine) return;

    engine.reset();
    engine.setTimeControl({ isRunning: false });
    set({
      timeControl: engine.getTimeControl(),
      stats: engine.getStats(),
      trains: engine.getTrains(),
    });
  },

  setActiveScenario: (scenarioId: string) => {
    const { engine, lines, scenarios, odMatrix } = get();
    const scenario = scenarios.find((s) => s.id === scenarioId);
    if (!scenario || !engine) return;

    const newTrains = createInitialTrains(lines, scenario.headway, scenario.trainCapacity);
    
    const newEngine = new SimulationEngine(lines, newTrains, { ...defaultTimeControl }, odMatrix);

    set({
      activeScenarioId: scenarioId,
      trains: newTrains,
      engine: newEngine,
      timeControl: { ...defaultTimeControl },
      stats: newEngine.getStats(),
    });
  },

  toggleView: () => {
    set((state) => ({ is3DView: !state.is3DView }));
  },

  selectStation: (stationId: string | null) => {
    set({ selectedStationId: stationId });
  },

  selectTrain: (trainId: string | null) => {
    set({ selectedTrainId: trainId });
  },

  loadODMatrix: (matrix: ODMatrix) => {
    set({ odMatrix: matrix });
  },

  setComparisonStats: (stats: SimulationStats | null) => {
    set({ comparisonStats: stats });
  },
}));
