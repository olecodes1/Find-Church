import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import L from 'leaflet';
import { api } from '../api.js';
import { useUI } from '../ui.jsx';
import ChurchCard from '../components/ChurchCard.jsx';
import ChurchModal from '../components/ChurchModal.jsx';

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export default function FindChurch() {
  const [urlParams] = useSearchParams();
  const { showAlert, showLoading } = useUI();

  const [conferences, setConferences] = useState([]);
  const [areas, setAreas] = useState([]);

  const [searchInput, setSearchInput] = useState(urlParams.get('search') || '');
  const [searchTerm, setSearchTerm] = useState(urlParams.get('search') || '');
  const [conferenceId, setConferenceId] = useState(urlParams.get('conference_id') || '');
  const [areaId, setAreaId] = useState(urlParams.get('area_id') || '');
  const [radius, setRadius] = useState('');
  const [position, setPosition] = useState(() => {
    const lat = urlParams.get('lat');
    const lng = urlParams.get('lng');
    if (lat !== null && lng !== null) {
      const la = parseFloat(lat);
      const ln = parseFloat(lng);
      if (!Number.isNaN(la) && !Number.isNaN(ln)) return { lat: la, lng: ln };
    }
    return null;
  });

  const [viewMode, setViewMode] = useState('grid');
  const [churches, setChurches] = useState(null);
  const [searching, setSearching] = useState(false);
  const [modalChurchId, setModalChurchId] = useState(null);

  const mapRef = useRef(null);
  const markersRef = useRef(null);
  const mapContainerRef = useRef(null);

  const loadConferences = useCallback(async () => {
    try {
      const data = await api('conferences');
      setConferences(data || []);
    } catch (error) {
      showAlert('Failed to load conferences: ' + error.message, 'danger');
    }
  }, [showAlert]);

  useEffect(() => { loadConferences(); }, [loadConferences]);

  // Load areas for the selected conference (or all areas)
  useEffect(() => {
    let cancelled = false;
    const endpoint = conferenceId ? `areas?conference_id=${encodeURIComponent(conferenceId)}` : 'areas';
    api(endpoint)
      .then((data) => { if (!cancelled) setAreas(data || []); })
      .catch((error) => { if (!cancelled) console.error('Error loading areas:', error); });
    return () => { cancelled = true; };
  }, [conferenceId]);

  // Search churches whenever filters change
  useEffect(() => {
    let cancelled = false;
    setSearching(true);
    const params = new URLSearchParams();
    if (searchTerm) params.set('search', searchTerm);
    if (conferenceId) params.set('conference_id', conferenceId);
    if (areaId) params.set('area_id', areaId);
    if (radius) params.set('radius', radius);
    if (position) {
      params.set('user_lat', position.lat);
      params.set('user_lng', position.lng);
    }
    const queryString = params.toString();
    const endpoint = queryString ? `churches?${queryString}` : 'churches';

    api(endpoint)
      .then((data) => {
        if (cancelled) return;
        setChurches(data || []);
        setSearching(false);
      })
      .catch((error) => {
        if (cancelled) return;
        setChurches([]);
        setSearching(false);
        showAlert('Error loading churches: ' + error.message, 'danger');
      });
    return () => { cancelled = true; };
  }, [searchTerm, conferenceId, areaId, radius, position, showAlert]);

  // Init map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return undefined;
    const map = L.map(mapContainerRef.current, { zoomControl: true }).setView([-28.8, 27.5], 6);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 18,
    }).addTo(map);
    markersRef.current = L.featureGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = null;
    };
  }, []);

  // Update markers
  useEffect(() => {
    const map = mapRef.current;
    const group = markersRef.current;
    if (!map || !group || !churches) return;

    group.clearLayers();
    if (position) {
      const userMarker = L.circleMarker([position.lat, position.lng], {
        radius: 9,
        fillColor: '#0d6efd',
        color: '#ffffff',
        weight: 3,
        opacity: 1,
        fillOpacity: 0.9,
      }).addTo(group);
      userMarker.bindPopup('<b>Your Current Location</b>');
    }

    const pinIcon = L.divIcon({
      className: 'custom-map-pin-container',
      html: '<div class="custom-map-pin"><i class="bi bi-building"></i></div>',
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });

    for (const church of churches) {
      const lat = parseFloat(church.latitude);
      const lng = parseFloat(church.longitude);
      if (Number.isNaN(lat) || Number.isNaN(lng) || church.latitude === null || church.longitude === null) continue;

      const marker = L.marker([lat, lng], { icon: pinIcon });
      const distText = church.distance_km !== undefined && church.distance_km !== null
        ? `<div class="distance-pill my-1"><i class="bi bi-pin-map-fill"></i> ${church.distance_km} km away</div>`
        : '';
      const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
      marker.bindPopup(`
        <div class="p-1">
          <h6>${escapeHtml(church.local_church_name)}</h6>
          <div class="small text-muted mb-1">${escapeHtml(church.conference_name)} &bull; Area ${escapeHtml(church.area_name || '')}</div>
          <div class="small text-dark mb-2">${escapeHtml(church.address || '')}</div>
          ${distText}
          <div class="d-flex gap-2 mt-2">
            <button class="btn btn-sm btn-outline-success py-1 px-2 rounded-pill small js-open-church">Details</button>
            <a href="${directionsUrl}" target="_blank" rel="noreferrer" class="btn btn-sm btn-primary py-1 px-2 rounded-pill small text-white">Directions &rarr;</a>
          </div>
        </div>
      `);
      marker.on('popupopen', (event) => {
        const btn = event.popup.getElement()?.querySelector('.js-open-church');
        if (btn) btn.addEventListener('click', () => setModalChurchId(church.church_id));
      });
      marker.addTo(group);
    }

    if (group.getLayers().length > 0) {
      map.fitBounds(group.getBounds().pad(0.1));
    }
  }, [churches, position]);

  // Resize map when view mode changes
  useEffect(() => {
    if (viewMode === 'grid' || !mapRef.current) return undefined;
    const timer = setTimeout(() => mapRef.current?.invalidateSize(), 200);
    return () => clearTimeout(timer);
  }, [viewMode]);

  const handleConferenceChange = (value) => {
    setConferenceId(value);
    setAreaId('');
  };

  const handleReset = () => {
    setSearchInput('');
    setSearchTerm('');
    setConferenceId('');
    setAreaId('');
    setRadius('');
    setPosition(null);
  };

  const handleGeolocate = () => {
    if (!navigator.geolocation) {
      showAlert('Geolocation is not supported by your browser.', 'danger');
      return;
    }
    showLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        showLoading(false);
        setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        if (!radius) setRadius('60');
        showAlert('Location detected! Showing nearest churches.', 'success');
      },
      (error) => {
        showLoading(false);
        let msg = 'Could not retrieve your location.';
        if (error.code === error.PERMISSION_DENIED) {
          msg = 'Location access was denied. Please allow location permissions to find churches near you.';
        }
        showAlert(msg, 'danger');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleClearLocation = () => {
    setPosition(null);
    setRadius('');
  };

  const selectedConference = conferences.find((c) => String(c.conference_id) === String(conferenceId));
  const selectedArea = areas.find((a) => String(a.area_id) === String(areaId));
  const resultCount = churches ? churches.length : 0;
  const mapPinCount = churches ? churches.filter((c) => c.latitude !== null && c.longitude !== null).length : 0;

  const filterParts = [];
  if (searchTerm) filterParts.push(`matching "${searchTerm}"`);
  if (selectedConference) filterParts.push(`in ${selectedConference.conference_name}`);
  if (selectedArea) filterParts.push(`(Area ${selectedArea.area_name})`);
  if (position) filterParts.push(`near you (${radius ? `within ${radius} km` : 'sorted by proximity'})`);

  return (
    <>
      <div className="bg-light border-bottom py-3 mb-4">
        <div className="container">
          <div className="row align-items-center">
            <div className="col-md-7">
              <h1 className="h3 fw-bold text-dark mb-0">Find a Church</h1>
              <p className="text-muted mb-0 small">Locate nearby congregations with map directions, coordinates, and leadership details</p>
            </div>
            <div className="col-md-5 text-md-end mt-2 mt-md-0 d-flex justify-content-md-end gap-2">
              <button type="button" className="btn btn-outline-success btn-sm rounded-pill px-3 fw-semibold shadow-sm" onClick={handleGeolocate}>
                <i className="bi bi-crosshair me-1"></i> Find Churches Near Me
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="container pb-5">
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body p-4">
            <div className="row g-3">
              <div className="col-lg-3 col-md-6">
                <label htmlFor="search-input" className="form-label fw-semibold small text-muted">Keyword Search</label>
                <div className="input-group">
                  <span className="input-group-text bg-white border-end-0 text-muted"><i className="bi bi-search"></i></span>
                  <input
                    type="text"
                    className="form-control border-start-0 ps-0"
                    id="search-input"
                    placeholder="Name, city, pastor..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); setSearchTerm(searchInput.trim()); } }}
                  />
                </div>
              </div>

              <div className="col-lg-3 col-md-6">
                <label htmlFor="conference-filter" className="form-label fw-semibold small text-muted">Conference</label>
                <select className="form-select" id="conference-filter" value={conferenceId} onChange={(e) => handleConferenceChange(e.target.value)}>
                  <option value="">All Conferences</option>
                  {conferences.map((c) => (
                    <option key={c.conference_id} value={c.conference_id}>{c.conference_name}</option>
                  ))}
                </select>
              </div>

              <div className="col-lg-2 col-md-6">
                <label htmlFor="area-filter" className="form-label fw-semibold small text-muted">Area</label>
                <select className="form-select" id="area-filter" value={areaId} onChange={(e) => setAreaId(e.target.value)}>
                  <option value="">All Areas</option>
                  {areas.map((a) => (
                    <option key={a.area_id} value={a.area_id}>
                      {conferenceId ? `Area ${a.area_name}` : `${a.conference_name} — Area ${a.area_name}`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-lg-2 col-md-6">
                <label htmlFor="radius-filter" className="form-label fw-semibold small text-muted">Distance Radius</label>
                <select className="form-select" id="radius-filter" value={radius} onChange={(e) => setRadius(e.target.value)}>
                  <option value="">Any Distance</option>
                  <option value="15">Within 15 km</option>
                  <option value="30">Within 30 km</option>
                  <option value="60">Within 60 km</option>
                  <option value="120">Within 120 km</option>
                </select>
              </div>

              <div className="col-lg-2 col-md-12 d-flex align-items-end gap-2">
                <button
                  type="button"
                  className="btn btn-primary flex-grow-1 fw-semibold"
                  onClick={() => setSearchTerm(searchInput.trim())}
                >
                  <i className="bi bi-search me-1"></i> Search
                </button>
                <button type="button" className="btn btn-outline-secondary" id="reset-btn" title="Reset all filters" onClick={handleReset}>
                  <i className="bi bi-arrow-counterclockwise"></i>
                </button>
              </div>
            </div>

            {position && (
              <div id="location-banner" className="alert alert-success mt-3 py-2 px-3 mb-0 d-flex align-items-center justify-content-between">
                <div className="small">
                  <i className="bi bi-geo-alt-fill text-success me-1"></i>
                  <strong>Location set:</strong> Searching relative to your coordinates. Sorted by distance (closest first).
                </div>
                <button type="button" className="btn btn-link btn-sm text-success text-decoration-none p-0 fw-semibold" onClick={handleClearLocation}>
                  <i className="bi bi-x-circle me-1"></i>Clear Location
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
          <div>
            <h5 className="fw-bold mb-0" id="results-count">
              {churches === null ? 'Loading churches...' : `Found ${resultCount} ${resultCount === 1 ? 'Church' : 'Churches'}`}
            </h5>
            <small className="text-muted" id="search-parameters">
              {filterParts.length > 0 ? `Filters: ${filterParts.join(' ')}` : 'Showing all churches in directory'}
            </small>
          </div>
          <div className="btn-group" role="group" aria-label="View Mode">
            <button type="button" className={`btn btn-outline-success btn-sm ${viewMode === 'grid' ? 'active' : ''}`} onClick={() => setViewMode('grid')}>
              <i className="bi bi-grid-fill me-1"></i> Cards View
            </button>
            <button type="button" className={`btn btn-outline-success btn-sm ${viewMode === 'split' ? 'active' : ''}`} onClick={() => setViewMode('split')}>
              <i className="bi bi-layout-split me-1"></i> Split View
            </button>
            <button type="button" className={`btn btn-outline-success btn-sm ${viewMode === 'map' ? 'active' : ''}`} onClick={() => setViewMode('map')}>
              <i className="bi bi-map-fill me-1"></i> Map View
            </button>
          </div>
        </div>

        <div id="map-section" className={`mb-4 ${viewMode === 'grid' ? 'd-none' : ''}`}>
          <div className="card border-0 shadow-sm overflow-hidden">
            <div className="card-header bg-white py-2 px-3 d-flex justify-content-between align-items-center border-bottom">
              <span className="small fw-bold text-dark"><i className="bi bi-map text-success me-1"></i> Church Locator Map (OpenStreetMap)</span>
              <span className="small text-muted" id="map-pins-count">{mapPinCount} {mapPinCount === 1 ? 'pin' : 'pins'} on map</span>
            </div>
            <div id="main-map" ref={mapContainerRef}></div>
          </div>
        </div>

        <div className={`row g-4 ${viewMode === 'map' ? 'd-none' : ''}`} id="churches-container">
          {churches === null && (
            <div className="col-12 text-center py-5">
              <div className="spinner-border text-success" role="status">
                <span className="visually-hidden">Loading churches...</span>
              </div>
              <p className="mt-3 text-muted">Loading church directory...</p>
            </div>
          )}
          {churches !== null && churches.length === 0 && !searching && (
            <div className="col-12 text-center py-5">
              <div className="p-5 bg-light rounded-4 border">
                <i className="bi bi-geo-alt text-muted" style={{ fontSize: '3rem' }}></i>
                <h4 className="mt-3 fw-bold">No Churches Found</h4>
                <p className="text-muted mb-3">No congregations matched your search criteria. Try broadening your distance radius or search terms.</p>
                <button className="btn btn-outline-success rounded-pill px-4" onClick={handleReset}>
                  <i className="bi bi-arrow-counterclockwise me-1"></i> Clear All Filters
                </button>
              </div>
            </div>
          )}
          {churches !== null && churches.map((church) => (
            <ChurchCard key={church.church_id} church={church} onClick={() => setModalChurchId(church.church_id)} />
          ))}
        </div>
      </div>

      {modalChurchId !== null && (
        <ChurchModal churchId={modalChurchId} onClose={() => setModalChurchId(null)} />
      )}
    </>
  );
}
