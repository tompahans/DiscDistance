/* eslint-disable react-hooks/purity */
"use client";

import { useState, useEffect } from 'react';
import DiscgolfMap from './DiscgolfMap';
import HistoryLog from './HistoryLog';
import StatsPanel from './StatsPanel';
import { getDistance, formatDistance, getAccuracyColor } from '../utils/geo';
import { playPinStartSound, playPinEndSound, playSaveSound } from '../utils/audio';
import { Map, List, BarChart3, AlertTriangle, Compass, Save, RefreshCw, X, Disc } from 'lucide-react';

export interface SavedThrow {
  id: string;
  timestamp: number;
  distance: number; // in meters
  startPin: [number, number];
  endPin: [number, number];
  discName?: string;
  discCategory?: 'driver' | 'midrange' | 'putter' | 'other';
  throwType?: 'backhand' | 'forehand' | 'overhand' | 'putt' | 'other';
  notes?: string;
}

export default function Dashboard() {
  // --- Geolocation State ---
  const [currentLocation, setCurrentLocation] = useState<[number, number] | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // --- App State ---
  const [startPin, setStartPin] = useState<[number, number] | null>(null);
  const [endPin, setEndPin] = useState<[number, number] | null>(null);
  const [activePinType, setActivePinType] = useState<'start' | 'end' | null>(null);
  
  // Lazy state initializers to read from localStorage immediately if on client, avoiding SSR errors
  const [distanceUnit, setDistanceUnit] = useState<'ft' | 'm'>(() => {
    if (typeof window !== 'undefined') {
      const storedUnit = localStorage.getItem('discgolf_unit');
      if (storedUnit === 'ft' || storedUnit === 'm') {
        return storedUnit;
      }
    }
    return 'ft';
  });

  const [activeTab, setActiveTab] = useState<'track' | 'log' | 'stats'>('track');
  
  const [throws, setThrows] = useState<SavedThrow[]>(() => {
    if (typeof window !== 'undefined') {
      const storedThrows = localStorage.getItem('discgolf_throws');
      if (storedThrows) {
        try {
          return JSON.parse(storedThrows);
        } catch (e) {
          console.error("Error reading throws from localStorage:", e);
        }
      }
    }
    return [];
  });

  // --- Modal State ---
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [discName, setDiscName] = useState('');
  const [discCategory, setDiscCategory] = useState<'driver' | 'midrange' | 'putter' | 'other'>('other');
  const [throwType, setThrowType] = useState<'backhand' | 'forehand' | 'overhand' | 'putt' | 'other'>('backhand');
  const [notes, setNotes] = useState('');

  // --- Derived State ---
  let realtimeDistance: number | null = null;
  if (startPin && !endPin && currentLocation) {
    realtimeDistance = getDistance(startPin[0], startPin[1], currentLocation[0], currentLocation[1]);
  } else if (startPin && endPin) {
    realtimeDistance = getDistance(startPin[0], startPin[1], endPin[0], endPin[1]);
  }

  // --- Save to LocalStorage helpers ---
  const saveThrowsToLocalStorage = (newThrows: SavedThrow[]) => {
    setThrows(newThrows);
    localStorage.setItem('discgolf_throws', JSON.stringify(newThrows));
  };

  const handleUnitToggle = () => {
    const nextUnit = distanceUnit === 'ft' ? 'm' : 'ft';
    setDistanceUnit(nextUnit);
    localStorage.setItem('discgolf_unit', nextUnit);
  };

  // --- Start GPS Watching ---
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!navigator.geolocation) {
      setTimeout(() => {
        setGpsError("Geolocation is not supported by your browser.");
      }, 0);
      return;
    }

    const handleSuccess = (position: GeolocationPosition) => {
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      const acc = position.coords.accuracy;

      setCurrentLocation([lat, lng]);
      setAccuracy(acc);
      setGpsError(null);
    };

    const handleError = (error: GeolocationPositionError) => {
      console.warn("GPS watch position error:", error);
      switch (error.code) {
        case error.PERMISSION_DENIED:
          setGpsError("Location access denied. Please enable GPS in browser permissions.");
          break;
        case error.POSITION_UNAVAILABLE:
          setGpsError("GPS position unavailable.");
          break;
        case error.TIMEOUT:
          setGpsError("GPS tracking request timed out.");
          break;
        default:
          setGpsError("Could not lock GPS location.");
      }
    };

    const watchId = navigator.geolocation.watchPosition(handleSuccess, handleError, {
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 0,
    });

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, []);

  // --- Actions ---

  const handlePinStart = () => {
    // Pin at current GPS location or activate manual placement if GPS is not available
    if (currentLocation) {
      setStartPin(currentLocation);
      setEndPin(null);
      playPinStartSound();
    } else {
      setActivePinType('start');
    }
  };

  const handlePinEnd = () => {
    if (currentLocation) {
      setEndPin(currentLocation);
      playPinEndSound();
      setShowSaveModal(true); // Open modal automatically for premium log experience
    } else {
      setActivePinType('end');
    }
  };

  const handleManualPin = (lat: number, lng: number, type: 'start' | 'end') => {
    if (type === 'start') {
      setStartPin([lat, lng]);
      setEndPin(null);
      playPinStartSound();
    } else {
      setEndPin([lat, lng]);
      playPinEndSound();
      setShowSaveModal(true);
    }
    setActivePinType(null);
  };

  const handleReset = () => {
    setStartPin(null);
    setEndPin(null);
    setActivePinType(null);
    setShowSaveModal(false);
  };

  const handleSaveThrow = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!startPin || !endPin || realtimeDistance === null) return;

    const newThrow: SavedThrow = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: Date.now(),
      distance: realtimeDistance,
      startPin,
      endPin,
      discName: discName.trim() || undefined,
      discCategory,
      throwType,
      notes: notes.trim() || undefined,
    };

    saveThrowsToLocalStorage([newThrow, ...throws]);
    playSaveSound();
    setShowSaveModal(false);
    
    // Clear pins ready for next throw
    setStartPin(null);
    setEndPin(null);
    
    // Reset Form
    setDiscName('');
    setDiscCategory('other');
    setThrowType('backhand');
    setNotes('');
  };

  const handleSkipDetailsSave = () => {
    if (!startPin || !endPin || realtimeDistance === null) return;

    const newThrow: SavedThrow = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: Date.now(),
      distance: realtimeDistance,
      startPin,
      endPin,
    };

    saveThrowsToLocalStorage([newThrow, ...throws]);
    playSaveSound();
    setShowSaveModal(false);

    setStartPin(null);
    setEndPin(null);
  };

  const handleDeleteThrow = (id: string) => {
    const updated = throws.filter((t) => t.id !== id);
    saveThrowsToLocalStorage(updated);
  };

  const handleSelectThrow = (t: SavedThrow) => {
    setStartPin(t.startPin);
    setEndPin(t.endPin);
    setActiveTab('track');
  };

  const handleClearAllThrows = () => {
    saveThrowsToLocalStorage([]);
  };

  // GPS accuracy styling details
  const accuracyInfo = accuracy !== null ? getAccuracyColor(accuracy) : null;

  return (
    <div className="flex flex-col h-screen w-screen bg-zinc-950 font-sans select-none overflow-hidden relative">
      
      {/* 1. Main View Area */}
      <div className="flex-1 w-full relative overflow-hidden">
        
        {/* Track Tab: Render the Map */}
        {activeTab === 'track' && (
          <div className="w-full h-full relative">
            <DiscgolfMap
              currentLocation={currentLocation}
              accuracy={accuracy}
              startPin={startPin}
              endPin={endPin}
              onManualPin={handleManualPin}
              activePinType={activePinType}
            />

            {/* GPS Error / Warn Indicator */}
            {gpsError && (
              <div className="absolute top-4 left-4 right-4 z-[1000] p-3 rounded-xl bg-rose-500/90 backdrop-blur-sm border border-rose-600 text-white text-xs font-semibold flex items-center gap-2 shadow-lg animate-fadeIn">
                <AlertTriangle className="h-4.5 w-4.5 shrink-0" />
                <span className="leading-tight">{gpsError}</span>
              </div>
            )}

            {/* Top Dashboard HUD Overlay (Only visible in Track) */}
            <div className="absolute top-4 left-4 right-4 z-[999] pointer-events-none flex flex-col gap-2">
              {!gpsError && (
                <div className="flex justify-between items-center w-full">
                  {/* Accuracy Badge */}
                  <div className="pointer-events-auto">
                    {accuracyInfo ? (
                      <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border backdrop-blur-md text-xs font-semibold shadow-md ${accuracyInfo.bg} ${accuracyInfo.text} ${accuracyInfo.border}`}>
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 bg-current"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-current"></span>
                        </span>
                        <span>{accuracyInfo.label}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-zinc-800 bg-zinc-900/80 backdrop-blur-md text-zinc-400 text-xs font-semibold shadow-md animate-pulse">
                        <span>Locking GPS...</span>
                      </div>
                    )}
                  </div>

                  {/* Unit Selector */}
                  <button
                    onClick={handleUnitToggle}
                    className="pointer-events-auto flex items-center justify-center font-mono font-bold text-xs uppercase h-8 w-14 rounded-full bg-zinc-900/85 backdrop-blur-md border border-zinc-800 text-zinc-300 hover:text-white shadow-md active:scale-95 transition-all"
                  >
                    {distanceUnit === 'ft' ? 'ft' : 'm'}
                  </button>
                </div>
              )}

              {/* Real-time Distance HUD Box */}
              {startPin && (
                <div className="w-full pointer-events-auto mt-2 bg-zinc-950/80 backdrop-blur-md border border-zinc-900 rounded-2xl p-4 shadow-xl flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">
                      {endPin ? 'Throw Completed' : 'Tracking Throw Distance'}
                    </span>
                    <div className="flex items-baseline gap-1 mt-0.5">
                      <span className="text-3xl font-black font-mono tracking-tight text-white">
                        {realtimeDistance !== null ? formatDistance(realtimeDistance, distanceUnit).split(' ')[0] : '0'}
                      </span>
                      <span className="text-xs font-bold text-zinc-400 uppercase">
                        {distanceUnit === 'ft' ? 'feet' : 'meters'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 items-end text-[11px] text-zinc-400 font-medium">
                    <span className="flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                      Start Pinned
                    </span>
                    {endPin ? (
                      <span className="flex items-center gap-1 text-rose-400">
                        <span className="h-2 w-2 rounded-full bg-rose-500"></span>
                        End Pinned
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-teal-400 animate-pulse">
                        <span className="h-2 w-2 rounded-full bg-teal-400"></span>
                        Walk to disc...
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Dashboard Actions Overlay */}
            <div className="absolute bottom-24 left-4 right-4 z-[999] flex flex-col gap-3.5">
              
              {/* Primary Buttons */}
              <div className="flex gap-3">
                {/* Cancel / Reset Button (only shown if a pin is active) */}
                {startPin && (
                  <button
                    onClick={handleReset}
                    className="flex-1 h-14 rounded-2xl bg-zinc-900/90 backdrop-blur-sm border border-zinc-800 text-zinc-300 font-bold hover:text-white shadow-lg active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                  >
                    <RefreshCw className="h-4.5 w-4.5" />
                    <span>Reset</span>
                  </button>
                )}

                {/* Main Action Button */}
                {!startPin ? (
                  /* 1. Need to Pin Start */
                  <button
                    onClick={handlePinStart}
                    className="flex-[2] h-14 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-zinc-950 font-black shadow-lg shadow-teal-500/10 hover:shadow-teal-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 text-base tracking-wide"
                  >
                    <Compass className="h-5 w-5 animate-pulse" />
                    <span>Pin Start (Throw)</span>
                  </button>
                ) : !endPin ? (
                  /* 2. Need to Pin End */
                  <button
                    onClick={handlePinEnd}
                    className="flex-[2] h-14 rounded-2xl bg-gradient-to-r from-rose-500 to-pink-500 text-white font-black shadow-lg shadow-rose-500/15 hover:shadow-rose-500/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2 text-base tracking-wide"
                  >
                    <Map className="h-5 w-5" />
                    <span>Pin End (At Disc)</span>
                  </button>
                ) : (
                  /* 3. Both pins set -> Show Save options */
                  <button
                    onClick={() => setShowSaveModal(true)}
                    className="flex-[2] h-14 rounded-2xl bg-gradient-to-r from-teal-400 to-emerald-400 text-zinc-950 font-black shadow-lg hover:brightness-105 active:scale-[0.98] transition-all flex items-center justify-center gap-2 text-base tracking-wide"
                  >
                    <Save className="h-5 w-5" />
                    <span>Save Throw Log</span>
                  </button>
                )}
              </div>

              {/* Manual Pinning Fallback Option */}
              {!startPin && (
                <div className="flex justify-center">
                  <button
                    onClick={() => setActivePinType(activePinType === 'start' ? null : 'start')}
                    className={`text-[11px] font-semibold tracking-wide py-1.5 px-3.5 rounded-full border transition-all duration-200 ${
                      activePinType === 'start'
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400 animate-pulse'
                        : 'bg-zinc-900/80 backdrop-blur-sm border-zinc-800 text-zinc-400 hover:text-zinc-300'
                    }`}
                  >
                    {activePinType === 'start' ? 'Cancel Manual Mode' : 'Place Pin Manually'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* History Tab */}
        {activeTab === 'log' && (
          <HistoryLog
            throws={throws}
            onDeleteThrow={handleDeleteThrow}
            onSelectThrow={handleSelectThrow}
            unit={distanceUnit}
            onClearAll={handleClearAllThrows}
          />
        )}

        {/* Stats Tab */}
        {activeTab === 'stats' && (
          <StatsPanel throws={throws} unit={distanceUnit} />
        )}
      </div>

      {/* 2. Floating Save Modal (Details overlay) */}
      {showSaveModal && startPin && endPin && realtimeDistance !== null && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-[2000] flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handleSaveThrow}
            className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-slideUp"
          >
            {/* Modal Header */}
            <div className="p-5 border-b border-zinc-850 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">Record Throw Details</h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Distance: <strong className="text-teal-400 font-mono">{formatDistance(realtimeDistance, distanceUnit)}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="p-1.5 rounded-lg bg-zinc-950 text-zinc-400 hover:text-white border border-zinc-850"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 flex-1 overflow-y-auto space-y-4 text-sm text-zinc-300">
              {/* Disc Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <Disc className="h-3.5 w-3.5 text-teal-400" />
                  Disc Name / Model
                </label>
                <input
                  type="text"
                  value={discName}
                  onChange={(e) => setDiscName(e.target.value)}
                  placeholder="e.g. Innova Destroyer, Discraft Buzzz"
                  className="w-full h-11 px-3.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 focus:outline-none focus:border-teal-500/50"
                />
              </div>

              {/* Disc Category */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Disc Type
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(['driver', 'midrange', 'putter', 'other'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setDiscCategory(cat)}
                      className={`h-10 text-xs font-semibold rounded-xl border capitalize transition-all ${
                        discCategory === cat
                          ? 'bg-teal-500 border-teal-600 text-zinc-950'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Throw Type */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <Compass className="h-3.5 w-3.5 text-emerald-400" />
                  Throw Style
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['backhand', 'forehand', 'overhand', 'putt'] as const).map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setThrowType(style)}
                      className={`h-10 text-xs font-semibold rounded-xl border capitalize transition-all ${
                        throwType === style
                          ? 'bg-emerald-500 border-emerald-600 text-zinc-950'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Notes
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Tailwind, slight uphill, flex line"
                  rows={2}
                  className="w-full p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 focus:outline-none focus:border-teal-500/50 resize-none"
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-5 border-t border-zinc-850 flex gap-3">
              <button
                type="button"
                onClick={handleSkipDetailsSave}
                className="flex-1 h-12 bg-zinc-950 border border-zinc-850 hover:bg-zinc-900 rounded-xl text-zinc-400 hover:text-white text-xs font-bold transition-all"
              >
                Skip Details & Save
              </button>
              <button
                type="submit"
                className="flex-1 h-12 bg-gradient-to-r from-teal-400 to-emerald-400 hover:brightness-105 rounded-xl text-zinc-950 text-xs font-black tracking-wider transition-all flex items-center justify-center gap-1.5"
              >
                <Save className="h-4.5 w-4.5" />
                <span>Save Record</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 3. Global Navigation Footer (Sleek tab navbar) */}
      <footer className="absolute bottom-0 left-0 right-0 h-20 bg-zinc-950/80 backdrop-blur-lg border-t border-zinc-900/60 z-[1500] px-4 flex items-center justify-around">
        {/* Track Tab */}
        <button
          onClick={() => setActiveTab('track')}
          className={`flex flex-col items-center gap-1 w-16 py-1 transition-all ${
            activeTab === 'track' ? 'text-teal-400' : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <Map className="h-5 w-5" />
          <span className="text-[10px] font-bold tracking-wide uppercase">Tracker</span>
        </button>

        {/* Log Tab */}
        <button
          onClick={() => setActiveTab('log')}
          className={`flex flex-col items-center gap-1 w-16 py-1 transition-all relative ${
            activeTab === 'log' ? 'text-teal-400' : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <List className="h-5 w-5" />
          <span className="text-[10px] font-bold tracking-wide uppercase">Log</span>
          {throws.length > 0 && (
            <span className="absolute -top-1.5 right-1 h-4 min-w-4 px-1 rounded-full bg-teal-500 text-[9px] font-black text-zinc-950 flex items-center justify-center border border-zinc-950">
              {throws.length}
            </span>
          )}
        </button>

        {/* Stats Tab */}
        <button
          onClick={() => setActiveTab('stats')}
          className={`flex flex-col items-center gap-1 w-16 py-1 transition-all ${
            activeTab === 'stats' ? 'text-teal-400' : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <BarChart3 className="h-5 w-5" />
          <span className="text-[10px] font-bold tracking-wide uppercase">Stats</span>
        </button>
      </footer>

      {/* Slide up and fade keyframe styles */}
      <style jsx>{`
        @keyframes slideUp {
          from {
            transform: translateY(100%);
          }
          to {
            transform: translateY(0);
          }
        }
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        .animate-slideUp {
          animation: slideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out forwards;
        }
      `}</style>
    </div>
  );
}
