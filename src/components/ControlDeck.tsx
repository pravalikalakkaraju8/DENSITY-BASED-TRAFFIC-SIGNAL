import React from 'react';
import {
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
} from 'lucide-react';
import {
  FlowBehavior,
  RoadComputed,
  RoadId,
  ScenarioPreset,
  SimulationMode,
} from '../types/traffic';
import { SCENARIO_PRESETS, getDensityLabel } from '../utils/trafficLogic';

interface ControlDeckProps {
  roads: RoadComputed[];
  activeRoadId: RoadId;
  selectedRoadId: RoadId;
  onSelectRoad: (id: RoadId) => void;
  onSetVehicles: (id: RoadId, count: number) => void;
  mode: SimulationMode;
  onModeChange: (mode: SimulationMode) => void;
  flowBehavior: FlowBehavior;
  onFlowBehaviorChange: (behavior: FlowBehavior) => void;
  skipEmpty: boolean;
  onSkipEmptyChange: (skip: boolean) => void;
  isRunning: boolean;
  onToggleRun: () => void;
  onStepPhase: () => void;
  onReset: () => void;
  onApplyPreset: (preset: ScenarioPreset) => void;
}

export const ControlDeck: React.FC<ControlDeckProps> = ({
  roads,
  activeRoadId,
  selectedRoadId,
  onSelectRoad,
  onSetVehicles,
  mode,
  onModeChange,
  flowBehavior,
  onFlowBehaviorChange,
  skipEmpty,
  onSkipEmptyChange,
  isRunning,
  onToggleRun,
  onStepPhase,
  onReset,
  onApplyPreset,
}) => {
  return (
    <aside className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col gap-5">
      {/* Mode Switcher */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
            Signal Controller Mode
          </span>
        </div>
        <div
          className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg"
          role="tablist"
          aria-label="Signal Controller Mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'density'}
            onClick={() => onModeChange('density')}
            className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'density'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            IR Density Adaptive
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'fixed'}
            onClick={() => onModeChange('fixed')}
            className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'fixed'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Fixed 10s Timer
          </button>
        </div>
      </div>

      {/* Playback Controls */}
      <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-slate-100">
        <button
          type="button"
          onClick={onToggleRun}
          className="flex-1 min-w-[110px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isRunning ? (
            <>
              <Pause className="w-3.5 h-3.5" />
              Pause Cycle
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" />
              Start Cycle
            </>
          )}
        </button>
        <button
          type="button"
          onClick={onStepPhase}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="Advance immediately to the next signal phase"
        >
          <SkipForward className="w-3.5 h-3.5" />
          Step
        </button>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="Reset simulation to initial state"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>

      {/* Flow Behavior & Empty-Road Handling */}
      <div className="grid grid-cols-2 gap-3 pb-4 border-b border-slate-100">
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-slate-600">
            Queue Behavior
          </span>
          <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-100 rounded-md">
            <button
              type="button"
              onClick={() => onFlowBehaviorChange('steady')}
              className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                flowBehavior === 'steady'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Hold
            </button>
            <button
              type="button"
              onClick={() => onFlowBehaviorChange('drain')}
              className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                flowBehavior === 'drain'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Drain
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-slate-600">
            Empty Road Rule
          </span>
          <button
            type="button"
            disabled={mode === 'fixed'}
            onClick={() => onSkipEmptyChange(!skipEmpty)}
            className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md border text-left transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              skipEmpty && mode === 'density'
                ? 'bg-sky-50 border-sky-200 text-sky-900'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            {mode === 'fixed'
              ? 'Always 10s Fixed'
              : skipEmpty
              ? 'Skip 0-Car Roads'
              : '2s Minimal Clear'}
          </button>
        </div>
      </div>

      {/* Scenario Presets */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-slate-700">
          Traffic Scenarios
        </span>
        <div className="grid grid-cols-2 gap-2">
          {SCENARIO_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPreset(preset)}
              className="px-2.5 py-2 text-left text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors truncate cursor-pointer"
              title={preset.description}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4-Road Vehicle Sliders & Live IR Readouts */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-700">
            Road Density &amp; IR Sensors
          </span>
          <span className="text-[11px] text-slate-500">0–15 vehicles</span>
        </div>

        <div className="flex flex-col gap-2.5">
          {roads.map((road) => {
            const isActive = road.id === activeRoadId;
            const isSelected = road.id === selectedRoadId;

            const signalColorClass =
              road.signal === 'GREEN'
                ? 'text-emerald-700'
                : road.signal === 'YELLOW'
                ? 'text-amber-700'
                : 'text-rose-700';

            const progressPct =
              isActive && road.allocatedGreen > 0
                ? road.signal === 'GREEN'
                  ? Math.round((road.remainingSeconds / road.allocatedGreen) * 100)
                  : Math.round((road.remainingSeconds / 3) * 100)
                : 0;

            return (
              <div
                key={road.id}
                onClick={() => onSelectRoad(road.id)}
                className={`rounded-lg border p-3 transition-colors cursor-pointer ${
                  isActive
                    ? 'border-emerald-300 bg-emerald-50/40'
                    : isSelected
                    ? 'border-sky-300 bg-sky-50/30'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="text-xs text-slate-900 font-semibold truncate">
                    {road.label}{' '}
                    <span className="font-normal text-slate-500">
                      · {road.direction}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-mono font-semibold tabular-nums whitespace-nowrap shrink-0 ${signalColorClass}`}
                  >
                    {road.signal}
                    {isActive ? ` · ${road.remainingSeconds}s` : ''}
                  </span>
                </div>

                {/* Slider with explicit label, numeric value, and unit */}
                <div className="flex items-center gap-3 mb-2">
                  <label
                    htmlFor={`slider-${road.id}`}
                    className="sr-only"
                  >
                    {road.label} Vehicle Count
                  </label>
                  <input
                    id={`slider-${road.id}`}
                    type="range"
                    min={0}
                    max={15}
                    value={road.vehicles}
                    onChange={(e) =>
                      onSetVehicles(road.id, Number(e.target.value))
                    }
                    className="w-full accent-sky-600 cursor-pointer h-1.5 bg-slate-200 rounded-lg"
                  />
                  <span className="text-xs font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap shrink-0 w-20 text-right">
                    {road.vehicles} {road.vehicles === 1 ? 'vehicle' : 'vehicles'}
                  </span>
                </div>

                {/* IR Readout & Allocated Green Time (unboxed clean metadata) */}
                <div className="flex items-center justify-between text-[11px] text-slate-600 font-mono tabular-nums">
                  <span>
                    IR1:{road.sensors.ir1 ? 'HIGH' : 'LOW'} · IR2:
                    {road.sensors.ir2 ? 'HIGH' : 'LOW'} · IR3:
                    {road.sensors.ir3 ? 'HIGH' : 'LOW'}
                  </span>
                  <span className="font-sans font-semibold text-slate-800 whitespace-nowrap">
                    {getDensityLabel(road.density)} →{' '}
                    {road.allocatedGreen === 0
                      ? 'Skip'
                      : `${road.allocatedGreen}s Green`}
                  </span>
                </div>

                {/* Countdown Progress Bar when active */}
                {isActive && (
                  <div className="mt-2 h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        road.signal === 'GREEN'
                          ? 'bg-emerald-600'
                          : 'bg-amber-500'
                      }`}
                      style={{ width: `${Math.max(4, progressPct)}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
