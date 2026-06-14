import type { SimulationStats, Train, MetroLine, SectionKey } from './types';

export function calculateSectionFlow(
  trains: Train[],
  line: MetroLine,
  sectionIndex: number
): number {
  let totalPassengers = 0;
  
  for (const train of trains) {
    if (train.lineId !== line.id) continue;
    
    const currentSection = Math.floor(train.position / 100);
    
    if (train.direction === 1 && currentSection === sectionIndex) {
      totalPassengers += train.passengerCount;
    } else if (train.direction === -1 && currentSection === sectionIndex - 1) {
      totalPassengers += train.passengerCount;
    }
  }
  
  return totalPassengers;
}

export function calculatePeakHourFactor(
  hourlyVolumes: number[]
): number {
  if (hourlyVolumes.length === 0) return 0;
  
  const peakHour = Math.max(...hourlyVolumes);
  const total = hourlyVolumes.reduce((sum, v) => sum + v, 0);
  const avgHour = total / hourlyVolumes.length;
  
  return peakHour / avgHour || 0;
}

export function calculateLoadRate(
  passengerCount: number,
  capacity: number
): number {
  if (capacity === 0) return 0;
  return passengerCount / capacity;
}

export function getLoadRateColor(loadRate: number): string {
  if (loadRate < 0.4) return '#22c55e';
  if (loadRate < 0.7) return '#eab308';
  if (loadRate < 0.9) return '#f97316';
  return '#ef4444';
}

export function calculateLineAverageLoad(trains: Train[], lineId: string): number {
  const lineTrains = trains.filter((t) => t.lineId === lineId);
  if (lineTrains.length === 0) return 0;
  
  const totalLoad = lineTrains.reduce(
    (sum, train) => sum + train.passengerCount / train.capacity,
    0
  );
  
  return totalLoad / lineTrains.length;
}

export function getBusiestSection(
  stats: SimulationStats
): { sectionId: string; flow: number } {
  let maxFlow = 0;
  let maxSection = '';
  
  for (const [sectionId, flow] of Object.entries(stats.sectionFlows)) {
    if (flow > maxFlow) {
      maxFlow = flow;
      maxSection = sectionId;
    }
  }
  
  return { sectionId: maxSection, flow: maxFlow };
}

export function getMostCrowdedStation(
  stats: SimulationStats
): { stationId: string; loadRate: number } {
  let maxLoad = 0;
  let maxStation = '';
  
  for (const [stationId, loadRate] of Object.entries(stats.stationLoadRates)) {
    if (loadRate > maxLoad) {
      maxLoad = loadRate;
      maxStation = stationId;
    }
  }
  
  return { stationId: maxStation, loadRate: maxLoad };
}

export function generateHourlyDistribution(
  baseVolume: number,
  hours: number = 24
): number[] {
  const distribution: number[] = [];
  
  for (let i = 0; i < hours; i++) {
    let factor = 0.2;
    
    if (i >= 6 && i < 9) {
      factor = 0.5 + 0.5 * Math.sin(((i - 6) / 3) * Math.PI);
    } else if (i >= 9 && i < 12) {
      factor = 0.4 + 0.2 * Math.sin(((i - 9) / 3) * Math.PI);
    } else if (i >= 12 && i < 14) {
      factor = 0.35 + 0.15 * Math.sin(((i - 12) / 2) * Math.PI);
    } else if (i >= 17 && i < 20) {
      factor = 0.4 + 0.6 * Math.sin(((i - 17) / 3) * Math.PI);
    } else if (i >= 20 && i < 23) {
      factor = 0.3 - 0.2 * ((i - 20) / 3);
    }
    
    distribution.push(Math.floor(baseVolume * factor));
  }
  
  return distribution;
}

export function compareScenarios(
  scenarioA: SimulationStats,
  scenarioB: SimulationStats
): {
  sectionFlowChange: { [sectionId: string]: number };
  loadRateChange: { [stationId: string]: number };
  totalPassengersChange: number;
  averageLoadChange: number;
} {
  const sectionFlowChange: { [sectionId: string]: number } = {};
  const loadRateChange: { [stationId: string]: number } = {};
  
  const allSections = new Set([
    ...Object.keys(scenarioA.sectionFlows),
    ...Object.keys(scenarioB.sectionFlows),
  ]);
  
  for (const section of allSections) {
    const flowA = scenarioA.sectionFlows[section] || 0;
    const flowB = scenarioB.sectionFlows[section] || 0;
    sectionFlowChange[section] = flowB - flowA;
  }
  
  const allStations = new Set([
    ...Object.keys(scenarioA.stationLoadRates),
    ...Object.keys(scenarioB.stationLoadRates),
  ]);
  
  for (const station of allStations) {
    const rateA = scenarioA.stationLoadRates[station] || 0;
    const rateB = scenarioB.stationLoadRates[station] || 0;
    loadRateChange[station] = rateB - rateA;
  }
  
  return {
    sectionFlowChange,
    loadRateChange,
    totalPassengersChange:
      scenarioB.totalPassengersServed - scenarioA.totalPassengersServed,
    averageLoadChange: scenarioB.averageLoadRate - scenarioA.averageLoadRate,
  };
}
