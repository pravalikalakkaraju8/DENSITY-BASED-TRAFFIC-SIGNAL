import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { ARDUINO_SKETCH } from '../utils/trafficLogic';

export const ArduinoCodeViewer: React.FC = () => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(ARDUINO_SKETCH);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      id="arduino-code"
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col gap-5 scroll-mt-20"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">
            02. Arduino Controller Firmware
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Upload-ready C++ sketch implementing four-road IR sensor polling,
            proportional green-light timing (14s / 8s / 4s), empty-road
            skipping, and 3-second yellow transitions.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-700" />
              Copied Sketch
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              Copy Arduino Code
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 rounded-lg border border-slate-200 bg-slate-900 text-slate-100 overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between text-xs font-mono text-slate-400">
            <span>density_traffic_4way.ino</span>
            <span>Arduino C++</span>
          </div>
          <pre className="p-4 text-xs font-mono leading-relaxed overflow-x-auto max-h-[430px] text-slate-200">
            <code>{ARDUINO_SKETCH}</code>
          </pre>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
            <h3 className="text-sm font-semibold text-slate-900 mb-2">
              How the Decision Loop Works
            </h3>
            <ol className="space-y-2.5 text-xs text-slate-600 leading-relaxed list-decimal list-inside">
              <li>
                <strong className="text-slate-900">IR Beam Reflection:</strong>{' '}
                Each active-low IR module returns <code className="font-mono text-slate-900">LOW</code> when vehicles occupy that lane segment.
              </li>
              <li>
                <strong className="text-slate-900">Priority Scaling:</strong>{' '}
                Checking the furthest sensor (<code className="font-mono text-slate-900">irFar</code>) first grants 14s to congested lanes before checking mid (8s) or near (4s).
              </li>
              <li>
                <strong className="text-slate-900">Zero-Waste Skip:</strong>{' '}
                If no sensor detects a vehicle, the controller skips that road completely and jumps to the next busy lane.
              </li>
              <li>
                <strong className="text-slate-900">Safe Interlock:</strong>{' '}
                Before activating any Green LED, all three opposing roads are forced Red, followed by a 3s Yellow clearance interval.
              </li>
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
};
