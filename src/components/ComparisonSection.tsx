import React from 'react';
import { RoadComputed } from '../types/traffic';
import { computeCycleComparison } from '../utils/trafficLogic';

interface ComparisonSectionProps {
  roads: RoadComputed[];
  skipEmpty: boolean;
}

export const ComparisonSection: React.FC<ComparisonSectionProps> = ({
  roads,
  skipEmpty,
}) => {
  const counts = {
    north: roads.find((r) => r.id === 'north')?.vehicles ?? 0,
    east: roads.find((r) => r.id === 'east')?.vehicles ?? 0,
    south: roads.find((r) => r.id === 'south')?.vehicles ?? 0,
    west: roads.find((r) => r.id === 'west')?.vehicles ?? 0,
  };

  const metrics = computeCycleComparison(counts, skipEmpty);

  return (
    <section
      id="comparison"
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col gap-6 scroll-mt-20"
    >
      <div className="pb-5 border-b border-slate-100">
        <h2 className="text-2xl font-semibold text-slate-900">
          03. Congestion &amp; Time-Waste Comparison
        </h2>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Live comparison computed directly from your current vehicle counts
          across all four roads—contrasting adaptive IR timing against a
          traditional fixed 10-second timer.
        </p>
      </div>

      {/* Top Quantitative Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
          <div className="text-xs text-slate-500">Full Cycle Duration</div>
          <div className="mt-1 flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl font-semibold font-mono text-slate-900">
              {metrics.totalDensityCycle}s
            </span>
            <span className="text-xs text-slate-500 font-mono">
              vs {metrics.totalFixedCycle}s fixed
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-600">
            Adaptive cycle adjusts dynamically
          </div>
        </div>

        <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
          <div className="text-xs text-slate-500">Wasted Empty Green Time</div>
          <div className="mt-1 flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl font-semibold font-mono text-emerald-700">
              {metrics.totalDensityWasted}s
            </span>
            <span className="text-xs text-rose-700 font-mono">
              vs {metrics.totalFixedWasted}s fixed
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-600">
            Seconds spent green with no queue
          </div>
        </div>

        <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
          <div className="text-xs text-slate-500">Avg. Vehicle Wait Time</div>
          <div className="mt-1 flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl font-semibold font-mono text-slate-900">
              {metrics.weightedDensityWait}s
            </span>
            <span className="text-xs text-slate-500 font-mono">
              vs {metrics.weightedFixedWait}s fixed
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-600">
            Weighted by cars waiting per road
          </div>
        </div>

        <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
          <div className="text-xs text-slate-500">Queue Wait Reduction</div>
          <div className="mt-1 flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl font-semibold font-mono text-sky-700">
              {metrics.waitReductionPct}%
            </span>
            <span className="text-xs text-slate-500">less delay</span>
          </div>
          <div className="mt-1 text-xs text-slate-600">
            Lower idle fuel burn &amp; emissions
          </div>
        </div>
      </div>

      {/* Per-Road Bar Comparison Chart */}
      <div className="border border-slate-200 rounded-lg p-5 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Green Time Allocated per Road (Current Queue)
          </h3>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-sky-600 inline-block" />
              IR Density Adaptive
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-slate-300 inline-block" />
              Fixed 10s Timer
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {metrics.roads.map((item, idx) => {
            const roadLabel = `Road ${idx + 1}`;
            const densityWidth = (item.densityGreen / 15) * 100;
            const fixedWidth = (item.fixedGreen / 15) * 100;

            return (
              <div
                key={item.id}
                className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-center"
              >
                <div className="md:col-span-3 flex items-center justify-between md:justify-start gap-2 text-xs">
                  <span className="font-semibold text-slate-900">
                    {roadLabel}
                  </span>
                  <span className="text-slate-500 font-mono tabular-nums">
                    {item.vehicles} {item.vehicles === 1 ? 'car' : 'cars'}
                  </span>
                </div>

                <div className="md:col-span-7 flex flex-col gap-1.5">
                  <div className="h-3.5 w-full bg-slate-100 rounded-xs overflow-hidden flex items-center">
                    <div
                      className="h-full bg-sky-600 transition-all duration-300"
                      style={{ width: `${Math.max(0, densityWidth)}%` }}
                    />
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 rounded-xs overflow-hidden flex items-center">
                    <div
                      className="h-full bg-slate-300 transition-all duration-300"
                      style={{ width: `${fixedWidth}%` }}
                    />
                  </div>
                </div>

                <div className="md:col-span-2 text-right font-mono text-xs tabular-nums">
                  <span className="font-semibold text-sky-700">
                    {item.densityGreen === 0
                      ? '0s (Skip)'
                      : `${item.densityGreen}s`}
                  </span>
                  <span className="text-slate-400"> / {item.fixedGreen}s</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
