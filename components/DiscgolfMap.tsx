"use client";

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Layers, MapPin } from 'lucide-react';

interface MapProps {
  currentLocation: [number, number] | null;
  accuracy: number | null;
  startPin: [number, number] | null;
  endPin: [number, number] | null;
  onManualPin: (lat: number, lng: number, type: 'start' | 'end') => void;
  activePinType: 'start' | 'end' | null;
}

export default function DiscgolfMap({
  currentLocation,
  accuracy,
  startPin,
  endPin,
  onManualPin,
  activePinType,
}: MapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  
  // Layer and marker refs to mutate Leaflet objects directly rather than rebuilding the map
  const currentLocationMarkerRef = useRef<L.Marker | null>(null);
  const accuracyCircleRef = useRef<L.Circle | null>(null);
  const startMarkerRef = useRef<L.Marker | null>(null);
  const endMarkerRef = useRef<L.Marker | null>(null);
  const flightLineRef = useRef<L.Polyline | null>(null);

  const [mapStyle, setMapStyle] = useState<'street' | 'satellite'>('satellite');
  const [hasCentered, setHasCentered] = useState(false);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    // Default coordinates (middle of US or standard placeholder)
    const initialCenter: [number, number] = currentLocation || [39.8283, -98.5795];
    const initialZoom = currentLocation ? 18 : 4;

    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: initialZoom,
      zoomControl: false, // We'll place it custom or let mobile use gestures
    });

    mapRef.current = map;

    // Add scale control
    L.control.scale({ position: 'bottomleft' }).addTo(map);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update map click handler to avoid stale closures
  const activePinTypeRef = useRef(activePinType);
  useEffect(() => {
    activePinTypeRef.current = activePinType;
  }, [activePinType]);

  const onManualPinRef = useRef(onManualPin);
  useEffect(() => {
    onManualPinRef.current = onManualPin;
  }, [onManualPin]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleMapClick = (e: L.LeafletMouseEvent) => {
      if (activePinTypeRef.current) {
        onManualPinRef.current(e.latlng.lat, e.latlng.lng, activePinTypeRef.current);
      }
    };

    map.on('click', handleMapClick);
    return () => {
      map.off('click', handleMapClick);
    };
  }, []);

  // Toggle Map Styles (Street vs Satellite Imagery)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const streetUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    const streetAttr = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

    // Esri World Imagery (Satellite) works nicely without keys
    const satelliteUrl = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
    const satelliteAttr = 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, and the GIS User Community';

    const url = mapStyle === 'street' ? streetUrl : satelliteUrl;
    const attr = mapStyle === 'street' ? streetAttr : satelliteAttr;

    const tileLayer = L.tileLayer(url, {
      maxZoom: 19,
      attribution: attr,
    });

    tileLayer.addTo(map);
    tileLayerRef.current = tileLayer;
  }, [mapStyle]);

  // Center on current location once initially
  useEffect(() => {
    if (currentLocation && mapRef.current && !hasCentered) {
      mapRef.current.setView(currentLocation, 18);
      setHasCentered(true);
    }
  }, [currentLocation, hasCentered]);

  // Update Current GPS Location Marker & Accuracy Halo
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !currentLocation) return;

    // 1. Current Location Marker
    if (!currentLocationMarkerRef.current) {
      const currentIcon = L.divIcon({
        className: '',
        html: `
          <div class="relative flex items-center justify-center w-6 h-6">
            <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-60"></span>
            <span class="relative inline-flex h-3,5 w-3,5 rounded-full bg-sky-500 border-2 border-white shadow-md"></span>
          </div>
        `,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      currentLocationMarkerRef.current = L.marker(currentLocation, {
        icon: currentIcon,
        zIndexOffset: 1000, // Make sure it sits on top
      }).addTo(map);
    } else {
      currentLocationMarkerRef.current.setLatLng(currentLocation);
    }

    // 2. GPS Accuracy Circle
    if (accuracy !== null) {
      if (!accuracyCircleRef.current) {
        accuracyCircleRef.current = L.circle(currentLocation, {
          radius: accuracy,
          color: '#0284c7', // sky-600
          fillColor: '#0ea5e9', // sky-500
          fillOpacity: 0.12,
          weight: 1,
        }).addTo(map);
      } else {
        accuracyCircleRef.current.setLatLng(currentLocation);
        accuracyCircleRef.current.setRadius(accuracy);
      }
    } else if (accuracyCircleRef.current) {
      map.removeLayer(accuracyCircleRef.current);
      accuracyCircleRef.current = null;
    }
  }, [currentLocation, accuracy]);

  // Update Start & End Pin Markers and Flight Line
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // 1. Start Pin (Tee Pad)
    if (startPin) {
      const teeIcon = L.divIcon({
        className: '',
        html: `
          <div class="relative flex items-center justify-center transform active:scale-95 transition-transform">
            <div class="h-9 w-9 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center shadow-lg text-white font-sans text-xs font-black tracking-wider">
              TEE
            </div>
            <div class="absolute -bottom-1.5 w-3 h-3 bg-emerald-500 border-r border-b border-white transform rotate-45"></div>
          </div>
        `,
        iconSize: [36, 36],
        iconAnchor: [18, 24], // Anchored near the bottom point of the tooltip shape
      });

      if (!startMarkerRef.current) {
        startMarkerRef.current = L.marker(startPin, {
          icon: teeIcon,
          draggable: true,
        }).addTo(map);

        startMarkerRef.current.on('dragend', (e) => {
          const marker = e.target;
          const position = marker.getLatLng();
          if (onManualPinRef.current) {
            onManualPinRef.current(position.lat, position.lng, 'start');
          }
        });
      } else {
        startMarkerRef.current.setLatLng(startPin);
      }
    } else if (startMarkerRef.current) {
      map.removeLayer(startMarkerRef.current);
      startMarkerRef.current = null;
    }

    // 2. End Pin (Landing Spot)
    if (endPin) {
      const basketIcon = L.divIcon({
        className: '',
        html: `
          <div class="relative flex items-center justify-center transform active:scale-95 transition-transform">
            <div class="h-9 w-9 rounded-full bg-rose-500 border-2 border-white flex items-center justify-center shadow-lg text-white font-sans text-xs font-black tracking-wider">
              DISC
            </div>
            <div class="absolute -bottom-1.5 w-3 h-3 bg-rose-500 border-r border-b border-white transform rotate-45"></div>
          </div>
        `,
        iconSize: [36, 36],
        iconAnchor: [18, 24],
      });

      if (!endMarkerRef.current) {
        endMarkerRef.current = L.marker(endPin, {
          icon: basketIcon,
          draggable: true,
        }).addTo(map);

        endMarkerRef.current.on('dragend', (e) => {
          const marker = e.target;
          const position = marker.getLatLng();
          if (onManualPinRef.current) {
            onManualPinRef.current(position.lat, position.lng, 'end');
          }
        });
      } else {
        endMarkerRef.current.setLatLng(endPin);
      }
    } else if (endMarkerRef.current) {
      map.removeLayer(endMarkerRef.current);
      endMarkerRef.current = null;
    }

    // 3. Polyline Flight Line
    if (startPin && endPin) {
      if (!flightLineRef.current) {
        flightLineRef.current = L.polyline([startPin, endPin], {
          color: '#f43f5e', // rose-500
          weight: 4,
          dashArray: '8, 8',
          lineCap: 'round',
          lineJoin: 'round',
          opacity: 0.85,
        }).addTo(map);
      } else {
        flightLineRef.current.setLatLngs([startPin, endPin]);
      }

      // Auto-fit bounds to show both markers nicely with padding
      const bounds = L.latLngBounds([startPin, endPin]);
      map.fitBounds(bounds, { padding: [50, 50] });
    } else if (flightLineRef.current) {
      map.removeLayer(flightLineRef.current);
      flightLineRef.current = null;
    }
  }, [startPin, endPin]);

  // Center button helper
  const handleRecenter = () => {
    if (currentLocation && mapRef.current) {
      mapRef.current.setView(currentLocation, 18);
    }
  };

  return (
    <div className="relative w-full h-full">
      {/* Map Element */}
      <div ref={mapContainerRef} className="w-full h-full select-none" />

      {/* Floating Instructions for Placement */}
      {activePinType && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-[1000] w-[90%] max-w-sm pointer-events-none">
          <div className="bg-zinc-950/80 backdrop-blur-md border border-zinc-800 text-zinc-100 text-sm py-2.5 px-4 rounded-xl shadow-xl flex items-center gap-2.5 justify-center animate-bounce">
            <MapPin className={`h-4.5 w-4.5 animate-pulse ${activePinType === 'start' ? 'text-emerald-400' : 'text-rose-400'}`} />
            <span>Tap on the map to pin <strong>{activePinType.toUpperCase()}</strong></span>
          </div>
        </div>
      )}

      {/* Map Control Buttons (Layers Toggle, Recenter) */}
      <div className="absolute right-4 bottom-48 z-[1000] flex flex-col gap-3">
        {/* Recenter Button */}
        {currentLocation && (
          <button
            onClick={handleRecenter}
            className="h-12 w-12 rounded-xl bg-white dark:bg-zinc-900 shadow-lg flex items-center justify-center border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-850 active:scale-95 transition-all"
            aria-label="Recenter Map"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.2}
                d="M12 8v4m0 0v4m0-4h4m-4 0H8m12 0a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </button>
        )}

        {/* Map Type Toggle */}
        <button
          onClick={() => setMapStyle((prev) => (prev === 'street' ? 'satellite' : 'street'))}
          className="h-12 w-12 rounded-xl bg-white dark:bg-zinc-900 shadow-lg flex items-center justify-center border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-850 active:scale-95 transition-all"
          aria-label="Toggle map mode"
        >
          <Layers className="h-5 w-5" />
        </button>
      </div>

      {/* Style overrides for Leaflet attribution and map controls */}
      <style jsx global>{`
        .leaflet-container {
          background: #18181b !important;
        }
        .leaflet-bar {
          border: none !important;
          box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1) !important;
        }
        .leaflet-control-attribution {
          background: rgba(9, 9, 11, 0.75) !important;
          color: #a1a1aa !important;
          font-family: inherit !important;
          font-size: 9px !important;
          border-radius: 4px;
          margin-right: 4px !important;
          margin-bottom: 4px !important;
          backdrop-filter: blur(4px);
        }
        .leaflet-control-attribution a {
          color: #38bdf8 !important;
        }
        .leaflet-control-scale-line {
          background: rgba(9, 9, 11, 0.75) !important;
          color: #e4e4e7 !important;
          border: 1px solid #3f3f46 !important;
          border-top: none !important;
          font-family: inherit !important;
          font-size: 10px !important;
          backdrop-filter: blur(4px);
          border-radius: 0 0 3px 3px;
        }
      `}</style>
    </div>
  );
}
