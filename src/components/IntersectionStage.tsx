import React from 'react';
import { Minus, Plus } from 'lucide-react';
import {
  FlowBehavior,
  RoadComputed,
  RoadId,
  SimulationMode,
} from '../types/traffic';
import { getDensityLabel } from '../utils/trafficLogic';

interface IntersectionStageProps {
  roads: RoadComputed[];
  activeRoadId: RoadId;
  selectedRoadId: RoadId;
  onSelectRoad: (id: RoadId) => void;
  onAdjustVehicles: (id: RoadId, delta: number) => void;
  mode: SimulationMode;
  flowBehavior: FlowBehavior;
  isRunning: boolean;
  skipEmpty: boolean;
  passingTick: number;
}

const VEHICLE_COLORS = [
  '#334155',
  '#0284C7',
  '#475569',
  '#0F766E',
  '#1E293B',
  '#64748B',
];

function SignalHead({
  x,
  y,
  signal,
  label,
  countdown,
  vertical = true,
}: {
  x: number;
  y: number;
  signal: 'GREEN' | 'YELLOW' | 'RED';
  label: string;
  countdown: number;
  vertical?: boolean;
}) {
  const width = vertical ? 24 : 62;
  const height = vertical ? 62 : 24;

  const isRed = signal === 'RED';
  const isYellow = signal === 'YELLOW';
  const isGreen = signal === 'GREEN';

  const statusText =
    signal === 'GREEN'
      ? `GO ${countdown}s`
      : signal === 'YELLOW'
      ? `WAIT ${countdown}s`
      : 'STOP';

  const statusBg =
    signal === 'GREEN'
      ? '#15803D'
      : signal === 'YELLOW'
      ? '#B45309'
      : '#B91C1C';

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Housing */}
      <rect
        x={0}
        y={0}
        width={width}
        height={height}
        rx={5}
        fill="#0F172A"
        stroke="#475569"
        strokeWidth={1.2}
      />
      {vertical ? (
        <>
          <circle
            cx={12}
            cy={12}
            r={6.5}
            fill={isRed ? '#EF4444' : '#3F1D1D'}
            stroke={isRed ? '#FCA5A5' : '#1E293B'}
            strokeWidth={isRed ? 1.5 : 0.8}
          />
          <circle
            cx={12}
            cy={31}
            r={6.5}
            fill={isYellow ? '#F59E0B' : '#3F2E12'}
            stroke={isYellow ? '#FDE68A' : '#1E293B'}
            strokeWidth={isYellow ? 1.5 : 0.8}
          />
          <circle
            cx={12}
            cy={50}
            r={6.5}
            fill={isGreen ? '#22C55E' : '#143321'}
            stroke={isGreen ? '#86EFAC' : '#1E293B'}
            strokeWidth={isGreen ? 1.5 : 0.8}
          />
        </>
      ) : (
        <>
          <circle
            cx={12}
            cy={12}
            r={6.5}
            fill={isRed ? '#EF4444' : '#3F1D1D'}
            stroke={isRed ? '#FCA5A5' : '#1E293B'}
            strokeWidth={isRed ? 1.5 : 0.8}
          />
          <circle
            cx={31}
            cy={12}
            r={6.5}
            fill={isYellow ? '#F59E0B' : '#3F2E12'}
            stroke={isYellow ? '#FDE68A' : '#1E293B'}
            strokeWidth={isYellow ? 1.5 : 0.8}
          />
          <circle
            cx={50}
            cy={12}
            r={6.5}
            fill={isGreen ? '#22C55E' : '#143321'}
            stroke={isGreen ? '#86EFAC' : '#1E293B'}
            strokeWidth={isGreen ? 1.5 : 0.8}
          />
        </>
      )}

      {/* Dual-coded state label */}
      <g transform={`translate(${vertical ? -14 : 4}, ${vertical ? 68 : 30})`}>
        <rect
          x={0}
          y={0}
          width={52}
          height={16}
          rx={3}
          fill={statusBg}
        />
        <text
          x={26}
          y={11.5}
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="9"
          fontWeight="600"
          fontFamily="IBM Plex Mono, monospace"
        >
          {statusText}
        </text>
      </g>
      <text
        x={width / 2}
        y={-5}
        textAnchor="middle"
        fill="#0F172A"
        fontSize="9.5"
        fontWeight="600"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        {label}
      </text>
    </g>
  );
}

export const IntersectionStage: React.FC<IntersectionStageProps> = ({
  roads,
  activeRoadId,
  selectedRoadId,
  onSelectRoad,
  onAdjustVehicles,
  mode,
  flowBehavior,
  isRunning,
  skipEmpty,
  passingTick,
}) => {
  const byId = Object.fromEntries(roads.map((r) => [r.id, r])) as Record<
    RoadId,
    RoadComputed
  >;
  const activeRoad = byId[activeRoadId];

  // Helper to render vehicles queued along each incoming lane
  // Slot 0 is nearest to stop line; Slot 14 is furthest back.
  // IR1 sits at slot 0 (>=1 car), IR2 at slot 3 (>=4 cars), IR3 at slot 8 (>=9 cars).
  const renderVehicles = (road: RoadComputed) => {
    const count = Math.min(15, road.vehicles);
    const items = [];
    for (let i = 0; i < count; i++) {
      const color = VEHICLE_COLORS[(i + road.number) % VEHICLE_COLORS.length];
      // Slight stagger when green light is flowing
      const flowShift =
        road.signal === 'GREEN' && isRunning ? ((passingTick % 10) / 10) * 6 : 0;
      const step = i * 15.2 - (i === 0 ? flowShift * 0.5 : 0);

      if (road.id === 'north') {
        // Incoming North -> South on left lane (x=326)
        const y = 226 - step;
        items.push(
          <g key={`n-${i}`} transform={`translate(326, ${y})`}>
            <rect
              width={22}
              height={11.5}
              rx={2.5}
              transform="rotate(90 11 5.75)"
              fill={color}
              stroke="#FFFFFF"
              strokeWidth={0.8}
            />
            <rect x={8} y={6} width={6} height={3} rx={0.8} fill="#CBD5E1" />
          </g>
        );
      } else if (road.id === 'south') {
        // Incoming South -> North on right lane (x=396)
        const y = 414 + step;
        items.push(
          <g key={`s-${i}`} transform={`translate(396, ${y})`}>
            <rect
              width={22}
              height={11.5}
              rx={2.5}
              transform="rotate(90 11 5.75)"
              fill={color}
              stroke="#FFFFFF"
              strokeWidth={0.8}
            />
            <rect x={8} y={-2} width={6} height={3} rx={0.8} fill="#CBD5E1" />
          </g>
        );
      } else if (road.id === 'east') {
        // Incoming East -> West on top lane (y=276)
        const x = 468 + step;
        items.push(
          <g key={`e-${i}`} transform={`translate(${x}, 276)`}>
            <rect
              width={13}
              height={20}
              rx={2.5}
              fill={color}
              stroke="#FFFFFF"
              strokeWidth={0.8}
            />
            <rect x={1.5} y={4} width={3} height={12} rx={0.8} fill="#CBD5E1" />
          </g>
        );
      } else if (road.id === 'west') {
        // Incoming West -> East on bottom lane (y=362)
        const x = 278 - step;
        items.push(
          <g key={`w-${i}`} transform={`translate(${x}, 362)`}>
            <rect
              width={13}
              height={20}
              rx={2.5}
              fill={color}
              stroke="#FFFFFF"
              strokeWidth={0.8}
            />
            <rect x={8.5} y={4} width={3} height={12} rx={0.8} fill="#CBD5E1" />
          </g>
        );
      }
    }

    // Also render 1-2 animated crossing vehicles inside the intersection when GREEN & vehicles > 0
    if (road.signal === 'GREEN' && road.vehicles > 0) {
      const progress = (passingTick % 20) / 20; // 0..1 across intersection
      const crossColor = '#0284C7';
      if (road.id === 'north') {
        const cy = 250 + progress * 220;
        items.push(
          <g key="n-cross" transform={`translate(326, ${cy})`}>
            <rect
              width={24}
              height={13}
              rx={3}
              transform="rotate(90 12 6.5)"
              fill={crossColor}
              stroke="#E0F2FE"
              strokeWidth={1.1}
            />
            <circle cx={7} cy={14} r={1.8} fill="#FDE047" />
            <circle cx={17} cy={14} r={1.8} fill="#FDE047" />
          </g>
        );
      } else if (road.id === 'south') {
        const cy = 395 - progress * 220;
        items.push(
          <g key="s-cross" transform={`translate(396, ${cy})`}>
            <rect
              width={24}
              height={13}
              rx={3}
              transform="rotate(90 12 6.5)"
              fill={crossColor}
              stroke="#E0F2FE"
              strokeWidth={1.1}
            />
            <circle cx={7} cy={-4} r={1.8} fill="#FDE047" />
            <circle cx={17} cy={-4} r={1.8} fill="#FDE047" />
          </g>
        );
      } else if (road.id === 'east') {
        const cx = 448 - progress * 220;
        items.push(
          <g key="e-cross" transform={`translate(${cx}, 276)`}>
            <rect
              width={16}
              height={20}
              rx={3}
              fill={crossColor}
              stroke="#E0F2FE"
              strokeWidth={1.1}
            />
            <circle cx={-1} cy={5} r={1.8} fill="#FDE047" />
            <circle cx={-1} cy={15} r={1.8} fill="#FDE047" />
          </g>
        );
      } else if (road.id === 'west') {
        const cx = 294 + progress * 220;
        items.push(
          <g key="w-cross" transform={`translate(${cx}, 362)`}>
            <rect
              width={16}
              height={20}
              rx={3}
              fill={crossColor}
              stroke="#E0F2FE"
              strokeWidth={1.1}
            />
            <circle cx={17} cy={5} r={1.8} fill="#FDE047" />
            <circle cx={17} cy={15} r={1.8} fill="#FDE047" />
          </g>
        );
      }
    }

    return items;
  };

  // Render IR Sensor pairs along each incoming lane
  const renderIRBeams = (road: RoadComputed) => {
    const sensorFlags = [road.sensors.ir1, road.sensors.ir2, road.sensors.ir3];
    const sensorNames = ['IR1', 'IR2', 'IR3'];
    // Slot offsets matching vehicle queue positions: slot 0, slot 3, slot 8
    const slotOffsets = [0, 45.6, 121.6];

    return sensorFlags.map((detected, idx) => {
      const activeColor = detected ? '#0EA5E9' : '#94A3B8';
      const beamOpacity = detected ? 0.9 : 0.35;
      const offset = slotOffsets[idx];

      if (road.id === 'north') {
        const y = 232 - offset;
        return (
          <g key={`ir-n-${idx}`}>
            <line
              x1={314}
              y1={y}
              x2={364}
              y2={y}
              stroke={activeColor}
              strokeWidth={detected ? 2 : 1.2}
              strokeDasharray={detected ? undefined : '3 3'}
              opacity={beamOpacity}
            />
            <rect
              x={304}
              y={y - 4}
              width={8}
              height={8}
              rx={1.5}
              fill={detected ? '#0284C7' : '#CBD5E1'}
              stroke="#0F172A"
              strokeWidth={0.7}
            />
            <text
              x={298}
              y={y + 3}
              textAnchor="end"
              fontSize="8.5"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={detected ? '600' : '400'}
              fill={detected ? '#0369A1' : '#64748B'}
            >
              {sensorNames[idx]}
            </text>
          </g>
        );
      }

      if (road.id === 'south') {
        const y = 420 + offset;
        return (
          <g key={`ir-s-${idx}`}>
            <line
              x1={396}
              y1={y}
              x2={446}
              y2={y}
              stroke={activeColor}
              strokeWidth={detected ? 2 : 1.2}
              strokeDasharray={detected ? undefined : '3 3'}
              opacity={beamOpacity}
            />
            <rect
              x={448}
              y={y - 4}
              width={8}
              height={8}
              rx={1.5}
              fill={detected ? '#0284C7' : '#CBD5E1'}
              stroke="#0F172A"
              strokeWidth={0.7}
            />
            <text
              x={462}
              y={y + 3}
              textAnchor="start"
              fontSize="8.5"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={detected ? '600' : '400'}
              fill={detected ? '#0369A1' : '#64748B'}
            >
              {sensorNames[idx]}
            </text>
          </g>
        );
      }

      if (road.id === 'east') {
        const x = 474 + offset;
        return (
          <g key={`ir-e-${idx}`}>
            <line
              x1={x}
              y1={264}
              x2={x}
              y2={314}
              stroke={activeColor}
              strokeWidth={detected ? 2 : 1.2}
              strokeDasharray={detected ? undefined : '3 3'}
              opacity={beamOpacity}
            />
            <rect
              x={x - 4}
              y={254}
              width={8}
              height={8}
              rx={1.5}
              fill={detected ? '#0284C7' : '#CBD5E1'}
              stroke="#0F172A"
              strokeWidth={0.7}
            />
            <text
              x={x}
              y={248}
              textAnchor="middle"
              fontSize="8.5"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={detected ? '600' : '400'}
              fill={detected ? '#0369A1' : '#64748B'}
            >
              {sensorNames[idx]}
            </text>
          </g>
        );
      }

      // West
      const x = 284 - offset;
      return (
        <g key={`ir-w-${idx}`}>
          <line
            x1={x}
            y1={346}
            x2={x}
            y2={396}
            stroke={activeColor}
            strokeWidth={detected ? 2 : 1.2}
            strokeDasharray={detected ? undefined : '3 3'}
            opacity={beamOpacity}
          />
          <rect
            x={x - 4}
            y={398}
            width={8}
            height={8}
            rx={1.5}
            fill={detected ? '#0284C7' : '#CBD5E1'}
            stroke="#0F172A"
            strokeWidth={0.7}
          />
          <text
            x={x}
            y={416}
            textAnchor="middle"
            fontSize="8.5"
            fontFamily="IBM Plex Mono, monospace"
            fontWeight={detected ? '600' : '400'}
            fill={detected ? '#0369A1' : '#64748B'}
          >
            {sensorNames[idx]}
          </text>
        </g>
      );
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Four-Road Intersection &amp; IR Sensor Stage
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Click any road on the diagram or adjust counts in the control panel to observe Arduino green-time scaling
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-600 tabular-nums">
          <span>
            Mode:{' '}
            <strong className="font-semibold text-slate-900">
              {mode === 'density' ? 'IR Density Adaptive' : 'Fixed 10s Timer'}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Active:{' '}
            <strong className="font-semibold text-slate-900">
              {activeRoad.label} ({activeRoad.signal})
            </strong>
          </span>
        </div>
      </div>

      {/* Main SVG Canvas */}
      <div className="relative w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
        <svg
          viewBox="0 0 760 660"
          className="w-full h-auto block select-none"
          role="img"
          aria-label="Interactive four-road traffic intersection with IR vehicle sensors and Arduino signal controller"
        >
          {/* Subtle architectural ground grid */}
          <defs>
            <pattern
              id="grid-minor"
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="0.6"
              />
            </pattern>
          </defs>
          <rect width="760" height="660" fill="#F8FAFC" />
          <rect width="760" height="660" fill="url(#grid-minor)" />

          {/* Road Asphalt Surfaces */}
          {/* North-South Road */}
          <rect x={310} y={10} width={140} height={640} fill="#1E293B" />
          {/* East-West Road */}
          <rect x={20} y={260} width={720} height={140} fill="#1E293B" />
          {/* Center Junction Box */}
          <rect x={310} y={260} width={140} height={140} fill="#263347" />

          {/* Road Curbs */}
          <rect
            x={306}
            y={10}
            width={4}
            height={250}
            fill="#CBD5E1"
          />
          <rect
            x={450}
            y={10}
            width={4}
            height={250}
            fill="#CBD5E1"
          />
          <rect
            x={306}
            y={400}
            width={4}
            height={250}
            fill="#CBD5E1"
          />
          <rect
            x={450}
            y={400}
            width={4}
            height={250}
            fill="#CBD5E1"
          />
          <rect x={20} y={256} width={290} height={4} fill="#CBD5E1" />
          <rect x={450} y={256} width={290} height={4} fill="#CBD5E1" />
          <rect x={20} y={400} width={290} height={4} fill="#CBD5E1" />
          <rect x={450} y={400} width={290} height={4} fill="#CBD5E1" />

          {/* Lane Center Dividers */}
          <line
            x1={380}
            y1={16}
            x2={380}
            y2={245}
            stroke="#FBBF24"
            strokeWidth={2}
            strokeDasharray="10 10"
          />
          <line
            x1={380}
            y1={415}
            x2={380}
            y2={644}
            stroke="#FBBF24"
            strokeWidth={2}
            strokeDasharray="10 10"
          />
          <line
            x1={26}
            y1={330}
            x2={295}
            y2={330}
            stroke="#FBBF24"
            strokeWidth={2}
            strokeDasharray="10 10"
          />
          <line
            x1={465}
            y1={330}
            x2={734}
            y2={330}
            stroke="#FBBF24"
            strokeWidth={2}
            strokeDasharray="10 10"
          />

          {/* Stop Lines */}
          <line
            x1={312}
            y1={250}
            x2={378}
            y2={250}
            stroke="#F8FAFC"
            strokeWidth={3.5}
          />
          <line
            x1={382}
            y1={410}
            x2={448}
            y2={410}
            stroke="#F8FAFC"
            strokeWidth={3.5}
          />
          <line
            x1={460}
            y1={262}
            x2={460}
            y2={328}
            stroke="#F8FAFC"
            strokeWidth={3.5}
          />
          <line
            x1={300}
            y1={332}
            x2={300}
            y2={398}
            stroke="#F8FAFC"
            strokeWidth={3.5}
          />

          {/* Direction Arrows */}
          <text
            x={345}
            y={242}
            textAnchor="middle"
            fill="#94A3B8"
            fontSize="11"
            fontWeight="600"
          >
            ↓
          </text>
          <text
            x={415}
            y={426}
            textAnchor="middle"
            fill="#94A3B8"
            fontSize="11"
            fontWeight="600"
          >
            ↑
          </text>
          <text
            x={472}
            y={298}
            textAnchor="middle"
            fill="#94A3B8"
            fontSize="11"
            fontWeight="600"
          >
            ←
          </text>
          <text
            x={288}
            y={368}
            textAnchor="middle"
            fill="#94A3B8"
            fontSize="11"
            fontWeight="600"
          >
            →
          </text>

          {/* Clickable Road Hit Zones */}
          <rect
            x={310}
            y={10}
            width={70}
            height={240}
            fill={selectedRoadId === 'north' ? 'rgba(14,165,233,0.12)' : 'transparent'}
            className="cursor-pointer"
            onClick={() => onSelectRoad('north')}
          />
          <rect
            x={460}
            y={260}
            width={280}
            height={70}
            fill={selectedRoadId === 'east' ? 'rgba(14,165,233,0.12)' : 'transparent'}
            className="cursor-pointer"
            onClick={() => onSelectRoad('east')}
          />
          <rect
            x={380}
            y={410}
            width={70}
            height={240}
            fill={selectedRoadId === 'south' ? 'rgba(14,165,233,0.12)' : 'transparent'}
            className="cursor-pointer"
            onClick={() => onSelectRoad('south')}
          />
          <rect
            x={20}
            y={330}
            width={280}
            height={70}
            fill={selectedRoadId === 'west' ? 'rgba(14,165,233,0.12)' : 'transparent'}
            className="cursor-pointer"
            onClick={() => onSelectRoad('west')}
          />

          {/* IR Sensor Beams */}
          {roads.map((road) => renderIRBeams(road))}

          {/* Vehicles */}
          {roads.map((road) => renderVehicles(road))}

          {/* Circuit Signal Traces from Active Road IR Sensors to Arduino Hub (Top-Left Quadrant) */}
          <path
            d="M 294 232 L 245 232 L 245 145 L 224 145"
            fill="none"
            stroke={byId.north.sensors.ir1 ? '#0284C7' : '#CBD5E1'}
            strokeWidth={byId.north.sensors.ir1 ? 2 : 1.2}
            strokeDasharray={byId.north.sensors.ir1 ? '5 3' : undefined}
          />
          <path
            d="M 294 330 L 265 330 L 265 165 L 224 165"
            fill="none"
            stroke={byId.west.sensors.ir1 ? '#0284C7' : '#CBD5E1'}
            strokeWidth={byId.west.sensors.ir1 ? 2 : 1.2}
            strokeDasharray={byId.west.sensors.ir1 ? '5 3' : undefined}
          />

          {/* QUADRANT 1 (Top-Left): Arduino UNO Controller Box */}
          <g transform="translate(20, 20)">
            <rect
              width={210}
              height={176}
              rx={8}
              fill="#FFFFFF"
              stroke="#CBD5E1"
              strokeWidth={1.2}
            />
            <rect
              x={0}
              y={0}
              width={210}
              height={32}
              rx={8}
              fill="#0F172A"
            />
            <rect x={0} y={20} width={210} height={12} fill="#0F172A" />
            <text
              x={12}
              y={20}
              fill="#FFFFFF"
              fontSize="11"
              fontWeight="600"
              fontFamily="Outfit, sans-serif"
            >
              Arduino UNO Controller
            </text>
            <text
              x={198}
              y={20}
              textAnchor="end"
              fill="#38BDF8"
              fontSize="9.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              {mode === 'density' ? 'DENSITY' : 'FIXED'}
            </text>

            <text
              x={12}
              y={52}
              fill="#475569"
              fontSize="10"
              fontWeight="600"
            >
              Active Signal: {activeRoad.label} ({activeRoad.signal})
            </text>

            {/* Live Pin Matrix for Active Road */}
            <rect
              x={12}
              y={62}
              width={186}
              height={46}
              rx={5}
              fill="#F8FAFC"
              stroke="#E2E8F0"
            />
            <text
              x={20}
              y={78}
              fill="#0F172A"
              fontSize="9.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              IR Pins [{activeRoad.irPins.join(', ')}]
            </text>
            <text
              x={20}
              y={96}
              fill="#0369A1"
              fontSize="9.5"
              fontWeight="600"
              fontFamily="IBM Plex Mono, monospace"
            >
              IR1:{activeRoad.sensors.ir1 ? '1' : '0'} · IR2:
              {activeRoad.sensors.ir2 ? '1' : '0'} · IR3:
              {activeRoad.sensors.ir3 ? '1' : '0'} → {activeRoad.allocatedGreen}s
            </text>

            {/* Decision Summary */}
            <text
              x={12}
              y={128}
              fill="#475569"
              fontSize="10"
            >
              Detected Level:{' '}
              <tspan fill="#0F172A" fontWeight="600">
                {getDensityLabel(activeRoad.density)}
              </tspan>
            </text>
            <text
              x={12}
              y={145}
              fill="#475569"
              fontSize="10"
              fontFamily="IBM Plex Mono, monospace"
            >
              LED Out: R={activeRoad.ledPins.red} Y={activeRoad.ledPins.yellow}{' '}
              G={activeRoad.ledPins.green}
            </text>
            <text
              x={12}
              y={162}
              fill="#64748B"
              fontSize="9.5"
            >
              {flowBehavior === 'steady'
                ? 'Queue held at target density'
                : 'Live clearing reduces queue'}
            </text>
          </g>

          {/* QUADRANT 2 (Top-Right): IR Sensor Threshold Rules */}
          <g transform="translate(520, 20)">
            <rect
              width={220}
              height={176}
              rx={8}
              fill="#FFFFFF"
              stroke="#CBD5E1"
              strokeWidth={1.2}
            />
            <text
              x={14}
              y={24}
              fill="#0F172A"
              fontSize="11.5"
              fontWeight="600"
              fontFamily="Outfit, sans-serif"
            >
              IR Density Timing Rules
            </text>
            <line
              x1={14}
              y1={34}
              x2={206}
              y2={34}
              stroke="#E2E8F0"
              strokeWidth={1}
            />

            {[
              {
                label: 'IR1 + IR2 + IR3 (9+ cars)',
                time: mode === 'density' ? '14s Green' : '10s Fixed',
                active: activeRoad.density === 'HIGH',
              },
              {
                label: 'IR1 + IR2 (4–8 cars)',
                time: mode === 'density' ? '8s Green' : '10s Fixed',
                active: activeRoad.density === 'MEDIUM',
              },
              {
                label: 'IR1 only (1–3 cars)',
                time: mode === 'density' ? '4s Green' : '10s Fixed',
                active: activeRoad.density === 'LOW',
              },
              {
                label: 'No IR trigger (0 cars)',
                time:
                  mode === 'density'
                    ? skipEmpty
                      ? 'Skipped'
                      : '2s Clear'
                    : '10s Wasted',
                active: activeRoad.density === 'EMPTY',
              },
            ].map((row, idx) => (
              <g key={row.label} transform={`translate(14, ${46 + idx * 30})`}>
                <rect
                  width={192}
                  height={24}
                  rx={4}
                  fill={row.active ? '#F0F9FF' : '#F8FAFC'}
                  stroke={row.active ? '#38BDF8' : '#E2E8F0'}
                />
                <text
                  x={8}
                  y={15.5}
                  fontSize="9.5"
                  fill="#334155"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {row.label}
                </text>
                <text
                  x={184}
                  y={15.5}
                  textAnchor="end"
                  fontSize="9.5"
                  fontWeight="600"
                  fill={row.active ? '#0369A1' : '#0F172A'}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {row.time}
                </text>
              </g>
            ))}
          </g>

          {/* QUADRANT 3 (Bottom-Left): All 4 Roads Quick Density Overview */}
          <g transform="translate(20, 464)">
            <rect
              width={220}
              height={176}
              rx={8}
              fill="#FFFFFF"
              stroke="#CBD5E1"
              strokeWidth={1.2}
            />
            <text
              x={14}
              y={24}
              fill="#0F172A"
              fontSize="11.5"
              fontWeight="600"
              fontFamily="Outfit, sans-serif"
            >
              Road Allocation Summary
            </text>
            <line
              x1={14}
              y1={34}
              x2={206}
              y2={34}
              stroke="#E2E8F0"
              strokeWidth={1}
            />
            {roads.map((r, idx) => {
              const isAct = r.id === activeRoadId;
              return (
                <g
                  key={r.id}
                  transform={`translate(14, ${46 + idx * 30})`}
                  className="cursor-pointer"
                  onClick={() => onSelectRoad(r.id)}
                >
                  <rect
                    width={192}
                    height={24}
                    rx={4}
                    fill={isAct ? '#ECFDF5' : '#F8FAFC'}
                    stroke={isAct ? '#10B981' : '#E2E8F0'}
                  />
                  <text
                    x={8}
                    y={15.5}
                    fontSize="9.5"
                    fontWeight="600"
                    fill="#0F172A"
                  >
                    {r.label} · {r.vehicles} cars
                  </text>
                  <text
                    x={184}
                    y={15.5}
                    textAnchor="end"
                    fontSize="9.5"
                    fontWeight="600"
                    fontFamily="IBM Plex Mono, monospace"
                    fill={
                      r.signal === 'GREEN'
                        ? '#15803D'
                        : r.signal === 'YELLOW'
                        ? '#B45309'
                        : '#64748B'
                    }
                  >
                    {r.allocatedGreen === 0
                      ? 'SKIP'
                      : `${r.allocatedGreen}s ${r.signal === 'RED' ? 'Plan' : r.signal}`}
                  </text>
                </g>
              );
            })}
          </g>

          {/* QUADRANT 4 (Bottom-Right): Signal Flow Sequence */}
          <g transform="translate(520, 464)">
            <rect
              width={220}
              height={176}
              rx={8}
              fill="#FFFFFF"
              stroke="#CBD5E1"
              strokeWidth={1.2}
            />
            <text
              x={14}
              y={24}
              fill="#0F172A"
              fontSize="11.5"
              fontWeight="600"
              fontFamily="Outfit, sans-serif"
            >
              Real-Time Execution Loop
            </text>
            <line
              x1={14}
              y1={34}
              x2={206}
              y2={34}
              stroke="#E2E8F0"
              strokeWidth={1}
            />
            {[
              '1. IR sensors detect vehicle queue',
              '2. Signals sent to Arduino UNO pins',
              '3. Controller assigns Green seconds',
              '4. Green → 3s Yellow → Red cycle',
            ].map((step, i) => (
              <g key={step} transform={`translate(14, ${48 + i * 30})`}>
                <rect
                  width={192}
                  height={23}
                  rx={4}
                  fill="#F8FAFC"
                  stroke="#E2E8F0"
                />
                <text
                  x={8}
                  y={15}
                  fontSize="9.5"
                  fill="#334155"
                >
                  {step}
                </text>
              </g>
            ))}
          </g>

          {/* 4 Traffic Signal Heads positioned cleanly at each corner of the intersection */}
          <SignalHead
            x={272}
            y={178}
            signal={byId.north.signal}
            label="R1 North"
            countdown={byId.north.remainingSeconds}
            vertical={true}
          />
          <SignalHead
            x={468}
            y={184}
            signal={byId.east.signal}
            label="R2 East"
            countdown={byId.east.remainingSeconds}
            vertical={false}
          />
          <SignalHead
            x={466}
            y={408}
            signal={byId.south.signal}
            label="R3 South"
            countdown={byId.south.remainingSeconds}
            vertical={true}
          />
          <SignalHead
            x={224}
            y={416}
            signal={byId.west.signal}
            label="R4 West"
            countdown={byId.west.remainingSeconds}
            vertical={false}
          />
        </svg>

        {/* Direct Quick-Adjust Overlay Buttons for each road */}
        <div className="bg-white border-t border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-medium text-slate-600">
            Quick vehicle density adjust:
          </span>
          <div className="flex flex-wrap items-center gap-3">
            {roads.map((road) => (
              <div
                key={road.id}
                className="flex items-center gap-1.5 border border-slate-200 rounded-lg px-2.5 py-1 bg-slate-50"
              >
                <span className="text-xs font-semibold text-slate-800 whitespace-nowrap">
                  {road.label}
                </span>
                <button
                  type="button"
                  onClick={() => onAdjustVehicles(road.id, -1)}
                  disabled={road.vehicles <= 0}
                  aria-label={`Remove vehicle from ${road.label}`}
                  className="p-1 rounded hover:bg-slate-200 disabled:opacity-40 text-slate-700 transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-mono font-semibold text-slate-900 w-5 text-center tabular-nums">
                  {road.vehicles}
                </span>
                <button
                  type="button"
                  onClick={() => onAdjustVehicles(road.id, 1)}
                  disabled={road.vehicles >= 15}
                  aria-label={`Add vehicle to ${road.label}`}
                  className="p-1 rounded hover:bg-slate-200 disabled:opacity-40 text-slate-700 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
