// Istanbul Tarih Katmanları - Uygulama JS (çalışan sürüm)

const ERAS = [
  { key: 'ottoman', label: 'Osmanlı', color: '#d97706', basemap: 'osm' },
  { key: 'byzantine', label: 'Bizans (Doğu Roma)', color: '#7c3aed', basemap: 'toner' },
  { key: 'roman', label: 'Roma', color: '#dc2626', basemap: 'terrain' },
  { key: 'ancient', label: 'Antik Dönem', color: '#2563eb', basemap: 'voyager' },
  { key: 'mound', label: 'Höyükler', color: '#16a34a', basemap: 'positron' }
];

const STATUSES = [
  { key: 'extant', label: 'Günümüzde Ayakta' },
  { key: 'destroyed', label: 'Yıkılmış' },
  { key: 'underground', label: 'Toprak Altında' }
];

class HistoricalMapApp {
  constructor() {
    this.map = null;
    this.markerCluster = L.markerClusterGroup({
      showCoverageOnHover: false,
      spiderfyOnMaxZoom: true,
      disableClusteringAtZoom: 16,
      maxClusterRadius: 50
    });

    this.baseLayers = {};
    this.currentBaseLayer = null;
    this.basemapMode = 'auto';

    this.allFeatures = [];
    this.filteredFeatures = [];

    this.currentEraKeys = new Set(ERAS.map(e => e.key));
    this.currentStatusKeys = new Set(STATUSES.map(s => s.key));

    this.init();
  }

  async init() {
    this.createControls();
    this.initMap();
    await this.loadData();
    this.renderMarkers();
  }

  createControls() {
    // ERA chips
    const eraContainer = document.getElementById('era-filters');
    eraContainer.innerHTML = '';
    ERAS.forEach(era => {
      const label = document.createElement('label');
      label.className = 'chip';
      label.innerHTML = `<input type="checkbox" value="${era.key}" checked /> <span class="dot" style="background:${era.color}"></span> ${era.label}`;
      const input = label.querySelector('input');
      input.addEventListener('change', () => {
        if (input.checked) this.currentEraKeys.add(era.key); else this.currentEraKeys.delete(era.key);
        this.applyFilters();
        this.autoSwitchBasemap();
      });
      eraContainer.appendChild(label);
    });

    // STATUS chips
    const statusContainer = document.getElementById('status-filters');
    statusContainer.innerHTML = '';
    STATUSES.forEach(st => {
      const label = document.createElement('label');
      label.className = 'chip';
      label.innerHTML = `<input type="checkbox" value="${st.key}" checked /> ${st.label}`;
      const input = label.querySelector('input');
      input.addEventListener('change', () => {
        if (input.checked) this.currentStatusKeys.add(st.key); else this.currentStatusKeys.delete(st.key);
        this.applyFilters();
      });
      statusContainer.appendChild(label);
    });

    // Buttons
    document.getElementById('resetFiltersBtn').addEventListener('click', () => {
      this.currentEraKeys = new Set(ERAS.map(e => e.key));
      this.currentStatusKeys = new Set(STATUSES.map(s => s.key));
      document.querySelectorAll('#controls input[type="checkbox"]').forEach(inp => (inp.checked = true));
      this.applyFilters();
      this.autoSwitchBasemap();
    });

    document.getElementById('zoomIstanbulBtn').addEventListener('click', () => {
      this.map.setView([41.0082, 28.9784], 11);
    });

    document.getElementById('zoomTurkeyBtn').addEventListener('click', () => {
      const trBounds = L.latLngBounds([[35.8, 25.6], [42.2, 44.9]]);
      this.map.fitBounds(trBounds);
    });

    const basemapSelect = document.getElementById('basemapModeSelect');
    if (basemapSelect) {
      basemapSelect.addEventListener('change', () => {
        this.basemapMode = basemapSelect.value;
        if (this.basemapMode === 'auto') this.autoSwitchBasemap();
        else this.switchBaseLayer(this.basemapMode);
      });
    }
  }

  initMap() {
    this.map = L.map('map', { preferCanvas: true });

    // Base layers
    this.baseLayers.osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' });
    this.baseLayers.positron = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', { maxZoom: 20, attribution: '&copy; CARTO, OSM' });
    this.baseLayers.voyager = L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', { maxZoom: 20, attribution: '&copy; CARTO, OSM' });
    this.baseLayers.terrain = L.tileLayer('https://stamen-tiles.a.ssl.fastly.net/terrain/{z}/{x}/{y}.png', { maxZoom: 18, attribution: 'Stamen, OSM' });
    this.baseLayers.toner = L.tileLayer('https://stamen-tiles.a.ssl.fastly.net/toner-lite/{z}/{x}/{y}.png', { maxZoom: 20, attribution: 'Stamen, OSM' });

    this.currentBaseLayer = this.baseLayers.osm.addTo(this.map);

    this.map.addLayer(this.markerCluster);
    this.map.setView([41.0082, 28.9784], 11);
  }

  async loadData() {
    try {
      const res = await fetch('./data/places.geojson', { cache: 'no-store' });
      const geojson = await res.json();
      this.allFeatures = Array.isArray(geojson.features) ? geojson.features : [];
    } catch (e) {
      this.allFeatures = [];
      console.error('Veri yüklenemedi', e);
    }
    this.filteredFeatures = this.allFeatures;
  }

  applyFilters() {
    this.filteredFeatures = this.allFeatures.filter(f =>
      this.currentEraKeys.has(f.properties.era) && this.currentStatusKeys.has(f.properties.status)
    );
    this.renderMarkers();
  }

  featureToMarker(feature, latlng) {
    const eraColor = (ERAS.find(e => e.key === feature.properties.era) || {}).color || '#3b82f6';
    const marker = L.circleMarker(latlng, {
      radius: 7,
      color: eraColor,
      fillColor: eraColor,
      fillOpacity: 0.85,
      weight: 1
    });
    const { name, description, mediaUrl, era, status } = feature.properties;
    const mediaImg = mediaUrl ? `<img class="popup-media" src="${mediaUrl}" alt="${name}" onerror="this.style.display='none'"/>` : '';
    const popupHtml = `
      <h3 class="popup-title">${name}</h3>
      ${mediaImg}
      <p class="popup-desc">${description || ''}</p>
      <div class="legend">
        <span class="dot" style="background:${eraColor}"></span>
        <span>${(ERAS.find(e => e.key === era) || {}).label || era}</span>
        <span>•</span>
        <span>${(STATUSES.find(s => s.key === status) || {}).label || status}</span>
      </div>
    `;
    marker.bindPopup(popupHtml);
    return marker;
  }

  renderMarkers() {
    this.markerCluster.clearLayers();
    const layer = L.geoJSON(this.filteredFeatures, { pointToLayer: (f, latlng) => this.featureToMarker(f, latlng) });
    this.markerCluster.addLayer(layer);
  }

  switchBaseLayer(key) {
    if (!this.baseLayers[key]) return;
    if (this.currentBaseLayer) this.map.removeLayer(this.currentBaseLayer);
    this.currentBaseLayer = this.baseLayers[key].addTo(this.map);
  }

  autoSwitchBasemap() {
    if (this.basemapMode !== 'auto') return;
    const selectedEras = ERAS.filter(e => this.currentEraKeys.has(e.key));
    if (selectedEras.length === 1) {
      const preferred = selectedEras[0].basemap;
      if (preferred) this.switchBaseLayer(preferred);
    }
  }
}

window.addEventListener('DOMContentLoaded', () => new HistoricalMapApp());