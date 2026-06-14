import type { Train, MetroLine, Station, TimeControl, SimulationStats, ODMatrix } from './types';
import { STATION_SPACING, getTimeOfDayFactor } from './data';

export class SimulationEngine {
  private lines: MetroLine[];
  private trains: Train[];
  private timeControl: TimeControl;
  private odMatrix: ODMatrix;
  private stats: SimulationStats;
  private stationWaitingPassengers: Map<string, number>;
  private sectionFlowAccumulator: Map<string, number>;
  private stationArrivalAccumulator: Map<string, number>;
  private transferAccumulator: Map<string, number>;
  private totalPassengersServed: number;
  private lastUpdateTime: number;

  constructor(
    lines: MetroLine[],
    trains: Train[],
    timeControl: TimeControl,
    odMatrix: ODMatrix
  ) {
    this.lines = lines;
    this.trains = trains;
    this.timeControl = timeControl;
    this.odMatrix = odMatrix;
    this.stationWaitingPassengers = new Map();
    this.sectionFlowAccumulator = new Map();
    this.stationArrivalAccumulator = new Map();
    this.transferAccumulator = new Map();
    this.totalPassengersServed = 0;
    this.lastUpdateTime = timeControl.currentTime;
    this.stats = this.initializeStats();
    this.initializeStationPassengers();
  }

  private initializeStats(): SimulationStats {
    const sectionFlows: { [key: string]: number } = {};
    const stationLoadRates: { [key: string]: number } = {};
    const transferVolumes: { [key: string]: number } = {};

    for (const line of this.lines) {
      for (let i = 0; i < line.stations.length - 1; i++) {
        const key = `${line.stations[i].id}-${line.stations[i + 1].id}`;
        sectionFlows[key] = 0;
      }
      for (const station of line.stations) {
        stationLoadRates[station.id] = 0;
        if (station.isTransfer) {
          transferVolumes[station.id] = 0;
        }
      }
    }

    return {
      sectionFlows,
      stationLoadRates,
      transferVolumes,
      peakHourFactor: 0,
      totalPassengersServed: 0,
      averageLoadRate: 0,
    };
  }

  private initializeStationPassengers(): void {
    for (const line of this.lines) {
      for (const station of line.stations) {
        this.stationWaitingPassengers.set(station.id, Math.floor(20 + Math.random() * 30));
      }
    }
  }

  update(deltaRealSeconds: number): void {
    if (!this.timeControl.isRunning) return;

    const simDeltaSeconds = deltaRealSeconds * this.timeControl.speedMultiplier;
    const newTime = this.timeControl.currentTime + simDeltaSeconds;

    if (newTime >= this.timeControl.dayEnd) {
      this.timeControl.currentTime = this.timeControl.dayStart;
    } else {
      this.timeControl.currentTime = newTime;
    }

    for (const train of this.trains) {
      this.updateTrain(train, simDeltaSeconds);
    }

    this.updatePassengerArrivals(simDeltaSeconds);
    this.updateStats(simDeltaSeconds);
    this.lastUpdateTime = this.timeControl.currentTime;
  }

  private updateTrain(train: Train, deltaSeconds: number): void {
    const line = this.lines.find(l => l.id === train.lineId);
    if (!line) return;

    const currentStation = line.stations[train.currentStationIndex];
    const nextStation = line.stations[train.nextStationIndex];

    if (!nextStation) return;

    const distToNext = Math.abs(train.position - nextStation.index * STATION_SPACING);
    const brakingDistance = (train.speed * train.speed) / (2 * train.deceleration);

    switch (train.state) {
      case 'idle':
      case 'accelerating':
        if (train.speed < train.maxSpeed) {
          train.speed = Math.min(train.maxSpeed, train.speed + train.acceleration * deltaSeconds);
          train.state = 'accelerating';
        } else {
          train.state = 'cruising';
        }
        
        if (distToNext <= brakingDistance + 5 && train.speed > 5) {
          train.state = 'decelerating';
        }
        break;

      case 'cruising':
        if (distToNext <= brakingDistance) {
          train.state = 'decelerating';
        }
        break;

      case 'decelerating':
        if (train.speed > 0) {
          train.speed = Math.max(0, train.speed - train.deceleration * deltaSeconds);
        }
        
        if (distToNext < 2 && train.speed < 1) {
          train.position = nextStation.index * STATION_SPACING;
          train.speed = 0;
          train.state = 'dwell';
          train.dwellTimer = currentStation.dwellTime;
          this.handleTrainArrival(train, nextStation);
        }
        break;

      case 'dwell':
      case 'boarding':
        train.dwellTimer -= deltaSeconds;
        if (train.state === 'dwell') {
          train.state = 'boarding';
          this.handlePassengerExchange(train, nextStation);
        }
        
        if (train.dwellTimer <= 0) {
          train.currentStationIndex = train.nextStationIndex;
          
          if (train.direction === 1) {
            if (train.nextStationIndex >= line.stations.length - 1) {
              train.direction = -1;
              train.nextStationIndex = line.stations.length - 2;
            } else {
              train.nextStationIndex++;
            }
          } else {
            if (train.nextStationIndex <= 0) {
              train.direction = 1;
              train.nextStationIndex = 1;
            } else {
              train.nextStationIndex--;
            }
          }
          
          train.state = 'accelerating';
        }
        return;
    }

    const moveDistance = train.speed * deltaSeconds * train.direction;
    train.position += moveDistance;

    train.position = Math.max(0, Math.min(line.totalLength, train.position));
  }

  private handleTrainArrival(train: Train, station: Station): void {
    const sectionKey = this.getSectionKey(train, station);
    if (sectionKey) {
      const current = this.sectionFlowAccumulator.get(sectionKey) || 0;
      this.sectionFlowAccumulator.set(sectionKey, current + train.passengerCount);
    }
  }

  private getSectionKey(train: Train, station: Station): string | null {
    const line = this.lines.find(l => l.id === train.lineId);
    if (!line) return null;

    const prevIdx = train.currentStationIndex;
    if (prevIdx < 0 || prevIdx >= line.stations.length) return null;

    const prevStation = line.stations[prevIdx];
    if (train.direction === 1) {
      return `${prevStation.id}-${station.id}`;
    } else {
      return `${station.id}-${prevStation.id}`;
    }
  }

  private handlePassengerExchange(train: Train, station: Station): void {
    const timeFactor = getTimeOfDayFactor(this.timeControl.currentTime);
    const alightingRatio = 0.2 + 0.3 * Math.random();
    const alightingCount = Math.floor(train.passengerCount * alightingRatio);
    
    train.passengerCount = Math.max(0, train.passengerCount - alightingCount);

    const waiting = this.stationWaitingPassengers.get(station.id) || 0;
    const availableCapacity = train.capacity - train.passengerCount;
    const boardingCount = Math.min(waiting, availableCapacity, Math.floor(availableCapacity * 0.8));
    
    train.passengerCount += boardingCount;
    this.stationWaitingPassengers.set(station.id, Math.max(0, waiting - boardingCount));
    
    this.totalPassengersServed += boardingCount;

    const stationArrivals = this.stationArrivalAccumulator.get(station.id) || 0;
    this.stationArrivalAccumulator.set(station.id, stationArrivals + alightingCount);

    if (station.isTransfer) {
      const transferCount = Math.floor(alightingCount * (0.3 + Math.random() * 0.3));
      const currentTransfer = this.transferAccumulator.get(station.id) || 0;
      this.transferAccumulator.set(station.id, currentTransfer + transferCount);
      
      const otherLineWaiting = this.stationWaitingPassengers.get(station.id) || 0;
      this.stationWaitingPassengers.set(station.id, otherLineWaiting + transferCount);
    }
  }

  private updatePassengerArrivals(deltaSeconds: number): void {
    const timeFactor = getTimeOfDayFactor(this.timeControl.currentTime);
    
    for (const line of this.lines) {
      for (const station of line.stations) {
        const baseRate = station.isTransfer ? 1.5 : (0.5 + station.index * 0.05);
        const arrivalRate = baseRate * timeFactor;
        const newPassengers = Math.floor(arrivalRate * deltaSeconds * 0.1 * (0.8 + Math.random() * 0.4));
        
        const current = this.stationWaitingPassengers.get(station.id) || 0;
        this.stationWaitingPassengers.set(station.id, current + newPassengers);
      }
    }
  }

  private updateStats(deltaSeconds: number): void {
    const sectionFlows: { [key: string]: number } = {};
    const stationLoadRates: { [key: string]: number } = {};
    const transferVolumes: { [key: string]: number } = {};

    for (const line of this.lines) {
      for (let i = 0; i < line.stations.length - 1; i++) {
        const key = `${line.stations[i].id}-${line.stations[i + 1].id}`;
        const accumulated = this.sectionFlowAccumulator.get(key) || 0;
        sectionFlows[key] = Math.floor(accumulated / Math.max(1, (this.timeControl.currentTime - this.timeControl.dayStart) / 3600));
      }

      for (const station of line.stations) {
        stationLoadRates[station.id] = 0;
        if (station.isTransfer) {
          transferVolumes[station.id] = Math.floor(this.transferAccumulator.get(station.id) || 0);
        }
      }
    }

    let totalLoad = 0;
    let trainCount = 0;
    for (const train of this.trains) {
      totalLoad += train.passengerCount / train.capacity;
      trainCount++;
    }
    const avgLoad = trainCount > 0 ? totalLoad / trainCount : 0;

    this.stats = {
      sectionFlows,
      stationLoadRates,
      transferVolumes,
      peakHourFactor: getTimeOfDayFactor(this.timeControl.currentTime),
      totalPassengersServed: this.totalPassengersServed,
      averageLoadRate: avgLoad,
    };
  }

  getTrains(): Train[] {
    return this.trains;
  }

  getLines(): MetroLine[] {
    return this.lines;
  }

  getTimeControl(): TimeControl {
    return this.timeControl;
  }

  getStats(): SimulationStats {
    return this.stats;
  }

  getStationWaiting(stationId: string): number {
    return this.stationWaitingPassengers.get(stationId) || 0;
  }

  setTimeControl(timeControl: Partial<TimeControl>): void {
    Object.assign(this.timeControl, timeControl);
  }

  jumpToTime(timeSeconds: number): void {
    this.timeControl.currentTime = timeSeconds;
    this.sectionFlowAccumulator.clear();
    this.stationArrivalAccumulator.clear();
    this.transferAccumulator.clear();
    this.totalPassengersServed = 0;
  }

  reset(): void {
    this.timeControl.currentTime = this.timeControl.dayStart;
    this.sectionFlowAccumulator.clear();
    this.stationArrivalAccumulator.clear();
    this.transferAccumulator.clear();
    this.totalPassengersServed = 0;
    this.initializeStationPassengers();
  }
}
