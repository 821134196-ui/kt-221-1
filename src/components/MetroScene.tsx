import { useEffect, useRef } from 'react';
import { MetroScene3D } from '@/simulation/MetroScene3D';
import { useSimulationStore } from '@/stores/useSimulationStore';

export default function MetroScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<MetroScene3D | null>(null);
  const {
    lines,
    trains,
    updateSimulation,
    is3DView,
    selectedStationId,
  } = useSimulationStore();

  const isInitializedRef = useRef(false);
  const linesLoadedRef = useRef(false);

  useEffect(() => {
    if (!containerRef.current || !is3DView) return;

    const scene = new MetroScene3D(containerRef.current);
    scene.init();
    sceneRef.current = scene;
    isInitializedRef.current = true;
    linesLoadedRef.current = false;

    if (lines.length > 0) {
      scene.loadLines(lines);
      linesLoadedRef.current = true;
      
      for (const train of trains) {
        const line = lines.find((l) => l.id === train.lineId);
        if (line) {
          scene.createTrain(train, line);
        }
      }
    }

    scene.setOnUpdateCallback((delta) => {
      updateSimulation(delta);
    });

    scene.startAnimation();

    return () => {
      scene.dispose();
      sceneRef.current = null;
      isInitializedRef.current = false;
      linesLoadedRef.current = false;
    };
  }, [is3DView]);

  useEffect(() => {
    if (!sceneRef.current || lines.length === 0 || linesLoadedRef.current) return;

    const scene = sceneRef.current;
    
    scene.loadLines(lines);
    linesLoadedRef.current = true;
    
    for (const train of trains) {
      const line = lines.find((l) => l.id === train.lineId);
      if (line) {
        scene.createTrain(train, line);
      }
    }
  }, [lines, trains]);

  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.updateTrains(trains, lines);
  }, [trains, lines]);

  useEffect(() => {
    if (!sceneRef.current || !selectedStationId) return;
    sceneRef.current.focusStation(selectedStationId);
  }, [selectedStationId]);

  if (!is3DView) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gray-900 text-gray-400">
        <div className="text-center">
          <p className="text-xl mb-2">2D 视图</p>
          <p className="text-sm">切换到 3D 视图查看线路模型</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="w-full h-full"
      style={{ minHeight: '400px' }}
    />
  );
}
