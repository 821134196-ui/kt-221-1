import { Users, TrendingUp, Train, ArrowRightLeft, BarChart3, Gauge } from 'lucide-react';
import { useSimulationStore } from '@/stores/useSimulationStore';
import { getCrowdLevel } from '@/simulation/data';
import { getBusiestSection } from '@/simulation/statistics';

export default function StatsPanel() {
  const { stats, trains, lines, selectedStationId, selectStation } = useSimulationStore();

  const busiestSection = getBusiestSection(stats);
  const avgLoadRate = stats.averageLoadRate;
  const crowdLevel = getCrowdLevel(avgLoadRate);

  const totalTrains = trains.length;
  const totalPassengers = trains.reduce((sum, t) => sum + t.passengerCount, 0);

  const lineStats = lines.map((line) => {
    const lineTrains = trains.filter((t) => t.lineId === line.id);
    const avgLoad = lineTrains.length > 0
      ? lineTrains.reduce((sum, t) => sum + t.passengerCount / t.capacity, 0) / lineTrains.length
      : 0;
    return {
      line,
      trainCount: lineTrains.length,
      avgLoad,
      passengerCount: lineTrains.reduce((sum, t) => sum + t.passengerCount, 0),
    };
  });

  const busiestStation = Object.entries(stats.sectionFlows)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const transferStations = lines
    .flatMap((l) => l.stations.filter((s) => s.isTransfer))
    .filter((s, idx, arr) => arr.findIndex((x) => x.id === s.id) === idx);

  return (
    <div className="bg-gray-800/90 backdrop-blur-sm rounded-xl p-4 shadow-xl border border-gray-700">
      <div className="flex items-center gap-2 mb-4">
        <BarChart3 className="w-5 h-5 text-green-400" />
        <span className="text-white font-medium">运行统计</span>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-gray-700/50 rounded-lg p-3">
          <div className="flex items-center gap-2 text-gray-400 text-sm mb-1">
            <Users className="w-4 h-4" />
            <span>在线列车</span>
          </div>
          <div className="text-2xl font-bold text-white">{totalTrains}</div>
        </div>
        <div className="bg-gray-700/50 rounded-lg p-3">
          <div className="flex items-center gap-2 text-gray-400 text-sm mb-1">
            <Train className="w-4 h-4" />
            <span>总乘客数</span>
          </div>
          <div className="text-2xl font-bold text-white">
            {totalPassengers.toLocaleString()}
          </div>
        </div>
      </div>

      <div className="bg-gray-700/50 rounded-lg p-3 mb-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 text-gray-400 text-sm">
            <Gauge className="w-4 h-4" />
            <span>平均满载率</span>
          </div>
          <span
            className="text-sm font-medium px-2 py-0.5 rounded"
            style={{ backgroundColor: crowdLevel.color + '30', color: crowdLevel.color }}
          >
            {crowdLevel.level === 'low' ? '舒适' :
             crowdLevel.level === 'medium' ? '适中' :
             crowdLevel.level === 'high' ? '拥挤' : '严重拥挤'}
          </span>
        </div>
        <div className="relative h-3 bg-gray-600 rounded-full overflow-hidden">
          <div
            className="absolute h-full transition-all duration-300 rounded-full"
            style={{
              width: `${Math.min(100, avgLoadRate * 100)}%`,
              backgroundColor: crowdLevel.color,
            }}
          />
        </div>
        <div className="text-right text-sm text-gray-400 mt-1">
          {(avgLoadRate * 100).toFixed(1)}%
        </div>
      </div>

      <div className="mb-4">
        <div className="flex items-center gap-2 text-gray-400 text-sm mb-2">
          <TrendingUp className="w-4 h-4" />
          <span>各线路状态</span>
        </div>
        <div className="space-y-2">
          {lineStats.map(({ line, trainCount, avgLoad, passengerCount }) => {
            const lineCrowd = getCrowdLevel(avgLoad);
            return (
              <div key={line.id} className="bg-gray-700/30 rounded-lg p-2">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: line.color }}
                    />
                    <span className="text-white text-sm">{line.name}</span>
                  </div>
                  <span className="text-gray-400 text-xs">{trainCount} 列</span>
                </div>
                <div className="relative h-1.5 bg-gray-600 rounded-full overflow-hidden">
                  <div
                    className="absolute h-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, avgLoad * 100)}%`,
                      backgroundColor: lineCrowd.color,
                    }}
                  />
                </div>
                <div className="text-right text-xs text-gray-500 mt-1">
                  {(avgLoad * 100).toFixed(0)}% · {passengerCount}人
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <div className="flex items-center gap-2 text-gray-400 text-sm mb-2">
          <ArrowRightLeft className="w-4 h-4" />
          <span>繁忙区间 TOP5</span>
        </div>
        <div className="space-y-1 max-h-40 overflow-y-auto">
          {busiestStation.map(([sectionId, flow], index) => {
            const parts = sectionId.split('-');
            const station1 = lines.flatMap((l) => l.stations).find((s) => s.id === parts[0]);
            const station2 = lines.flatMap((l) => l.stations).find((s) => s.id === parts.slice(1).join('-'));
            const name = station1 && station2
              ? `${station1.name} → ${station2.name}`
              : sectionId;
            
            return (
              <div
                key={sectionId}
                className="flex items-center justify-between text-sm py-1 px-2 hover:bg-gray-700/30 rounded cursor-pointer"
                onClick={() => {
                }}
              >
                <span className="text-gray-300 truncate flex-1">
                  <span className="text-gray-500 mr-2">{index + 1}.</span>
                  {name}
                </span>
                <span className="text-white font-medium ml-2">{flow}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-gray-700">
        <div className="text-xs text-gray-500">
          <div>累计运送: {stats.totalPassengersServed.toLocaleString()} 人次</div>
          <div>高峰小时系数: {(stats.peakHourFactor * 100).toFixed(0)}%</div>
        </div>
      </div>
    </div>
  );
}
