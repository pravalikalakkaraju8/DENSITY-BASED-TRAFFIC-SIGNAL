import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArduinoCodeViewer } from './components/ArduinoCodeViewer';
import { ComparisonSection } from './components/ComparisonSection';
import { ControlDeck } from './components/ControlDeck';
import { HardwareArchitecture } from './components/HardwareArchitecture';
import { IntersectionStage } from './components/IntersectionStage';
import {
  FlowBehavior,
  RoadComputed,
  RoadId,
  ScenarioPreset,
  SignalColor,
  SimulationMode,
} from './types/traffic';
import {
  INITIAL_ROADS,
  ROAD_ORDER,
  YELLOW_DURATION,
  computeCycleComparison,
  evaluateIRSensors,
  getDensityLabel,
  getDensityLevel,
  getGreenDuration,
} from './utils/trafficLogic';

export default function App() {
  const [counts, setCounts] = useState<Record<RoadId, number>>({
    north: INITIAL_ROADS[0].vehicles,
    east: INITIAL_ROADS[1].vehicles,
    south: INITIAL_ROADS[2].vehicles,
    west: INITIAL_ROADS[3].vehicles,
  });

  const [mode, setMode] = useState<SimulationMode>('density');
  const [flowBehavior, setFlowBehavior] = useState<FlowBehavior>('steady');
  const [skipEmpty, setSkipEmpty] = useState<boolean>(true);
  const [isRunning, setIsRunning] = useState<boolean>(true);

  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [activePhase, setActivePhase] = useState<'GREEN' | 'YELLOW'>('GREEN');
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    getGreenDuration(INITIAL_ROADS[0].vehicles, 'density', true)
  );
  const [selectedRoadId, setSelectedRoadId] = useState<RoadId>('north');
  const [passingTick, setPassingTick] = useState<number>(0);

  const activeRoadId = ROAD_ORDER[activeIndex];

  const findNextRoadIndex = useCallback(
    (
      fromIndex: number,
      currentCounts: Record<RoadId, number>,
      currentMode: SimulationMode,
      shouldSkipEmpty: boolean
    ): number => {
      for (let offset = 1; offset <= 4; offset++) {
        const candidateIdx = (fromIndex + offset) % 4;
        const candidateId = ROAD_ORDER[candidateIdx];
        const green = getGreenDuration(
          currentCounts[candidateId],
          currentMode,
          shouldSkipEmpty
        );
        if (green > 0) {
          return candidateIdx;
        }
      }
      return (fromIndex + 1) % 4;
    },
    []
  );

  const advancePhase = useCallback(() => {
    if (activePhase === 'GREEN') {
      const currentGreen = getGreenDuration(
        counts[activeRoadId],
        mode,
        skipEmpty
      );
      if (currentGreen === 0) {
        const nextIdx = findNextRoadIndex(activeIndex, counts, mode, skipEmpty);
        const nextGreen = getGreenDuration(
          counts[ROAD_ORDER[nextIdx]],
          mode,
          skipEmpty
        );
        setActiveIndex(nextIdx);
        setActivePhase('GREEN');
        setRemainingSeconds(nextGreen > 0 ? nextGreen : 2);
      } else {
        setActivePhase('YELLOW');
        setRemainingSeconds(YELLOW_DURATION);
      }
    } else {
      const nextIdx = findNextRoadIndex(activeIndex, counts, mode, skipEmpty);
      const nextGreen = getGreenDuration(
        counts[ROAD_ORDER[nextIdx]],
        mode,
        skipEmpty
      );
      setActiveIndex(nextIdx);
      setActivePhase('GREEN');
      setRemainingSeconds(nextGreen > 0 ? nextGreen : 2);
    }
  }, [
    activeIndex,
    activePhase,
    activeRoadId,
    counts,
    findNextRoadIndex,
    mode,
    skipEmpty,
  ]);

  // 1-second simulation countdown loop
  useEffect(() => {
    if (!isRunning) return;

    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          advancePhase();
          return 1;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [advancePhase, isRunning]);

  // 140ms smooth animation loop for crossing vehicles & optional queue drain
  useEffect(() => {
    if (!isRunning) return;

    const animTimer = window.setInterval(() => {
      setPassingTick((t) => {
        const next = t + 1;
        if (
          flowBehavior === 'drain' &&
          activePhase === 'GREEN' &&
          next % 7 === 0
        ) {
          setCounts((prevCounts) => {
            const current = prevCounts[activeRoadId];
            if (current <= 0) return prevCounts;
            return { ...prevCounts, [activeRoadId]: current - 1 };
          });
        }
        return next;
      });
    }, 140);

    return () => window.clearInterval(animTimer);
  }, [activePhase, activeRoadId, flowBehavior, isRunning]);

  const handleSetVehicles = (id: RoadId, count: number) => {
    const clamped = Math.max(0, Math.min(15, count));
    setCounts((prev) => ({ ...prev, [id]: clamped }));
    setSelectedRoadId(id);

    // If user adjusts the currently active GREEN road from 0 up to >0 while waiting, update immediately
    if (id === activeRoadId && activePhase === 'GREEN') {
      const newDuration = getGreenDuration(clamped, mode, skipEmpty);
      if (newDuration > 0 && remainingSeconds > newDuration) {
        setRemainingSeconds(newDuration);
      }
    }
  };

  const handleAdjustVehicles = (id: RoadId, delta: number) => {
    handleSetVehicles(id, counts[id] + delta);
  };

  const handleModeChange = (nextMode: SimulationMode) => {
    setMode(nextMode);
    if (activePhase === 'GREEN') {
      const green = getGreenDuration(counts[activeRoadId], nextMode, skipEmpty);
      setRemainingSeconds(green > 0 ? green : 2);
    }
  };

  const handleSkipEmptyChange = (nextSkip: boolean) => {
    setSkipEmpty(nextSkip);
    if (activePhase === 'GREEN') {
      const green = getGreenDuration(counts[activeRoadId], mode, nextSkip);
      setRemainingSeconds(green > 0 ? green : 2);
    }
  };

  const handleReset = () => {
    const resetCounts: Record<RoadId, number> = {
      north: INITIAL_ROADS[0].vehicles,
      east: INITIAL_ROADS[1].vehicles,
      south: INITIAL_ROADS[2].vehicles,
      west: INITIAL_ROADS[3].vehicles,
    };
    setCounts(resetCounts);
    setMode('density');
    setFlowBehavior('steady');
    setSkipEmpty(true);
    setActiveIndex(0);
    setActivePhase('GREEN');
    setRemainingSeconds(getGreenDuration(resetCounts.north, 'density', true));
    setSelectedRoadId('north');
    setIsRunning(true);
  };

  const handleApplyPreset = (preset: ScenarioPreset) => {
    setCounts({ ...preset.counts });
    const firstNonEmpty =
      ROAD_ORDER.findIndex(
        (id) => getGreenDuration(preset.counts[id], mode, skipEmpty) > 0
      ) ?? 0;
    const targetIdx = firstNonEmpty >= 0 ? firstNonEmpty : 0;
    const targetId = ROAD_ORDER[targetIdx];
    const green = getGreenDuration(preset.counts[targetId], mode, skipEmpty);
    setActiveIndex(targetIdx);
    setActivePhase('GREEN');
    setRemainingSeconds(green > 0 ? green : 2);
  };

  const roadsComputed: RoadComputed[] = useMemo(() => {
    return INITIAL_ROADS.map((cfg) => {
      const vehicles = counts[cfg.id];
      const sensors = evaluateIRSensors(vehicles);
      const density = getDensityLevel(sensors);
      const allocatedGreen = getGreenDuration(vehicles, mode, skipEmpty);
      const isAct = cfg.id === activeRoadId;
      const signal: SignalColor = isAct ? activePhase : 'RED';
      return {
        ...cfg,
        vehicles,
        sensors,
        density,
        allocatedGreen,
        signal,
        remainingSeconds: isAct ? remainingSeconds : 0,
      };
    });
  }, [activePhase, activeRoadId, counts, mode, remainingSeconds, skipEmpty]);

  const activeRoad =
    roadsComputed.find((r) => r.id === activeRoadId) ?? roadsComputed[0];
  const cycleMetrics = useMemo(
    () => computeCycleComparison(counts, skipEmpty),
    [counts, skipEmpty]
  );
  const totalVehicles = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#simulation"
            className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0"
          >
            SmartFlow 4-Way
          </a>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#simulation"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Simulation
            </a>
            <a
              href="#hardware"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Hardware
            </a>
            <a
              href="#arduino-code"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Arduino Code
            </a>
            <a
              href="#comparison"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Comparison
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reset Demo
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 py-8 flex flex-col gap-10">
        {/* Focused Introductory Header */}
        <section id="simulation" className="flex flex-col gap-6 scroll-mt-20">
          <div className="flex flex-col gap-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
              <span>IR Sensor Vehicle Detection</span>
              <span aria-hidden="true">·</span>
              <span>Arduino Controller</span>
              <span aria-hidden="true">·</span>
              <span>4-Road Red / Yellow / Green LEDs</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
              Density-Based Four-Road Traffic Signal System
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Infrared sensors detect vehicle queue depth on each approach and
              signal the Arduino controller to allocate longer green durations
              to congested roads while trimming or skipping empty lanes.
            </p>
          </div>

          {/* Two-Zone Sandbox Layout: Stage (65%) + Control Deck (35%) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-8">
              <IntersectionStage
                roads={roadsComputed}
                activeRoadId={activeRoadId}
                selectedRoadId={selectedRoadId}
                onSelectRoad={setSelectedRoadId}
                onAdjustVehicles={handleAdjustVehicles}
                mode={mode}
                flowBehavior={flowBehavior}
                isRunning={isRunning}
                skipEmpty={skipEmpty}
                passingTick={passingTick}
              />
            </div>

            <div className="lg:col-span-4">
              <ControlDeck
                roads={roadsComputed}
                activeRoadId={activeRoadId}
                selectedRoadId={selectedRoadId}
                onSelectRoad={setSelectedRoadId}
                onSetVehicles={handleSetVehicles}
                mode={mode}
                onModeChange={handleModeChange}
                flowBehavior={flowBehavior}
                onFlowBehaviorChange={setFlowBehavior}
                skipEmpty={skipEmpty}
                onSkipEmptyChange={handleSkipEmptyChange}
                isRunning={isRunning}
                onToggleRun={() => setIsRunning((r) => !r)}
                onStepPhase={advancePhase}
                onReset={handleReset}
                onApplyPreset={handleApplyPreset}
              />
            </div>
          </div>

          {/* 4-Column Live Impact Strip below Hero Split */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Current Active Road</div>
              <div className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                {activeRoad.label} · {activeRoad.signal}
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                {getDensityLabel(activeRoad.density)} ({activeRoad.vehicles}{' '}
                vehicles)
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">
                Green Time Assigned
              </div>
              <div className="mt-1 text-lg font-semibold font-mono text-slate-900 tabular-nums">
                {activeRoad.allocatedGreen === 0
                  ? 'Skipped'
                  : `${activeRoad.allocatedGreen} seconds`}
              </div>
              <div className="text-xs text-slate-600 mt-0.5 tabular-nums">
                Remaining: {activeRoad.remainingSeconds}s in {activePhase}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">
                Wasted Green Prevented
              </div>
              <div className="mt-1 text-lg font-semibold font-mono text-emerald-700 tabular-nums">
                {Math.max(
                  0,
                  cycleMetrics.totalFixedWasted -
                    cycleMetrics.totalDensityWasted
                )}
                s / cycle
              </div>
              <div className="text-xs text-slate-600 mt-0.5 tabular-nums">
                {cycleMetrics.waitReductionPct}% lower average vehicle delay
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">
                Total Intersection Queue
              </div>
              <div className="mt-1 text-lg font-semibold font-mono text-slate-900 tabular-nums">
                {totalVehicles} vehicles
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                Across North, East, South &amp; West
              </div>
            </div>
          </div>
        </section>

        {/* Hardware Architecture & Pinout */}
        <HardwareArchitecture roads={roadsComputed} />

        {/* Arduino Firmware Sketch */}
        <ArduinoCodeViewer />

        {/* Urban Congestion & Time-Waste Comparison */}
        <ComparisonSection roads={roadsComputed} skipEmpty={skipEmpty} />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            SmartFlow 4-Way · IR Sensor &amp; Arduino Density-Based Traffic Signal
            Simulator
          </span>
          <div className="flex items-center gap-6">
            <a href="#simulation" className="hover:text-slate-900 transition-colors">
              Simulation
            </a>
            <a href="#hardware" className="hover:text-slate-900 transition-colors">
              Hardware
            </a>
            <a href="#arduino-code" className="hover:text-slate-900 transition-colors">
              Firmware
            </a>
            <a href="#comparison" className="hover:text-slate-900 transition-colors">
              Comparison
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
