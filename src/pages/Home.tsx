import { useEffect } from 'react';
import { Map, Layers } from 'lucide-react';
import { useSimulationStore } from '@/stores/useSimulationStore';
import MetroScene from '@/components/MetroScene';
import TimeControlPanel from '@/components/TimeControlPanel';
import StatsPanel from '@/components/StatsPanel';
import ScenarioPanel from '@/components/ScenarioPanel';
import TrainInfoPanel from '@/components/TrainInfoPanel';

export default function Home() {
  const { initEngine, is3DView, toggleView, lines } = useSimulationStore();

  useEffect(() => {
    initEngine();
  }, []);

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col">
      <header className="bg-gray-800/80 backdrop-blur-sm border-b border-gray-700 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
            <Map className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold">地铁客流仿真可视化</h1>
            <p className="text-xs text-gray-400">Metro Passenger Flow Simulation 3D</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleView}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-700 hover:bg-gray-600 text-sm transition-colors"
          >
            <Layers className="w-4 h-4" />
            <span>{is3DView ? '3D 视图' : '2D 视图'}</span>
          </button>
          
          <div className="text-sm text-gray-400 ml-4">
            {lines.length} 条线路 · {lines.reduce((sum, l) => sum + l.stations.length, 0)} 座车站
          </div>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        <aside className="w-72 bg-gray-800/50 border-r border-gray-700 p-4 space-y-4 overflow-y-auto">
          <TimeControlPanel />
          <ScenarioPanel />
        </aside>

        <div className="flex-1 relative">
          <MetroScene />

          <div className="absolute bottom-4 left-4 right-4 flex justify-center">
            <div className="bg-gray-800/80 backdrop-blur-sm rounded-lg px-4 py-2 flex items-center gap-6 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-green-500" />
                <span className="text-gray-300">舒适 ({'<'}40%)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-yellow-500" />
                <span className="text-gray-300">适中 (40-70%)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-orange-500" />
                <span className="text-gray-300">拥挤 (70-90%)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500" />
                <span className="text-gray-300">严重 ({'>'}90%)</span>
              </div>
            </div>
          </div>
        </div>

        <aside className="w-80 bg-gray-800/50 border-l border-gray-700 p-4 space-y-4 overflow-y-auto">
          <StatsPanel />
          <TrainInfoPanel />
        </aside>
      </main>

      <footer className="bg-gray-800/80 backdrop-blur-sm border-t border-gray-700 px-6 py-2 text-center text-xs text-gray-500">
        地铁线路客流仿真 3D 可视化系统 · 线路模型 / 列车运行 / 客流仿真 / 时间控制 / 统计分析 / 场景对比
      </footer>
    </div>
  );
}
