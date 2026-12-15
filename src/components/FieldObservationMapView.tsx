import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  MapMouseEvent,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { MapPin, Search, Trash2, Compass } from 'lucide-react';
import { FieldObservationSite, PatternRecord } from '../uprp/types';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '';
const ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('QuotaExceeded')
  );
}

function useAutocompleteSuggestions(inputString: string) {
  const placesLib = useMapsLibrary('places');
  const sessionTokenRef =
    useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastFetchedKeyRef = useRef<string | null>(null);

  const [suggestions, setSuggestions] = useState<
    google.maps.places.AutocompleteSuggestion[]
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const trimmed = inputString.trim();

  useEffect(() => {
    if (!placesLib) return;

    if (trimmed === '') {
      lastFetchedKeyRef.current = null;
      setSuggestions((prev) => (prev.length > 0 ? [] : prev));
      setError(null);
      setIsLoading(false);
      return;
    }

    const requestKey = `${trimmed}::${retryCount}`;
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    let completed = false;

    const timerId = window.setTimeout(() => {
      if (cancelled) return;
      lastFetchedKeyRef.current = requestKey;

      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      setIsLoading(true);
      setError(null);

      AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        sessionToken: sessionTokenRef.current,
      })
        .then((res) => {
          if (cancelled) return;
          completed = true;
          setSuggestions(res.suggestions);
          setIsLoading(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          completed = true;
          setSuggestions([]);
          setIsLoading(false);
          if (isQuotaError(err)) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          setError(err instanceof Error ? err : new Error(String(err)));
        });
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      if (!completed) {
        if (lastFetchedKeyRef.current === requestKey) {
          lastFetchedKeyRef.current = null;
        }
        setIsLoading(false);
      }
    };
  }, [placesLib, trimmed, retryCount]);

  const retry = useCallback(() => {
    lastFetchedKeyRef.current = null;
    setError(null);
    setRetryCount((c) => c + 1);
  }, []);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    lastFetchedKeyRef.current = null;
    setError(null);
    setSuggestions([]);
    setIsLoading(false);
  }, []);

  return { suggestions, isLoading, error, retry, resetSession };
}

interface PlaceSearchBoxProps {
  onSelectCoordinates: (coords: {
    lat: number;
    lng: number;
    label: string;
    placeId?: string;
    viewport?: google.maps.LatLngBounds | null;
  }) => void;
}

const PlaceSearchBox: React.FC<PlaceSearchBoxProps> = ({ onSelectCoordinates }) => {
  const placesLib = useMapsLibrary('places');
  const map = useMap();
  const [query, setQuery] = useState('');
  const [fetchError, setFetchError] = useState<string | null>(null);
  const { suggestions, isLoading, error, retry, resetSession } =
    useAutocompleteSuggestions(query);

  const handlePickSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      setFetchError(null);
      const place = suggestion.placePrediction.toPlace();
      try {
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location', 'viewport'],
        });
        const loc = place.location;
        if (!loc) {
          setFetchError('Selected place has no geographic coordinates.');
          return;
        }
        const lat = loc.lat();
        const lng = loc.lng();
        if (map) {
          if (place.viewport) {
            map.fitBounds(place.viewport);
          } else {
            map.panTo({ lat, lng });
            map.setZoom(11);
          }
        }
        onSelectCoordinates({
          lat,
          lng,
          label:
            place.displayName ||
            suggestion.placePrediction.text.text ||
            'Observed Site',
          placeId: place.id,
          viewport: place.viewport ?? null,
        });
        setQuery('');
        resetSession();
      } catch (err) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setFetchError('Unable to retrieve place details. Please try again.');
      }
    },
    [placesLib, map, onSelectCoordinates, resetSession]
  );

  return (
    <div className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search location or observatory via Places API..."
          className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
        />
      </div>

      {(error || fetchError) && (
        <div
          role="alert"
          className="mt-1.5 flex items-center justify-between rounded border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900"
        >
          <span>{fetchError || 'Location search unavailable. Check network or quota.'}</span>
          {error && (
            <button
              type="button"
              onClick={retry}
              className="ml-2 font-semibold underline cursor-pointer"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {isLoading && (
        <div className="mt-1 text-[11px] font-mono text-slate-500">
          Querying Google Places...
        </div>
      )}

      {suggestions.length > 0 && (
        <ul className="absolute z-30 mt-1 max-h-56 w-full overflow-y-auto rounded-md border border-slate-200 bg-white shadow-md divide-y divide-slate-100">
          {suggestions.map((suggestion) => {
            const pred = suggestion.placePrediction;
            if (!pred) return null;
            return (
              <li key={pred.placeId || pred.text.text}>
                <button
                  type="button"
                  onClick={() => void handlePickSuggestion(suggestion)}
                  className="w-full px-3 py-2 text-left text-xs text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  {pred.text.text}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

interface SiteMarkerProps {
  site: FieldObservationSite;
  isSelected: boolean;
  patternName: string;
  onSelect: (site: FieldObservationSite) => void;
  onClose: () => void;
}

const SiteMarker: React.FC<SiteMarkerProps> = ({
  site,
  isSelected,
  patternName,
  onSelect,
  onClose,
}) => {
  const [marker, setMarker] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const markerRef = useCallback(
    (m: google.maps.marker.AdvancedMarkerElement | null) => {
      setMarker(m);
    },
    []
  );

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: site.lat, lng: site.lng }}
        onClick={() => onSelect(site)}
        title={`${site.pattern_id}: ${site.label}`}
      >
        <Pin
          background={isSelected ? '#2563EB' : '#0891B2'}
          borderColor={isSelected ? '#1E40AF' : '#0E7490'}
          glyphColor="#FFFFFF"
        />
      </AdvancedMarker>
      {isSelected && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={onClose}>
          <div className="space-y-1 text-xs text-slate-800">
            <div className="font-mono font-semibold text-blue-700">
              {site.pattern_id}
            </div>
            <div className="font-semibold text-slate-900">{site.label}</div>
            <div className="text-[11px] text-slate-500">{patternName}</div>
            <div className="font-mono text-[11px] tabular-nums text-slate-600">
              {site.lat.toFixed(4)}, {site.lng.toFixed(4)}
            </div>
            {site.alphaEstimate !== undefined && (
              <div className="font-mono text-[11px] text-cyan-700">
                Measured DFA α = {site.alphaEstimate.toFixed(3)}
              </div>
            )}
            {site.notes && (
              <p className="pt-1 text-[11px] text-slate-600">{site.notes}</p>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
};

interface MapCameraBridgeProps {
  focusSite: FieldObservationSite | null;
}

const MapCameraBridge: React.FC<MapCameraBridgeProps> = ({ focusSite }) => {
  const map = useMap();
  useEffect(() => {
    if (!map || !focusSite) return;
    map.panTo({ lat: focusSite.lat, lng: focusSite.lng });
    const z = map.getZoom();
    if (z !== undefined && z < 6) {
      map.setZoom(6);
    }
  }, [map, focusSite]);
  return null;
};

interface FieldObservationMapViewProps {
  patterns: PatternRecord[];
  fieldSites: FieldObservationSite[];
  onAddSite: (site: FieldObservationSite) => Promise<void> | void;
  onDeleteSite: (siteId: string) => Promise<void> | void;
}

export const FieldObservationMapView: React.FC<FieldObservationMapViewProps> = ({
  patterns,
  fieldSites,
  onAddSite,
  onDeleteSite,
}) => {
  const [filterPatternId, setFilterPatternId] = useState<string>('All');
  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(null);
  const [draftCoords, setDraftCoords] = useState<{
    lat: number;
    lng: number;
    placeId?: string;
  } | null>(null);
  const [label, setLabel] = useState('');
  const [patternId, setPatternId] = useState(patterns[0]?.id ?? 'UPRP-001');
  const [alphaInput, setAlphaInput] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const visibleSites = useMemo(() => {
    return filterPatternId === 'All'
      ? fieldSites
      : fieldSites.filter((s) => s.pattern_id === filterPatternId);
  }, [fieldSites, filterPatternId]);

  const selectedSite = useMemo(
    () => visibleSites.find((s) => s.siteId === selectedSiteId) ?? null,
    [visibleSites, selectedSiteId]
  );

  const handleMapClick = useCallback((ev: MapMouseEvent) => {
    if (!ev.detail.latLng) return;
    setDraftCoords({
      lat: ev.detail.latLng.lat,
      lng: ev.detail.latLng.lng,
    });
    setSelectedSiteId(null);
  }, []);

  const handlePlacePicked = useCallback(
    (coords: {
      lat: number;
      lng: number;
      label: string;
      placeId?: string;
    }) => {
      setDraftCoords({
        lat: coords.lat,
        lng: coords.lng,
        placeId: coords.placeId,
      });
      setLabel(coords.label);
      setSelectedSiteId(null);
    },
    []
  );

  const handleSaveSite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftCoords || !label.trim()) return;
    setSaving(true);
    try {
      const parsedAlpha = alphaInput.trim() ? Number(alphaInput) : undefined;
      const newSite: FieldObservationSite = {
        siteId: `SITE-${Date.now().toString(36).toUpperCase()}`,
        pattern_id: patternId,
        label: label.trim(),
        notes: notes.trim() || undefined,
        lat: draftCoords.lat,
        lng: draftCoords.lng,
        placeId: draftCoords.placeId,
        alphaEstimate:
          parsedAlpha !== undefined && !Number.isNaN(parsedAlpha)
            ? parsedAlpha
            : undefined,
      };
      await onAddSite(newSite);
      setSelectedSiteId(newSite.siteId);
      setDraftCoords(null);
      setLabel('');
      setNotes('');
      setAlphaInput('');
    } finally {
      setSaving(false);
    }
  };

  const patternLookup = useMemo(() => {
    const rec: Record<string, string> = {};
    for (const p of patterns) {
      rec[p.id] = p.name;
    }
    return rec;
  }, [patterns]);

  if (!MAPS_API_KEY) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 space-y-3">
        <div className="flex items-center gap-2 text-slate-900">
          <Compass className="h-5 w-5 text-blue-600" />
          <h1 className="text-lg font-semibold">
            Google Maps API Key Not Loaded
          </h1>
        </div>
        <p className="text-sm text-slate-600">
          Set <span className="font-mono text-slate-900">VITE_GOOGLE_MAPS_API_KEY</span>{' '}
          in your environment configuration to initialize the interactive Geospatial Field
          Observation Map.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 text-balance">
            Geospatial Field Observation Map
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Search locations via Places API (New) or click anywhere on the map to pin
            empirical observation coordinates to a <span className="font-mono">UPRP-*</span>{' '}
            pattern.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilterPatternId('All')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              filterPatternId === 'All'
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            }`}
          >
            All Sites ({fieldSites.length})
          </button>
          {patterns.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setFilterPatternId(p.id)}
              className={`rounded-md px-3 py-1.5 font-mono text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                filterPatternId === p.id
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900'
              }`}
            >
              {p.id}
            </button>
          ))}
        </div>
      </div>

      <APIProvider apiKey={MAPS_API_KEY} language="en" region="US">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left Panel: Place Search + Site Form + Pinned List */}
          <aside className="space-y-5 lg:col-span-4">
            <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
              <h2 className="text-xs font-semibold tracking-wider uppercase text-slate-500">
                Search Location (Places API New)
              </h2>
              <PlaceSearchBox onSelectCoordinates={handlePlacePicked} />
              <p className="text-[11px] text-slate-500">
                Or click directly on the map canvas to stage coordinates.
              </p>
            </div>

            {draftCoords && (
              <form
                onSubmit={handleSaveSite}
                className="rounded-lg border border-blue-200 bg-white p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold tracking-wider uppercase text-blue-700">
                    Stage New Field Observation
                  </h3>
                  <button
                    type="button"
                    onClick={() => setDraftCoords(null)}
                    className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>

                <div className="font-mono text-[11px] tabular-nums text-slate-600">
                  Coords: {draftCoords.lat.toFixed(5)}, {draftCoords.lng.toFixed(5)}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Site Label
                  </label>
                  <input
                    type="text"
                    required
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="e.g. Tidal Gauge Station B"
                    className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Pattern
                    </label>
                    <select
                      value={patternId}
                      onChange={(e) => setPatternId(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs text-slate-900"
                    >
                      {patterns.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.id}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      DFA α (optional)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="-2"
                      max="4"
                      value={alphaInput}
                      onChange={(e) => setAlphaInput(e.target.value)}
                      placeholder="e.g. 0.98"
                      className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Field Notes
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Empirical apparatus or sampling conditions..."
                    className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-md bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving Site...' : 'Pin Observation Site'}
                </button>
              </form>
            )}

            <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
              <h2 className="text-xs font-semibold tracking-wider uppercase text-slate-500">
                Pinned Observation Sites ({visibleSites.length})
              </h2>
              {visibleSites.length === 0 ? (
                <div className="py-4 text-center text-xs text-slate-500 space-y-1">
                  <MapPin className="mx-auto h-4 w-4 text-slate-400" />
                  <p>No observation sites pinned yet.</p>
                  <p>Search a location above or click the map to add one.</p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {visibleSites.map((site) => {
                    const active = site.siteId === selectedSiteId;
                    return (
                      <li key={site.siteId} className="py-2.5 flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedSiteId(site.siteId)}
                          className={`text-left flex-1 min-w-0 cursor-pointer ${
                            active ? 'text-blue-700' : 'text-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-2 font-mono text-[11px]">
                            <span className="font-semibold text-blue-700">
                              {site.pattern_id}
                            </span>
                            <span className="text-slate-400">·</span>
                            <span className="tabular-nums text-slate-500">
                              {site.lat.toFixed(2)}, {site.lng.toFixed(2)}
                            </span>
                          </div>
                          <div className="mt-0.5 truncate text-xs font-medium text-slate-900">
                            {site.label}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteSite(site.siteId)}
                          aria-label={`Remove ${site.label}`}
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </aside>

          {/* Main Interactive Google Map Viewport (Explicit Height prevents 0x0 collapse) */}
          <div className="lg:col-span-8">
            <div className="h-[540px] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
              <GoogleMap
                mapId="DEMO_MAP_ID"
                defaultCenter={{ lat: 20, lng: 0 }}
                defaultZoom={2}
                gestureHandling="greedy"
                internalUsageAttributionIds={ATTRIBUTION_IDS}
                onClick={handleMapClick}
                style={{ width: '100%', height: '100%' }}
              >
                <MapCameraBridge focusSite={selectedSite} />

                {draftCoords && (
                  <AdvancedMarker
                    position={{ lat: draftCoords.lat, lng: draftCoords.lng }}
                    title="Staged Field Site"
                  >
                    <Pin
                      background="#F59E0B"
                      borderColor="#B45309"
                      glyphColor="#FFFFFF"
                    />
                  </AdvancedMarker>
                )}

                {visibleSites.map((site) => (
                  <SiteMarker
                    key={site.siteId}
                    site={site}
                    isSelected={site.siteId === selectedSiteId}
                    patternName={patternLookup[site.pattern_id] ?? site.pattern_id}
                    onSelect={(s) => setSelectedSiteId(s.siteId)}
                    onClose={() => setSelectedSiteId(null)}
                  />
                ))}
              </GoogleMap>
            </div>
          </div>
        </div>
      </APIProvider>
    </div>
  );
};
