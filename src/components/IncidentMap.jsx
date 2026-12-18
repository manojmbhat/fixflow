import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Crosshair, MapPin } from 'lucide-react';
import {
  CATEGORY_LABELS,
  NAGARABHAVI_BOUNDS,
  NAGARABHAVI_CENTER,
  NAGARABHAVI_PIN,
  STATUSES,
  STATUS_META,
  isWithinNagarabhavi,
} from '../utils/constants';
import './IncidentMap.css';

function createPinIcon(color, isHighlighted = false) {
  const size = isHighlighted ? 34 : 28;
  const strokeWidth = isHighlighted ? 2.5 : 2;
  const svg = `
    <svg width="${size}" height="${size + 8}" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M14 1C7.37258 1 2 6.37258 2 13C2 21.25 14 34.5 14 34.5C14 34.5 26 21.25 26 13C26 6.37258 20.6274 1 14 1Z"
            fill="${color}" stroke="#FFFFFF" stroke-width="${strokeWidth}"/>
      <circle cx="14" cy="13" r="4.5" fill="#FFFFFF"/>
    </svg>
  `;
  return L.divIcon({
    className: 'fixflow-pin-wrapper',
    html: svg,
    iconSize: [size, size + 8],
    iconAnchor: [size / 2, size + 6],
    popupAnchor: [0, -(size + 2)],
  });
}

function escapeHtml(text = '') {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function IncidentMap({
  incidents = [],
  mode = 'view', // 'view' | 'picker'
  pickerCoords = NAGARABHAVI_CENTER,
  onPickLocation,
  onSelectIncident,
  selectedId = null,
  height = 380,
  showLegend = true,
  zoom = 14,
  center = NAGARABHAVI_CENTER,
  fitMarkers = true,
  toolbarTitle,
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const [geoStatus, setGeoStatus] = useState(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const initialCenter = mode === 'picker' && pickerCoords ? pickerCoords : center;
    const map = L.map(mapContainerRef.current, {
      center: [initialCenter.lat, initialCenter.lng],
      zoom: mode === 'picker' ? 15 : zoom,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    // Highlight Nagarabhavi (560072) service boundary
    L.rectangle(
      [
        [NAGARABHAVI_BOUNDS.minLat, NAGARABHAVI_BOUNDS.minLng],
        [NAGARABHAVI_BOUNDS.maxLat, NAGARABHAVI_BOUNDS.maxLng],
      ],
      {
        color: '#1D4ED8',
        weight: 1.5,
        dashArray: '6 6',
        fillColor: '#1D4ED8',
        fillOpacity: 0.03,
        interactive: false,
      }
    ).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    return () => {
      map.stop();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Picker click listener
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mode !== 'picker') return;

    const handleClick = (e) => {
      const next = {
        lat: Number(e.latlng.lat.toFixed(5)),
        lng: Number(e.latlng.lng.toFixed(5)),
      };
      onPickLocation?.(next);
      if (!isWithinNagarabhavi(next.lat, next.lng)) {
        setGeoStatus(
          `Selected point is outside Nagarabhavi (${NAGARABHAVI_PIN}) boundary. Pick a spot inside the dashed blue zone.`
        );
      } else {
        setGeoStatus(null);
      }
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [mode, onPickLocation]);

  // Render markers
  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup || !mapContainerRef.current?.isConnected) return;

    layerGroup.clearLayers();

    if (mode === 'picker') {
      const coords = pickerCoords || NAGARABHAVI_CENTER;
      const inZone = isWithinNagarabhavi(coords.lat, coords.lng);
      const marker = L.marker([coords.lat, coords.lng], {
        icon: createPinIcon(inZone ? '#1D4ED8' : '#DC2626', true),
        draggable: true,
      });
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        const next = {
          lat: Number(pos.lat.toFixed(5)),
          lng: Number(pos.lng.toFixed(5)),
        };
        onPickLocation?.(next);
        if (!isWithinNagarabhavi(next.lat, next.lng)) {
          setGeoStatus(
            `Pin moved outside Nagarabhavi (${NAGARABHAVI_PIN}) boundary. Move back inside the dashed blue zone.`
          );
        } else {
          setGeoStatus(null);
        }
      });
      marker.addTo(layerGroup);
      map.panTo([coords.lat, coords.lng], { animate: false });
      return;
    }

    const bounds = [];
    incidents.forEach((inc) => {
      const color = STATUS_META[inc.status]?.color || '#1D4ED8';
      const isHighlighted = selectedId != null && String(inc.id) === String(selectedId);
      const marker = L.marker([inc.lat, inc.lng], {
        icon: createPinIcon(color, isHighlighted),
      });

      const popupHtml = `
        <div class="map-popup">
          <div class="map-popup-title">#${inc.id} · ${escapeHtml(inc.title)}</div>
          <div class="map-popup-meta">
            ${escapeHtml(CATEGORY_LABELS[inc.category] || inc.category)} • ${escapeHtml(inc.status)}<br/>
            ${escapeHtml(inc.neighborhood || 'Nagarabhavi')} (${NAGARABHAVI_PIN})
          </div>
          ${
            onSelectIncident
              ? `<button type="button" data-incident-id="${inc.id}" class="btn btn-primary btn-sm" style="width:100%;">Open Incident</button>`
              : ''
          }
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('popupopen', (event) => {
        const el = event.popup.getElement();
        const btn = el?.querySelector(`[data-incident-id="${inc.id}"]`);
        if (btn && onSelectIncident) {
          btn.addEventListener('click', () => onSelectIncident(inc));
        }
      });

      marker.addTo(layerGroup);
      bounds.push([inc.lat, inc.lng]);
    });

    if (selectedId != null) {
      const target = incidents.find((i) => String(i.id) === String(selectedId));
      if (target) {
        map.setView([target.lat, target.lng], 16, { animate: false });
        return;
      }
    }

    if (fitMarkers && bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15, animate: false });
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 16, { animate: false });
    } else {
      map.setView([center.lat, center.lng], zoom, { animate: false });
    }
  }, [incidents, mode, pickerCoords, selectedId, fitMarkers, center, zoom, onPickLocation, onSelectIncident]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      onPickLocation?.(NAGARABHAVI_CENTER);
      setGeoStatus(
        `Browser geolocation unavailable — centered on Nagarabhavi ${NAGARABHAVI_PIN} (${NAGARABHAVI_CENTER.lat}, ${NAGARABHAVI_CENTER.lng}).`
      );
      return;
    }

    setGeoStatus('Detecting your location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextCoords = {
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        };
        if (!isWithinNagarabhavi(nextCoords.lat, nextCoords.lng)) {
          onPickLocation?.(NAGARABHAVI_CENTER);
          mapRef.current?.setView([NAGARABHAVI_CENTER.lat, NAGARABHAVI_CENTER.lng], 15);
          setGeoStatus(
            `Your current GPS location is outside Nagarabhavi (${NAGARABHAVI_PIN}) — centered on Nagarabhavi service zone (${NAGARABHAVI_CENTER.lat}, ${NAGARABHAVI_CENTER.lng}).`
          );
          return;
        }
        onPickLocation?.(nextCoords);
        mapRef.current?.setView([nextCoords.lat, nextCoords.lng], 16);
        setGeoStatus(
          `Centered on your location inside Nagarabhavi ${NAGARABHAVI_PIN} (${nextCoords.lat}, ${nextCoords.lng}).`
        );
      },
      () => {
        onPickLocation?.(NAGARABHAVI_CENTER);
        mapRef.current?.setView([NAGARABHAVI_CENTER.lat, NAGARABHAVI_CENTER.lng], 15);
        setGeoStatus(
          `Location permission denied — centered on Nagarabhavi ${NAGARABHAVI_PIN} (${NAGARABHAVI_CENTER.lat}, ${NAGARABHAVI_CENTER.lng}). Click the map to refine.`
        );
      },
      { timeout: 6000 }
    );
  };

  const outOfZone =
    mode === 'picker' && pickerCoords && !isWithinNagarabhavi(pickerCoords.lat, pickerCoords.lng);

  return (
    <div className="map-card">
      {mode === 'picker' || toolbarTitle ? (
        <div className="map-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', fontWeight: 600 }}>
            <MapPin size={16} color={outOfZone ? 'var(--danger)' : 'var(--primary)'} />
            <span>
              {toolbarTitle ||
                `Nagarabhavi (${NAGARABHAVI_PIN}) Pin: ${pickerCoords?.lat?.toFixed(5)}, ${pickerCoords?.lng?.toFixed(5)}`}
            </span>
          </div>
          {mode === 'picker' ? (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleUseMyLocation}
            >
              <Crosshair size={14} />
              Use my location
            </button>
          ) : null}
        </div>
      ) : null}

      {geoStatus ? (
        <div
          role="status"
          style={{
            padding: '8px 14px',
            fontSize: '0.82rem',
            background: outOfZone ? 'var(--danger-soft)' : 'var(--primary-soft)',
            color: outOfZone ? '#991B1B' : '#1e3a8a',
            borderBottom: `1px solid ${outOfZone ? 'var(--danger-border)' : 'var(--primary-border)'}`,
          }}
        >
          {geoStatus}
        </div>
      ) : null}

      <div
        ref={mapContainerRef}
        className="map-canvas"
        style={{ height }}
        aria-label={
          mode === 'picker'
            ? 'Interactive Nagarabhavi 560072 location picker map'
            : 'Nagarabhavi 560072 civic incidents map'
        }
      />

      {showLegend && mode !== 'picker' ? (
        <div className="map-legend" aria-label="Map status legend">
          {STATUSES.map((status) => (
            <span className="map-legend-item" key={status}>
              <span
                className="map-legend-dot"
                style={{ backgroundColor: STATUS_META[status].color }}
                aria-hidden="true"
              />
              {status}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
