import type { MetroLine, Train, ODMatrix, ScenarioConfig, CrowdLevel } from './types';

export const STATION_SPACING = 100;

export function createDefaultLines(): MetroLine[] {
  const line1Stations = [
    { id: 's1', name: '苹果园', position: { x: 0, y: 0, z: 0 }, index: 0, isTransfer: false, dwellTime: 30 },
    { id: 's2', name: '古城', position: { x: 100, y: 0, z: 0 }, index: 1, isTransfer: false, dwellTime: 30 },
    { id: 's3', name: '八角游乐园', position: { x: 200, y: 0, z: 0 }, index: 2, isTransfer: false, dwellTime: 30 },
    { id: 's4', name: '八宝山', position: { x: 300, y: 0, z: 0 }, index: 3, isTransfer: false, dwellTime: 30 },
    { id: 's5', name: '玉泉路', position: { x: 400, y: 0, z: 0 }, index: 4, isTransfer: false, dwellTime: 30 },
    { id: 's6', name: '五棵松', position: { x: 500, y: 0, z: 0 }, index: 5, isTransfer: false, dwellTime: 35 },
    { id: 's7', name: '万寿路', position: { x: 600, y: 0, z: 0 }, index: 6, isTransfer: false, dwellTime: 30 },
    { id: 's8', name: '公主坟', position: { x: 700, y: 0, z: 0 }, index: 7, isTransfer: true, transferLines: ['line2'], dwellTime: 45 },
    { id: 's9', name: '军事博物馆', position: { x: 800, y: 0, z: 0 }, index: 8, isTransfer: false, dwellTime: 35 },
    { id: 's10', name: '木樨地', position: { x: 900, y: 0, z: 0 }, index: 9, isTransfer: false, dwellTime: 30 },
    { id: 's11', name: '南礼士路', position: { x: 1000, y: 0, z: 0 }, index: 10, isTransfer: false, dwellTime: 30 },
    { id: 's12', name: '复兴门', position: { x: 1100, y: 0, z: 0 }, index: 11, isTransfer: true, transferLines: ['line2'], dwellTime: 50 },
    { id: 's13', name: '西单', position: { x: 1200, y: 0, z: 0 }, index: 12, isTransfer: false, dwellTime: 40 },
    { id: 's14', name: '天安门西', position: { x: 1300, y: 0, z: 0 }, index: 13, isTransfer: false, dwellTime: 35 },
    { id: 's15', name: '天安门东', position: { x: 1400, y: 0, z: 0 }, index: 14, isTransfer: false, dwellTime: 35 },
    { id: 's16', name: '王府井', position: { x: 1500, y: 0, z: 0 }, index: 15, isTransfer: false, dwellTime: 40 },
    { id: 's17', name: '东单', position: { x: 1600, y: 0, z: 0 }, index: 16, isTransfer: true, transferLines: ['line2'], dwellTime: 50 },
    { id: 's18', name: '建国门', position: { x: 1700, y: 0, z: 0 }, index: 17, isTransfer: true, transferLines: ['line2'], dwellTime: 45 },
    { id: 's19', name: '永安里', position: { x: 1800, y: 0, z: 0 }, index: 18, isTransfer: false, dwellTime: 35 },
    { id: 's20', name: '国贸', position: { x: 1900, y: 0, z: 0 }, index: 19, isTransfer: false, dwellTime: 40 },
    { id: 's21', name: '大望路', position: { x: 2000, y: 0, z: 0 }, index: 20, isTransfer: false, dwellTime: 35 },
    { id: 's22', name: '四惠', position: { x: 2100, y: 0, z: 0 }, index: 21, isTransfer: false, dwellTime: 30 },
    { id: 's23', name: '四惠东', position: { x: 2200, y: 0, z: 0 }, index: 22, isTransfer: false, dwellTime: 30 },
  ];

  const line2Stations = [
    { id: 't1', name: '西直门', position: { x: 700, y: 0, z: -400 }, index: 0, isTransfer: false, dwellTime: 40 },
    { id: 't2', name: '车公庄', position: { x: 700, y: 0, z: -300 }, index: 1, isTransfer: false, dwellTime: 30 },
    { id: 't3', name: '阜成门', position: { x: 700, y: 0, z: -200 }, index: 2, isTransfer: false, dwellTime: 30 },
    { id: 't4', name: '复兴门', position: { x: 700, y: 0, z: -100 }, index: 3, isTransfer: true, transferLines: ['line1'], dwellTime: 50 },
    { id: 't5', name: '长椿街', position: { x: 700, y: 0, z: 0 }, index: 4, isTransfer: false, dwellTime: 30 },
    { id: 't6', name: '宣武门', position: { x: 700, y: 0, z: 100 }, index: 5, isTransfer: false, dwellTime: 35 },
    { id: 't7', name: '和平门', position: { x: 700, y: 0, z: 200 }, index: 6, isTransfer: false, dwellTime: 30 },
    { id: 't8', name: '前门', position: { x: 700, y: 0, z: 300 }, index: 7, isTransfer: false, dwellTime: 35 },
    { id: 't9', name: '崇文门', position: { x: 700, y: 0, z: 400 }, index: 8, isTransfer: false, dwellTime: 40 },
    { id: 't10', name: '北京站', position: { x: 700, y: 0, z: 500 }, index: 9, isTransfer: false, dwellTime: 45 },
    { id: 't11', name: '建国门', position: { x: 700, y: 0, z: 600 }, index: 10, isTransfer: true, transferLines: ['line1'], dwellTime: 50 },
    { id: 't12', name: '朝阳门', position: { x: 700, y: 0, z: 700 }, index: 11, isTransfer: false, dwellTime: 35 },
    { id: 't13', name: '东四十条', position: { x: 700, y: 0, z: 800 }, index: 12, isTransfer: false, dwellTime: 30 },
    { id: 't14', name: '东直门', position: { x: 700, y: 0, z: 900 }, index: 13, isTransfer: false, dwellTime: 45 },
    { id: 't15', name: '雍和宫', position: { x: 700, y: 0, z: 1000 }, index: 14, isTransfer: false, dwellTime: 35 },
    { id: 't16', name: '安定门', position: { x: 700, y: 0, z: 1100 }, index: 15, isTransfer: false, dwellTime: 30 },
    { id: 't17', name: '鼓楼大街', position: { x: 700, y: 0, z: 1200 }, index: 16, isTransfer: false, dwellTime: 30 },
    { id: 't18', name: '积水潭', position: { x: 700, y: 0, z: 1300 }, index: 17, isTransfer: false, dwellTime: 30 },
  ];

  const line1TotalLength = (line1Stations.length - 1) * STATION_SPACING;
  const line2TotalLength = (line2Stations.length - 1) * STATION_SPACING;

  return [
    {
      id: 'line1',
      name: '1号线',
      color: '#c23a30',
      stations: line1Stations,
      totalLength: line1TotalLength,
    },
    {
      id: 'line2',
      name: '2号线',
      color: '#006098',
      stations: line2Stations,
      totalLength: line2TotalLength,
    },
  ];
}

export function createInitialTrains(lines: MetroLine[], headway: number, capacity: number): Train[] {
  const trains: Train[] = [];
  let trainIdCounter = 0;

  for (const line of lines) {
    const numTrains = Math.max(2, Math.floor(line.totalLength / (headway * 20)));
    
    for (let i = 0; i < numTrains; i++) {
      const position = (i / numTrains) * line.totalLength;
      trains.push({
        id: `train-${trainIdCounter++}`,
        lineId: line.id,
        direction: 1,
        position,
        speed: 0,
        maxSpeed: 30,
        acceleration: 2,
        deceleration: 3,
        currentStationIndex: 0,
        nextStationIndex: 1,
        state: 'idle',
        dwellTimer: 0,
        passengerCount: Math.floor(capacity * 0.3),
        capacity,
        carsCount: 6,
      });
    }

    for (let i = 0; i < numTrains; i++) {
      const position = line.totalLength - (i / numTrains) * line.totalLength;
      trains.push({
        id: `train-${trainIdCounter++}`,
        lineId: line.id,
        direction: -1,
        position,
        speed: 0,
        maxSpeed: 30,
        acceleration: 2,
        deceleration: 3,
        currentStationIndex: line.stations.length - 1,
        nextStationIndex: line.stations.length - 2,
        state: 'idle',
        dwellTimer: 0,
        passengerCount: Math.floor(capacity * 0.3),
        capacity,
        carsCount: 6,
      });
    }
  }

  return trains;
}

export function createDefaultODMatrix(lines: MetroLine[]): ODMatrix {
  const odMatrix: ODMatrix = {};
  const allStations = lines.flatMap(line => line.stations);

  for (const origin of allStations) {
    odMatrix[origin.id] = {};
    for (const dest of allStations) {
      if (origin.id !== dest.id) {
        const distance = Math.abs(origin.index - dest.index);
        const baseFlow = Math.max(10, 100 - distance * 5);
        odMatrix[origin.id][dest.id] = Math.floor(baseFlow * (0.5 + Math.random() * 0.5));
      }
    }
  }

  return odMatrix;
}

export function createDefaultScenarios(): ScenarioConfig[] {
  return [
    { id: 'baseline', name: '基线方案', headway: 180, trainCapacity: 1440, description: '正常发车间隔3分钟' },
    { id: 'peak', name: '高峰方案', headway: 120, trainCapacity: 1440, description: '高峰发车间隔2分钟' },
    { id: 'low', name: '平峰方案', headway: 300, trainCapacity: 1440, description: '平峰发车间隔5分钟' },
    { id: 'high-capacity', name: '扩容方案', headway: 120, trainCapacity: 1920, description: '8节编组+高峰间隔' },
  ];
}

export function getCrowdLevel(loadRatio: number): CrowdLevel {
  if (loadRatio < 0.4) {
    return { level: 'low', ratio: loadRatio, color: '#22c55e' };
  } else if (loadRatio < 0.7) {
    return { level: 'medium', ratio: loadRatio, color: '#eab308' };
  } else if (loadRatio < 0.9) {
    return { level: 'high', ratio: loadRatio, color: '#f97316' };
  } else {
    return { level: 'severe', ratio: loadRatio, color: '#ef4444' };
  }
}

export function formatTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function getTimeOfDayFactor(timeSeconds: number): number {
  const hour = timeSeconds / 3600;
  
  const morningPeak = Math.exp(-Math.pow(hour - 8, 2) / 1.5);
  const eveningPeak = Math.exp(-Math.pow(hour - 18, 2) / 2);
  const midday = 0.3 * Math.exp(-Math.pow(hour - 12.5, 2) / 8);
  
  return Math.min(1.2, 0.15 + morningPeak * 0.8 + eveningPeak * 0.7 + midday * 0.3);
}
