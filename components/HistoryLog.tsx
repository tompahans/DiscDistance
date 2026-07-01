"use client";

import { SavedThrow } from './Dashboard';
import { formatDistance } from '../utils/geo';
import { playDeleteSound } from '../utils/audio';
import { Calendar, Trash2, Map, Disc, Compass, FileText, ChevronRight } from 'lucide-react';
import { useState } from 'react';

interface HistoryLogProps {
  throws: SavedThrow[];
  onDeleteThrow: (id: string) => void;
  onSelectThrow: (t: SavedThrow) => void;
  unit: 'ft' | 'm';
  onClearAll: () => void;
}

export default function HistoryLog({
  throws,
  onDeleteThrow,
  onSelectThrow,
  unit,
  onClearAll,
}: HistoryLogProps) {
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Delete this throw record?")) {
      playDeleteSound();
      onDeleteThrow(id);
    }
  };

  const handleClearAll = () => {
    if (showClearConfirm) {
      onClearAll();
      setShowClearConfirm(false);
    } else {
      setShowClearConfirm(true);
    }
  };

  const getCategoryColor = (cat?: string) => {
    switch (cat) {
      case 'driver':
        return 'bg-purple-500/10 text-purple-600 dark:bg-purple-500/20 dark:text-purple-400 border-purple-500/20';
      case 'midrange':
        return 'bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 border-blue-500/20';
      case 'putter':
        return 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400 border-emerald-500/20';
      default:
        return 'bg-zinc-500/10 text-zinc-600 dark:bg-zinc-500/20 dark:text-zinc-400 border-zinc-500/20';
    }
  };

  const getThrowTypeLabel = (type?: string) => {
    if (!type) return '';
    return type.charAt(0).toUpperCase() + type.slice(1);
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950 text-zinc-100 p-4 pb-28 overflow-y-auto">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
            Throw Log
          </h2>
          <p className="text-zinc-500 text-xs mt-0.5">Your recorded history ({throws.length} throws)</p>
        </div>

        {throws.length > 0 && (
          <button
            onClick={handleClearAll}
            className={`text-xs py-1.5 px-3 rounded-lg border transition-all duration-200 font-medium ${
              showClearConfirm
                ? 'bg-rose-500 border-rose-600 text-white animate-pulse'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-rose-400 hover:border-rose-500/30'
            }`}
          >
            {showClearConfirm ? 'Confirm Clear?' : 'Clear All'}
          </button>
        )}
      </div>

      {showClearConfirm && (
        <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center justify-between text-xs text-rose-300 animate-fadeIn">
          <span>Are you sure you want to permanently delete all throw records?</span>
          <button
            onClick={() => setShowClearConfirm(false)}
            className="text-zinc-400 underline hover:text-white px-2 py-1"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Empty State */}
      {throws.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center py-16 px-4 bg-zinc-900/40 border border-zinc-900 rounded-2xl">
          <div className="h-16 w-16 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-500 mb-4">
            <Compass className="h-7 w-7 animate-pulse text-teal-500" />
          </div>
          <h3 className="text-base font-semibold text-zinc-300">No throws logged</h3>
          <p className="text-zinc-500 text-xs max-w-[240px] mt-1.5 leading-relaxed">
            Record distances by pinning start and end points in the map view.
          </p>
        </div>
      ) : (
        /* Throws List */
        <div className="flex flex-col gap-3">
          {throws.map((t) => {
            const date = new Date(t.timestamp);
            const dateString = date.toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });
            const timeString = date.toLocaleTimeString(undefined, {
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <div
                key={t.id}
                onClick={() => onSelectThrow(t)}
                className="group relative flex flex-col bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-900 hover:border-zinc-800 rounded-2xl p-4 transition-all duration-200 cursor-pointer shadow-lg active:scale-[0.99]"
              >
                {/* Distance Badge & Delete Button */}
                <div className="flex justify-between items-start">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-black font-mono tracking-tight text-white">
                      {formatDistance(t.distance, unit).split(' ')[0]}
                    </span>
                    <span className="text-xs font-semibold text-zinc-500 uppercase">
                      {unit === 'ft' ? 'Feet' : 'Meters'}
                    </span>
                  </div>

                  <button
                    onClick={(e) => handleDelete(t.id, e)}
                    className="p-2 rounded-xl bg-zinc-900 border border-zinc-850 text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 hover:border-rose-500/20 active:scale-90 transition-all"
                    title="Delete throw"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Details Row */}
                <div className="flex flex-wrap gap-2 mt-3 items-center text-xs text-zinc-400">
                  {/* Category */}
                  {t.discCategory && (
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider ${getCategoryColor(t.discCategory)}`}>
                      {t.discCategory}
                    </span>
                  )}
                  {/* Disc Name */}
                  {t.discName && (
                    <span className="flex items-center gap-1 bg-zinc-850 px-2 py-0.5 rounded-lg border border-zinc-800 text-[11px] font-medium text-zinc-300">
                      <Disc className="h-3 w-3 text-teal-400" />
                      {t.discName}
                    </span>
                  )}
                  {/* Throw Type */}
                  {t.throwType && (
                    <span className="flex items-center gap-1 bg-zinc-850 px-2 py-0.5 rounded-lg border border-zinc-800 text-[11px] font-medium text-zinc-300">
                      <Compass className="h-3 w-3 text-emerald-400" />
                      {getThrowTypeLabel(t.throwType)}
                    </span>
                  )}
                </div>

                {/* Notes */}
                {t.notes && (
                  <p className="text-xs text-zinc-400 bg-zinc-950/40 p-2.5 rounded-xl mt-3 border border-zinc-900/50 flex items-start gap-1.5 italic font-sans leading-relaxed">
                    <FileText className="h-3.5 w-3.5 mt-0.5 text-zinc-600 shrink-0" />
                    <span>&ldquo;{t.notes}&rdquo;</span>
                  </p>
                )}

                {/* Footer Meta */}
                <div className="flex justify-between items-center mt-3 pt-3 border-t border-zinc-900/60 text-[11px] text-zinc-500">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {dateString} at {timeString}
                  </span>
                  
                  <span className="flex items-center gap-0.5 text-teal-500 font-semibold group-hover:translate-x-0.5 transition-transform">
                    <Map className="h-3 w-3 mr-0.5" />
                    View on Map
                    <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
