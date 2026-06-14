import { Play, Pause, RotateCcw, FastForward, Clock, Sunrise, Sunset, Coffee } from 'lucide-react';
import { useSimulationStore } from '@/stores/useSimulationStore';
import { formatTime } from '@/simulation/data';

export default function TimeControlPanel() {
  const {
    timeControl,
    togglePlay,
    setSpeed,
    jumpToTime,
    resetSimulation,
  } = useSimulationStore();

  const speedOptions = [
    { value: 1, label: '1x' },
    { value: 10, label: '10x' },
    { value: 60, label: '60x' },
    { value: 300, label: '300x' },
    { value: 600, label: '600x' },
  ];

  const timePresets = [
    { label: '早高峰', value: 8 * 3600, icon: Sunrise },
    { label: '午间', value: 12 * 3600, icon: Coffee },
    { label: '晚高峰', value: 18 * 3600, icon: Sunset },
  ];

  const handleTimeSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    jumpToTime(time);
  };

  const currentHour = timeControl.currentTime / 3600;
  const progressPercent = ((timeControl.currentTime - timeControl.dayStart) / (timeControl.dayEnd - timeControl.dayStart)) * 100;

  return (
    <div className="bg-gray-800/90 backdrop-blur-sm rounded-xl p-4 shadow-xl border border-gray-700">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-blue-400" />
          <span className="text-white font-medium">时间控制</span>
        </div>
        <div className="text-2xl font-mono text-white">
          {formatTime(timeControl.currentTime)}
        </div>
      </div>

      <div className="mb-4">
        <div className="relative h-2 bg-gray-700 rounded-full overflow-hidden">
          <div
            className="absolute h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-100"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <input
          type="range"
          min={timeControl.dayStart}
          max={timeControl.dayEnd}
          value={timeControl.currentTime}
          onChange={handleTimeSliderChange}
          className="w-full h-2 mt-1 appearance-none bg-transparent cursor-pointer
            [&::-webkit-slider-thumb]:appearance-none
            [&::-webkit-slider-thumb]:w-4
            [&::-webkit-slider-thumb]:h-4
            [&::-webkit-slider-thumb]:rounded-full
            [&::-webkit-slider-thumb]:bg-blue-500
            [&::-webkit-slider-thumb]:cursor-pointer
            [&::-webkit-slider-thumb]:shadow-lg
            [&::-webkit-slider-thumb]:border-2
            [&::-webkit-slider-thumb]:border-white"
        />
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>{formatTime(timeControl.dayStart)}</span>
          <span>{formatTime(timeControl.dayEnd)}</span>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2 mb-4">
        <button
          onClick={resetSimulation}
          className="p-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white transition-colors"
          title="重置"
        >
          <RotateCcw className="w-5 h-5" />
        </button>
        <button
          onClick={togglePlay}
          className={`p-3 rounded-xl text-white transition-all ${
            timeControl.isRunning
              ? 'bg-orange-500 hover:bg-orange-600'
              : 'bg-green-500 hover:bg-green-600'
          }`}
          title={timeControl.isRunning ? '暂停' : '播放'}
        >
          {timeControl.isRunning ? (
            <Pause className="w-6 h-6" />
          ) : (
            <Play className="w-6 h-6" />
          )}
        </button>
        <div className="flex items-center gap-1 ml-2">
          <FastForward className="w-4 h-4 text-gray-400" />
          <select
            value={timeControl.speedMultiplier}
            onChange={(e) => setSpeed(parseFloat(e.target.value))}
            className="bg-gray-700 text-white px-2 py-1.5 rounded-lg text-sm border border-gray-600 focus:outline-none focus:border-blue-500"
          >
            {speedOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {timePresets.map((preset) => {
          const Icon = preset.icon;
          const isActive = Math.abs(currentHour - preset.value / 3600) < 0.5;
          return (
            <button
              key={preset.label}
              onClick={() => jumpToTime(preset.value)}
              className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700/50 hover:bg-gray-700 text-gray-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-xs">{preset.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
