'use client';
import { useEffect, useRef } from 'react';
import * as L from 'leaflet';
import { LocationResult, QUIXADA_BOUNDS, QUIXADA_CENTER } from '@/lib/locations';

export default function LocationMap({
  locations,
  selected,
  onSelect,
}: {
  locations: LocationResult[];
  selected: LocationResult | null;
  onSelect: (location: LocationResult) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = L.map(container, {
      maxBounds: L.latLngBounds(QUIXADA_BOUNDS[0], QUIXADA_BOUNDS[1]),
      maxBoundsViscosity: 1,
      minZoom: 9,
      maxZoom: 18,
      scrollWheelZoom: false,
    }).setView(QUIXADA_CENTER, 11);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    }).addTo(map);

    const markerLayer = L.layerGroup().addTo(map);
    mapRef.current = map;
    markerLayerRef.current = markerLayer;

    return () => {
      map.stop();
      markerLayer.clearLayers();
      map.remove();
      mapRef.current = null;
      markerLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const markerLayer = markerLayerRef.current;
    if (!map || !markerLayer) return;

    map.stop();
    markerLayer.clearLayers();
    locations.forEach((location) => {
      const isSelected = selected === location;
      L.circleMarker([location.latitude, location.longitude], {
        radius: isSelected ? 10 : 7,
        color: isSelected ? '#22c55e' : '#2563eb',
        fillColor: isSelected ? '#22c55e' : '#2563eb',
        fillOpacity: 0.8,
      })
        .bindTooltip(location.label)
        .addTo(markerLayer)
        .on('click', () => onSelectRef.current(location));
    });

    if (selected) {
      map.flyTo([selected.latitude, selected.longitude], Math.max(map.getZoom(), 14));
    } else if (locations.length === 1) {
      map.flyTo([locations[0].latitude, locations[0].longitude], Math.max(map.getZoom(), 14));
    } else if (locations.length > 1) {
      map.fitBounds(locations.map(({ latitude, longitude }) => [latitude, longitude]), { padding: [20, 20], maxZoom: 14 });
    }
  }, [locations, selected]);

  return <div ref={containerRef} className="h-full w-full" />;
}
