import { Train, MapPin, Gauge, Users, Clock } from 'lucide-react';
import { useSimulationStore } from '@/stores/useSimulationStore';
import { getCrowdLevel } from '@/simulation/data';

export default function TrainInfoPanel() {
  const { trains, lines, selectedTrainId, selectTrain } = useSimulationStore();

  const selectedTrain = trains.find((t) => t.id === selectedTrainId);
  const selectedLine = selectedTrain
    ? lines.find((l) => l.id === selectedTrain.lineId)
    : null;

  const trainList = trains.slice(0, 10);

  const stateLabels: Record<string, string> = {
    idle: '待车',
    accelerating: '加速中',
    cruising: '匀速行驶',
    decelerating: '减速中',
    dwell: '停靠',
    boarding: '上下客',
  };

  if (selectedTrain && selectedLine) {
    const crowd = getCrowdLevel(selectedTrain.passengerCount / selectedTrain.capacity);
    const currentStation = selectedLine.stations[selectedTrain.currentStationIndex];
    const nextStation = selectedLine.stations[selectedTrain.nextStationIndex];

    return (
      <div className="bg-gray-800/90 backdrop-blur-sm rounded-xl p-4 shadow-xl border border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Train className="w-5 h-5 text-blue-400" />
            <span className="text-white font-medium">列车详情</span>
          </div>
          <button
            onClick={() => selectTrain(null)}
            className="text-gray-400 hover:text-white text-sm"
          >
            返回列表
          </button>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: selectedLine.color + '30' }}
            >
              <Train className="w-5 h-5" style={{ color: selectedLine.color }} />
            </div>
            <div>
              <div className="text-white font-medium">{selectedTrain.id}</div>
              <div className="text-gray-400 text-sm">{selectedLine.name}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="bg-gray-700/50 rounded-lg p-2">
              <div className="flex items-center gap-1 text-gray-400 text-xs mb-1">
                <Users className="w-3 h-3" />
                <span>乘客数</span>
              </div>
              <div className="text-white font-medium">
                {selectedTrain.passengerCount} / {selectedTrain.capacity}
              </div>
            </div>
            <div className="bg-gray-700/50 rounded-lg p-2">
              <div className="flex items-center gap-1 text-gray-400 text-xs mb-1">
                <Gauge className="w-3 h-3" />
                <span>速度</span>
              </div>
              <div className="text-white font-medium">
                {selectedTrain.speed.toFixed(1)} m/s
              </div>
            </div>
          </div>

          <div className="bg-gray-700/50 rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-400 text-sm">拥挤度</span>
              <span
                className="text-xs font-medium px-2 py-0.5 rounded"
                style={{ backgroundColor: crowd.color + '30', color: crowd.color }}
              >
                {crowd.level === 'low' ? '舒适' :
                 crowd.level === 'medium' ? '适中' :
                 crowd.level === 'high' ? '拥挤' : '严重拥挤'}
              </span>
            </div>
            <div className="relative h-2 bg-gray-600 rounded-full overflow-hidden">
              <div
                className="absolute h-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, (selectedTrain.passengerCount / selectedTrain.capacity) * 100)}%`,
                  backgroundColor: crowd.color,
                }}
              />
            </div>
          </div>

          <div className="bg-gray-700/50 rounded-lg p-3">
            <div className="flex items-center gap-2 text-gray-400 text-sm mb-2">
              <MapPin className="w-4 h-4" />
              <span>运行状态</span>
            </div>
            <div className="text-white text-sm mb-2">
              {stateLabels[selectedTrain.state]}
            </div>
            {currentStation && nextStation && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-gray-300">{currentStation.name}</span>
                <div className="flex-1 h-0.5 bg-gray-600 relative">
                  <div
                    className="absolute h-full bg-blue-500 transition-all"
                    style={{ width: '50%' }}
                  />
                </div>
                <span className="text-gray-300">{nextStation.name}</span>
              </div>
            )}
          </div>

          <div className="bg-gray-700/50 rounded-lg p-3">
            <div className="flex items-center gap-2 text-gray-400 text-sm mb-1">
              <Clock className="w-4 h-4" />
              <span>编组信息</span>
            </div>
            <div className="text-white text-sm">
              {selectedTrain.carsCount} 节编组
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800/90 backdrop-blur-sm rounded-xl p-4 shadow-xl border border-gray-700">
      <div className="flex items-center gap-2 mb-4">
        <Train className="w-5 h-5 text-blue-400" />
        <span className="text-white font-medium">列车列表</span>
        <span className="text-gray-500 text-sm">({trains.length}列)</span>
      </div>

      <div className="space-y-1 max-h-64 overflow-y-auto">
        {trainList.map((train) => {
          const line = lines.find((l) => l.id === train.lineId);
          const crowd = getCrowdLevel(train.passengerCount / train.capacity);
          
          return (
            <div
              key={train.id}
              onClick={() => selectTrain(train.id)}
              className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-700/50 cursor-pointer transition-colors"
            >
              <div
                className="w-2 h-8 rounded-full"
                style={{ backgroundColor: line?.color || '#666' }}
              />
              <div className="flex-1 min-w-0">
                <div className="text-white text-sm truncate">{train.id}</div>
                <div className="text-gray-500 text-xs">
                  {line?.name} · {stateLabels[train.state]}
                </div>
              </div>
              <div className="text-right">
                <div className="text-white text-sm">{train.passengerCount}</div>
                <div
                  className="text-xs"
                  style={{ color: crowd.color }}
                >
                  {((train.passengerCount / train.capacity) * 100).toFixed(0)}%
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
