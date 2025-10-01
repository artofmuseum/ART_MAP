const ERAS = [
  { key: 'ottoman', label: 'Osmanlı' },
  { key: 'byzantine', label: 'Bizans (Doğu Roma)' },
  { key: 'roman', label: 'Roma' },
  { key: 'ancient', label: 'Antik Dönem' },
  { key: 'mound', label: 'Höyükler' }
];

const STATUSES = [
  { key: 'extant', label: 'Günümüzde Ayakta' },
  { key: 'destroyed', label: 'Yıkılmış' },
  { key: 'underground', label: 'Toprak Altında' }
];

let map;
let drawnLayer;
let data = [];
let markersLayer;

function initMap() {
  map = L.map('admin-map');
  const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap katkıda bulunanlar'
  });
  osm.addTo(map);
  map.setView([41.0082, 28.9784], 11);

  markersLayer = L.layerGroup().addTo(map);

  map.on('click', (e) => {
    // Focus last editable row's lat/lng if exists
    const lastRow = document.querySelector('#rows tr:last-child');
    if (lastRow) {
      const latInput = lastRow.querySelector('input[name="lat"]');
      const lngInput = lastRow.querySelector('input[name="lng"]');
      if (latInput && lngInput) {
        latInput.value = e.latlng.lat.toFixed(6);
        lngInput.value = e.latlng.lng.toFixed(6);
        updateFromTable();
      }
    }
  });
}

function renderTable() {
  const tbody = document.getElementById('rows');
  tbody.innerHTML = '';
  data.forEach((f, idx) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><input type="text" name="name" value="${f.properties.name || ''}"></td>
      <td>
        <select name="era">
          ${ERAS.map(e => `<option value="${e.key}" ${f.properties.era === e.key ? 'selected' : ''}>${e.label}</option>`).join('')}
        </select>
      </td>
      <td>
        <select name="status">
          ${STATUSES.map(s => `<option value="${s.key}" ${f.properties.status === s.key ? 'selected' : ''}>${s.label}</option>`).join('')}
        </select>
      </td>
      <td><textarea name="description">${f.properties.description || ''}</textarea></td>
      <td><input type="text" name="mediaUrl" value="${f.properties.mediaUrl || ''}"></td>
      <td><input type="text" name="lat" value="${f.geometry.coordinates[1].toFixed(6)}"></td>
      <td><input type="text" name="lng" value="${f.geometry.coordinates[0].toFixed(6)}"></td>
      <td><button data-idx="${idx}" class="btn-del">Sil</button></td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll('input, select, textarea').forEach(inp => {
    inp.addEventListener('input', updateFromTable);
  });
  tbody.querySelectorAll('.btn-del').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const idx = Number(e.currentTarget.getAttribute('data-idx'));
      data.splice(idx, 1);
      renderTable();
      renderMapMarkers();
    });
  });
}

function renderMapMarkers() {
  markersLayer.clearLayers();
  data.forEach(f => {
    const lat = f.geometry.coordinates[1];
    const lng = f.geometry.coordinates[0];
    const m = L.marker([lat, lng]);
    m.bindPopup(`<strong>${f.properties.name || ''}</strong>`);
    markersLayer.addLayer(m);
  });
}

function updateFromTable() {
  const rows = Array.from(document.querySelectorAll('#rows tr'));
  rows.forEach((tr, idx) => {
    const name = tr.querySelector('input[name="name"]').value.trim();
    const era = tr.querySelector('select[name="era"]').value;
    const status = tr.querySelector('select[name="status"]').value;
    const description = tr.querySelector('textarea[name="description"]').value.trim();
    const mediaUrl = tr.querySelector('input[name="mediaUrl"]').value.trim();
    const lat = parseFloat(tr.querySelector('input[name="lat"]').value);
    const lng = parseFloat(tr.querySelector('input[name="lng"]').value);

    data[idx].properties = { name, era, status, description, mediaUrl };
    if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
      data[idx].geometry = { type: 'Point', coordinates: [lng, lat] };
    }
  });
  renderMapMarkers();
}

function newEmptyFeature() {
  return {
    type: 'Feature',
    properties: { name: '', era: 'ottoman', status: 'extant', description: '', mediaUrl: '' },
    geometry: { type: 'Point', coordinates: [28.9784, 41.0082] }
  };
}

function bindActions() {
  document.getElementById('btnAdd').addEventListener('click', () => {
    data.push(newEmptyFeature());
    renderTable();
    renderMapMarkers();
  });

  document.getElementById('btnExport').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ type: 'FeatureCollection', features: data }, null, 2)], { type: 'application/geo+json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'places.geojson';
    a.click();
    URL.revokeObjectURL(url);
  });

  const fileInput = document.getElementById('fileInput');
  fileInput.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const text = await file.text();
    try {
      const json = JSON.parse(text);
      if (json.type === 'FeatureCollection' && Array.isArray(json.features)) {
        data = json.features;
      } else if (json.type === 'Feature') {
        data = [json];
      } else {
        alert('Geçersiz GeoJSON');
        return;
      }
      renderTable();
      renderMapMarkers();
    } catch (err) {
      alert('JSON parse hatası: ' + err.message);
    }
  });
}

(async function main() {
  initMap();
  try {
    const res = await fetch('../data/places.geojson', { cache: 'no-store' });
    const geojson = await res.json();
    data = geojson.features || [];
  } catch (e) {
    data = [];
  }
  renderTable();
  renderMapMarkers();
  bindActions();
})();


