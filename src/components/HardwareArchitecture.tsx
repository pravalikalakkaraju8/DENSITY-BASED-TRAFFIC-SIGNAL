import React, { useState } from 'react';
import { Cpu, Radio, Lightbulb } from 'lucide-react';
import { RoadComputed, RoadId } from '../types/traffic';

interface HardwareArchitectureProps {
  roads: RoadComputed[];
}

type HardwareLayer = 'all' | 'sensors' | 'arduino' | 'leds';

export const HardwareArchitecture: React.FC<HardwareArchitectureProps> = ({
  roads,
}) => {
  const [selectedLayer, setSelectedLayer] = useState<HardwareLayer>('all');
  const [inspectRoadId, setInspectRoadId] = useState<RoadId>('north');

  const inspectedRoad =
    roads.find((r) => r.id === inspectRoadId) ?? roads[0];

  return (
    <section
      id="hardware"
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col gap-6 scroll-mt-20"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">
            01. Hardware Architecture &amp; Arduino Pin Mapping
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            How 12 infrared obstacle sensors feed vehicle queue depth into the
            microcontroller to drive 12 Red, Yellow, and Green traffic signal
            LEDs across four roads.
          </p>
        </div>

        {/* Interactive Layer Filter */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start lg:self-auto">
          {(
            [
              { id: 'all', label: 'Full Circuit' },
              { id: 'sensors', label: 'IR Sensors' },
              { id: 'arduino', label: 'Arduino Logic' },
              { id: 'leds', label: 'G/Y/R LEDs' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedLayer(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedLayer === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Signal Flow Diagram + Pinout Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Interactive Block Diagram */}
        <div className="lg:col-span-7 border border-slate-200 rounded-lg bg-slate-50 p-5 flex flex-col justify-between gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
            {/* Stage 1: IR Sensors */}
            <div
              onClick={() => setSelectedLayer('sensors')}
              className={`rounded-lg border p-4 bg-white transition-colors cursor-pointer flex flex-col gap-2.5 ${
                selectedLayer === 'sensors' || selectedLayer === 'all'
                  ? 'border-sky-300'
                  : 'border-slate-200 opacity-60'
              }`}
            >
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                <Radio className="w-4 h-4 text-sky-600 shrink-0" />
                <span>IR Sensor Array</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                3 IR LED + photodiode modules per road (12 total). Vehicles
                reflect the 940nm beam, pulling the LM393 output LOW.
              </p>
              <div className="mt-auto pt-2 border-t border-slate-100 text-[11px] font-mono text-slate-700 tabular-nums">
                Near (1+) · Mid (4+) · Far (9+)
              </div>
            </div>

            {/* Stage 2: Arduino Controller */}
            <div
              onClick={() => setSelectedLayer('arduino')}
              className={`rounded-lg border p-4 bg-white transition-colors cursor-pointer flex flex-col gap-2.5 ${
                selectedLayer === 'arduino' || selectedLayer === 'all'
                  ? 'border-sky-300'
                  : 'border-slate-200 opacity-60'
              }`}
            >
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                <Cpu className="w-4 h-4 text-slate-900 shrink-0" />
                <span>Arduino Controller</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Polls all 3 IR pins of the next road in sequence. Higher queue
                density triggers longer green-light delay timers.
              </p>
              <div className="mt-auto pt-2 border-t border-slate-100 text-[11px] font-mono text-slate-700 tabular-nums">
                14s High · 8s Med · 4s Low
              </div>
            </div>

            {/* Stage 3: Signal LEDs */}
            <div
              onClick={() => setSelectedLayer('leds')}
              className={`rounded-lg border p-4 bg-white transition-colors cursor-pointer flex flex-col gap-2.5 ${
                selectedLayer === 'leds' || selectedLayer === 'all'
                  ? 'border-sky-300'
                  : 'border-slate-200 opacity-60'
              }`}
            >
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                <Lightbulb className="w-4 h-4 text-amber-600 shrink-0" />
                <span>G / Y / R LEDs</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Digital pins drive Red, Yellow, and Green LEDs through 220Ω
                resistors. Only one road receives Green at a time.
              </p>
              <div className="mt-auto pt-2 border-t border-slate-100 text-[11px] font-mono text-slate-700 tabular-nums">
                3 LEDs × 4 Roads = 12 Pins
              </div>
            </div>
          </div>

          {/* Selected Road Live Pin Inspector */}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-xs font-semibold text-slate-800">
                Inspect Road Wiring ({inspectedRoad.label} ·{' '}
                {inspectedRoad.direction})
              </span>
              <div className="flex items-center gap-1">
                {roads.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setInspectRoadId(r.id)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap cursor-pointer ${
                      inspectRoadId === r.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-center font-mono text-xs tabular-nums">
              {(['IR1', 'IR2', 'IR3'] as const).map((name, i) => {
                const active =
                  i === 0
                    ? inspectedRoad.sensors.ir1
                    : i === 1
                    ? inspectedRoad.sensors.ir2
                    : inspectedRoad.sensors.ir3;
                return (
                  <div
                    key={name}
                    className={`p-2 rounded border ${
                      active
                        ? 'bg-sky-50 border-sky-200 text-sky-900'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <div className="text-[10px] text-slate-500">{name}</div>
                    <div className="font-semibold">
                      Pin {inspectedRoad.irPins[i]}
                    </div>
                    <div className="text-[10px] mt-0.5">
                      {active ? 'DETECT' : 'CLEAR'}
                    </div>
                  </div>
                );
              })}

              {(
                [
                  {
                    label: 'RED',
                    pin: inspectedRoad.ledPins.red,
                    on: inspectedRoad.signal === 'RED',
                    activeClass: 'bg-rose-50 border-rose-200 text-rose-900',
                  },
                  {
                    label: 'YELLOW',
                    pin: inspectedRoad.ledPins.yellow,
                    on: inspectedRoad.signal === 'YELLOW',
                    activeClass: 'bg-amber-50 border-amber-200 text-amber-900',
                  },
                  {
                    label: 'GREEN',
                    pin: inspectedRoad.ledPins.green,
                    on: inspectedRoad.signal === 'GREEN',
                    activeClass:
                      'bg-emerald-50 border-emerald-200 text-emerald-900',
                  },
                ] as const
              ).map((led) => (
                <div
                  key={led.label}
                  className={`p-2 rounded border ${
                    led.on
                      ? led.activeClass
                      : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}
                >
                  <div className="text-[10px]">{led.label} LED</div>
                  <div className="font-semibold">Pin {led.pin}</div>
                  <div className="text-[10px] mt-0.5">
                    {led.on ? 'ON' : 'OFF'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Complete 4-Road Hardware Pinout Table */}
        <div className="lg:col-span-5 border border-slate-200 rounded-lg overflow-hidden bg-white flex flex-col">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Complete 4-Road Pin Allocation
            </h3>
            <span className="text-xs font-mono text-slate-500">
              24 I/O Lines
            </span>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60 text-slate-600">
                  <th className="py-2.5 px-3 font-semibold">Road</th>
                  <th className="py-2.5 px-3 font-semibold">IR Sensors</th>
                  <th className="py-2.5 px-3 font-semibold">R / Y / G LEDs</th>
                  <th className="py-2.5 px-3 font-semibold text-right">
                    Live Green
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {roads.map((road) => (
                  <tr
                    key={road.id}
                    onClick={() => setInspectRoadId(road.id)}
                    className={`cursor-pointer transition-colors ${
                      inspectRoadId === road.id
                        ? 'bg-sky-50/60'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-3 px-3 font-sans font-semibold text-slate-900">
                      {road.label}
                      <span className="block text-[11px] font-normal text-slate-500">
                        {road.direction}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-700">
                      {road.irPins.join(', ')}
                    </td>
                    <td className="py-3 px-3 text-slate-700">
                      {road.ledPins.red}, {road.ledPins.yellow},{' '}
                      {road.ledPins.green}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-slate-900">
                      {road.allocatedGreen === 0
                        ? 'Skip'
                        : `${road.allocatedGreen}s`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-600">
            Note: Arduino Mega 2560 provides all 24 I/O pins natively; an
            Arduino UNO can drive this identically using one CD74HC4067 16-channel
            multiplexer for the 12 IR inputs.
          </div>
        </div>
      </div>
    </section>
  );
};
