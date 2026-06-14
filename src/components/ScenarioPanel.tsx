import { Layers, GitCompare, Download, Upload, Settings } from 'lucide-react';
import { useSimulationStore } from '@/stores/useSimulationStore';
import { readFileAsText, parseODCSV, entriesToODMatrix, downloadCSV, exportSimulationResults } from '@/simulation/dataIO';

export default function ScenarioPanel() {
  const {
    scenarios,
    activeScenarioId,
    setActiveScenario,
    lines,
    stats,
    loadODMatrix,
    comparisonStats,
    setComparisonStats,
  } = useSimulationStore();

  const activeScenario = scenarios.find((s) => s.id === activeScenarioId);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await readFileAsText(file);
      const entries = parseODCSV(text);
      const matrix = entriesToODMatrix(entries);
      loadODMatrix(matrix);
    } catch (err) {
      console.error('Failed to parse CSV:', err);
    }
  };

  const handleExportResults = () => {
    const csv = exportSimulationResults(stats, lines);
    downloadCSV(csv, `simulation-results-${Date.now()}.csv`);
  };

  const handleCompare = () => {
    setComparisonStats({ ...stats });
  };

  const handleClearCompare = () => {
    setComparisonStats(null);
  };

  return (
    <div className="bg-gray-800/90 backdrop-blur-sm rounded-xl p-4 shadow-xl border border-gray-700">
      <div className="flex items-center gap-2 mb-4">
        <Settings className="w-5 h-5 text-purple-400" />
        <span className="text-white font-medium">场景控制</span>
      </div>

      <div className="mb-4">
        <div className="text-gray-400 text-sm mb-2">运行方案</div>
        <div className="grid grid-cols-2 gap-2">
          {scenarios.map((scenario) => (
            <button
              key={scenario.id}
              onClick={() => setActiveScenario(scenario.id)}
              className={`p-2 rounded-lg text-left transition-all ${
                scenario.id === activeScenarioId
                  ? 'bg-purple-600 text-white ring-2 ring-purple-400'
                  : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
              }`}
            >
              <div className="text-sm font-medium">{scenario.name}</div>
              <div className="text-xs opacity-70">
                {scenario.headway}s间隔 · {scenario.trainCapacity}人
              </div>
            </button>
          ))}
        </div>
      </div>

      {activeScenario && (
        <div className="bg-gray-700/30 rounded-lg p-3 mb-4">
          <div className="flex items-center gap-2 mb-2">
            <Layers className="w-4 h-4 text-purple-400" />
            <span className="text-white text-sm font-medium">{activeScenario.name}</span>
          </div>
          <p className="text-gray-400 text-xs">{activeScenario.description}</p>
          <div className="grid grid-cols-2 gap-2 mt-2 text-xs">
            <div>
              <span className="text-gray-500">发车间隔:</span>
              <span className="text-white ml-1">{activeScenario.headway}秒</span>
            </div>
            <div>
              <span className="text-gray-500">列车容量:</span>
              <span className="text-white ml-1">{activeScenario.trainCapacity}人</span>
            </div>
          </div>
        </div>
      )}

      <div className="mb-4">
        <div className="text-gray-400 text-sm mb-2">对比分析</div>
        <div className="flex gap-2">
          <button
            onClick={handleCompare}
            disabled={!stats || comparisonStats !== null}
            className="flex-1 flex items-center justify-center gap-1 py-2 px-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white text-sm rounded-lg transition-colors"
          >
            <GitCompare className="w-4 h-4" />
            <span>保存对比</span>
          </button>
          <button
            onClick={handleClearCompare}
            disabled={!comparisonStats}
            className="py-2 px-3 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-700/50 disabled:cursor-not-allowed text-gray-300 text-sm rounded-lg transition-colors"
          >
            清除
          </button>
        </div>
        {comparisonStats && (
          <div className="mt-2 p-2 bg-blue-900/30 border border-blue-700/50 rounded-lg text-xs text-blue-300">
            已保存对比数据 (已运送 {comparisonStats.totalPassengersServed.toLocaleString()} 人)
          </div>
        )}
      </div>

      <div>
        <div className="text-gray-400 text-sm mb-2">数据导入/导出</div>
        <div className="grid grid-cols-2 gap-2">
          <label className="flex items-center justify-center gap-1 py-2 px-3 bg-gray-700 hover:bg-gray-600 text-gray-300 text-sm rounded-lg cursor-pointer transition-colors">
            <Upload className="w-4 h-4" />
            <span>导入OD</span>
            <input
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
          <button
            onClick={handleExportResults}
            className="flex items-center justify-center gap-1 py-2 px-3 bg-gray-700 hover:bg-gray-600 text-gray-300 text-sm rounded-lg transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>导出结果</span>
          </button>
        </div>
      </div>
    </div>
  );
}
