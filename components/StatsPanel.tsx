"use client";

import { SavedThrow } from './Dashboard';
import { formatDistance } from '../utils/geo';
import { Trophy, TrendingUp, Award, Disc, Compass } from 'lucide-react';

interface StatsPanelProps {
  throws: SavedThrow[];
  unit: 'ft' | 'm';
}

export default function StatsPanel({ throws, unit }: StatsPanelProps) {
  // 1. Calculations
  const totalThrows = throws.length;

  const distances = throws.map((t) => t.distance);
  const longestMeters = totalThrows > 0 ? Math.max(...distances) : 0;
  const averageMeters =
    totalThrows > 0 ? distances.reduce((a, b) => a + b, 0) / totalThrows : 0;

  // 2. Categories Distribution
  const categoriesCount = throws.reduce(
    (acc, curr) => {
      const cat = curr.discCategory || 'unspecified';
      acc[cat] = (acc[cat] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const drivers = categoriesCount['driver'] || 0;
  const midranges = categoriesCount['midrange'] || 0;
  const putters = categoriesCount['putter'] || 0;
  const unspecifiedCat = (categoriesCount['unspecified'] || 0) + (categoriesCount['other'] || 0);

  const driverPct = totalThrows > 0 ? Math.round((drivers / totalThrows) * 100) : 0;
  const midrangePct = totalThrows > 0 ? Math.round((midranges / totalThrows) * 100) : 0;
  const putterPct = totalThrows > 0 ? Math.round((putters / totalThrows) * 100) : 0;
  const unspecifiedPct = totalThrows > 0 ? Math.round((unspecifiedCat / totalThrows) * 100) : 0;

  // 3. Throw Types Distribution
  const typesCount = throws.reduce(
    (acc, curr) => {
      const type = curr.throwType || 'unspecified';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const backhands = typesCount['backhand'] || 0;
  const forehands = typesCount['forehand'] || 0;
  const putts = typesCount['putt'] || 0;
  const unspecifiedType = (typesCount['unspecified'] || 0) + (typesCount['other'] || 0) + (typesCount['overhand'] || 0);

  const backhandPct = totalThrows > 0 ? Math.round((backhands / totalThrows) * 100) : 0;
  const forehandPct = totalThrows > 0 ? Math.round((forehands / totalThrows) * 100) : 0;
  const puttPct = totalThrows > 0 ? Math.round((putts / totalThrows) * 100) : 0;
  const unspecifiedTypePct = totalThrows > 0 ? Math.round((unspecifiedType / totalThrows) * 100) : 0;

  return (
    <div className="flex flex-col h-full bg-zinc-950 text-zinc-100 p-4 pb-28 overflow-y-auto">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-teal-400 to-emerald-400 bg-clip-text text-transparent">
          Analytics
        </h2>
        <p className="text-zinc-500 text-xs mt-0.5">Insights and personal milestones</p>
      </div>

      {totalThrows === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center py-16 px-4 bg-zinc-900/40 border border-zinc-900 rounded-2xl">
          <div className="h-16 w-16 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-500 mb-4">
            <Trophy className="h-7 w-7 text-zinc-600" />
          </div>
          <h3 className="text-base font-semibold text-zinc-300">No stats available</h3>
          <p className="text-zinc-500 text-xs max-w-[240px] mt-1.5 leading-relaxed">
            Your throw statistics will appear here after you save throw records.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {/* Key Metrics Cards */}
          <div className="grid grid-cols-2 gap-3">
            {/* Personal Best Card */}
            <div className="col-span-2 bg-gradient-to-br from-amber-500/10 to-yellow-500/5 border border-amber-500/20 rounded-2xl p-4 flex items-center gap-4 relative overflow-hidden shadow-lg">
              <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 opacity-5 pointer-events-none">
                <Trophy className="h-32 w-32 text-amber-500" />
              </div>

              <div className="h-12 w-12 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-400 shrink-0 border border-amber-500/30">
                <Trophy className="h-6 w-6" />
              </div>
              <div>
                <span className="text-zinc-500 text-[11px] font-bold uppercase tracking-wider block">Personal Best</span>
                <span className="text-3xl font-black font-mono tracking-tight text-white block mt-0.5">
                  {formatDistance(longestMeters, unit)}
                </span>
              </div>
            </div>

            {/* Average Distance Card */}
            <div className="bg-zinc-900/60 border border-zinc-900 rounded-2xl p-4 flex flex-col gap-2 shadow-lg">
              <div className="h-9 w-9 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <span className="text-zinc-500 text-[10px] font-bold uppercase tracking-wider block">Average</span>
                <span className="text-xl font-bold font-mono tracking-tight text-zinc-100 block mt-0.5">
                  {formatDistance(averageMeters, unit)}
                </span>
              </div>
            </div>

            {/* Total Throws Card */}
            <div className="bg-zinc-900/60 border border-zinc-900 rounded-2xl p-4 flex flex-col gap-2 shadow-lg">
              <div className="h-9 w-9 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <span className="text-zinc-500 text-[10px] font-bold uppercase tracking-wider block">Total Logged</span>
                <span className="text-xl font-bold font-mono tracking-tight text-zinc-100 block mt-0.5">
                  {totalThrows} {totalThrows === 1 ? 'throw' : 'throws'}
                </span>
              </div>
            </div>
          </div>

          {/* Disc Category Distribution */}
          <div className="bg-zinc-900/40 border border-zinc-900 rounded-2xl p-4 shadow-lg">
            <h3 className="text-sm font-bold tracking-tight text-zinc-300 flex items-center gap-2 mb-4">
              <Disc className="h-4 w-4 text-teal-400" />
              <span>Disc Type Distribution</span>
            </h3>

            <div className="flex flex-col gap-3.5">
              {/* Driver Bar */}
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-purple-400">Drivers ({drivers})</span>
                  <span className="text-zinc-400 font-mono">{driverPct}%</span>
                </div>
                <div className="w-full bg-zinc-950 h-2 rounded-full overflow-hidden border border-zinc-900">
                  <div
                    className="bg-purple-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${driverPct}%` }}
                  />
                </div>
              </div>

              {/* Midrange Bar */}
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-blue-400">Midranges ({midranges})</span>
                  <span className="text-zinc-400 font-mono">{midrangePct}%</span>
                </div>
                <div className="w-full bg-zinc-950 h-2 rounded-full overflow-hidden border border-zinc-900">
                  <div
                    className="bg-blue-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${midrangePct}%` }}
                  />
                </div>
              </div>

              {/* Putter Bar */}
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-emerald-400">Putters ({putters})</span>
                  <span className="text-zinc-400 font-mono">{putterPct}%</span>
                </div>
                <div className="w-full bg-zinc-950 h-2 rounded-full overflow-hidden border border-zinc-900">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${putterPct}%` }}
                  />
                </div>
              </div>

              {/* Other Bar */}
              {unspecifiedCat > 0 && (
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-zinc-400">Other/Not Specified ({unspecifiedCat})</span>
                    <span className="text-zinc-400 font-mono">{unspecifiedPct}%</span>
                  </div>
                  <div className="w-full bg-zinc-950 h-2 rounded-full overflow-hidden border border-zinc-900">
                    <div
                      className="bg-zinc-650 h-full rounded-full transition-all duration-500"
                      style={{ width: `${unspecifiedPct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Shot Selection Profile */}
          <div className="bg-zinc-900/40 border border-zinc-900 rounded-2xl p-4 shadow-lg">
            <h3 className="text-sm font-bold tracking-tight text-zinc-300 flex items-center gap-2 mb-4">
              <Compass className="h-4 w-4 text-emerald-400" />
              <span>Shot Selection Profile</span>
            </h3>

            <div className="flex flex-col gap-3.5">
              {/* Backhand Bar */}
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-zinc-300">Backhand ({backhands})</span>
                  <span className="text-zinc-400 font-mono">{backhandPct}%</span>
                </div>
                <div className="w-full bg-zinc-950 h-2 rounded-full overflow-hidden border border-zinc-900">
                  <div
                    className="bg-teal-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${backhandPct}%` }}
                  />
                </div>
              </div>

              {/* Forehand Bar */}
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-zinc-300">Forehand ({forehands})</span>
                  <span className="text-zinc-400 font-mono">{forehandPct}%</span>
                </div>
                <div className="w-full bg-zinc-950 h-2 rounded-full overflow-hidden border border-zinc-900">
                  <div
                    className="bg-sky-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${forehandPct}%` }}
                  />
                </div>
              </div>

              {/* Putt Bar */}
              {putts > 0 && (
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-zinc-300">Putt ({putts})</span>
                    <span className="text-zinc-400 font-mono">{puttPct}%</span>
                  </div>
                  <div className="w-full bg-zinc-950 h-2 rounded-full overflow-hidden border border-zinc-900">
                    <div
                      className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${puttPct}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Other Bar */}
              {unspecifiedType > 0 && (
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-zinc-400 font-medium">Other/Not Specified ({unspecifiedType})</span>
                    <span className="text-zinc-400 font-mono">{unspecifiedTypePct}%</span>
                  </div>
                  <div className="w-full bg-zinc-950 h-2 rounded-full overflow-hidden border border-zinc-900">
                    <div
                      className="bg-zinc-650 h-full rounded-full transition-all duration-500"
                      style={{ width: `${unspecifiedTypePct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
