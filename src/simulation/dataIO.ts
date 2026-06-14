import type { ODEntry, MetroLine, Station, ODMatrix } from './types';

export function exportToCSV(data: ODEntry[]): string {
  const headers = ['originId', 'destinationId', 'count', 'timeOfDay'];
  const rows = data.map((entry) => [
    entry.originId,
    entry.destinationId,
    entry.count,
    entry.timeOfDay,
  ]);

  const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
  return csvContent;
}

export function parseODCSV(csvText: string): ODEntry[] {
  const lines = csvText.trim().split('\n');
  const headers = lines[0].split(',');
  
  const originIdx = headers.findIndex((h) => h.toLowerCase().includes('origin') || h.toLowerCase().includes('from'));
  const destIdx = headers.findIndex((h) => h.toLowerCase().includes('destination') || h.toLowerCase().includes('to'));
  const countIdx = headers.findIndex((h) => h.toLowerCase().includes('count') || h.toLowerCase().includes('passenger'));
  const timeIdx = headers.findIndex((h) => h.toLowerCase().includes('time'));

  const entries: ODEntry[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',');
    if (values.length >= 3) {
      entries.push({
        originId: values[originIdx >= 0 ? originIdx : 0],
        destinationId: values[destIdx >= 0 ? destIdx : 1],
        count: parseInt(values[countIdx >= 0 ? countIdx : 2], 10) || 0,
        timeOfDay: timeIdx >= 0 ? parseFloat(values[timeIdx]) : 0,
      });
    }
  }

  return entries;
}

export function entriesToODMatrix(entries: ODEntry[]): ODMatrix {
  const matrix: ODMatrix = {};

  for (const entry of entries) {
    if (!matrix[entry.originId]) {
      matrix[entry.originId] = {};
    }
    matrix[entry.originId][entry.destinationId] = entry.count;
  }

  return matrix;
}

export function downloadCSV(content: string, filename: string): void {
  const blob = new Blob(['\ufeff' + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      resolve(result);
    };
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

export function exportSimulationResults(stats: {
  sectionFlows: { [sectionId: string]: number };
  stationLoadRates: { [stationId: string]: number };
  transferVolumes: { [stationId: string]: number };
  totalPassengersServed: number;
  averageLoadRate: number;
}, lines: MetroLine[]): string {
  let csv = 'type,id,value\n';

  for (const [sectionId, flow] of Object.entries(stats.sectionFlows)) {
    csv += `section,${sectionId},${flow}\n`;
  }

  for (const [stationId, rate] of Object.entries(stats.stationLoadRates)) {
    csv += `station_load,${stationId},${rate}\n`;
  }

  for (const [stationId, volume] of Object.entries(stats.transferVolumes)) {
    csv += `transfer,${stationId},${volume}\n`;
  }

  csv += `summary,total_passengers,${stats.totalPassengersServed}\n`;
  csv += `summary,average_load_rate,${stats.averageLoadRate.toFixed(3)}\n`;

  return csv;
}

export function generateStationPassengerCSV(stations: Station[]): string {
  let csv = 'stationId,name,x,y,z,isTransfer,dwellTime\n';
  for (const station of stations) {
    csv += `${station.id},${station.name},${station.position.x},${station.position.y},${station.position.z},${station.isTransfer},${station.dwellTime}\n`;
  }
  return csv;
}
