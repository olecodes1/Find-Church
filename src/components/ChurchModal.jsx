import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { api } from '../api.js';
import { Modal } from '../ui.jsx';

export default function ChurchModal({ churchId, onClose }) {
  const [church, setChurch] = useState(null);
  const [error, setError] = useState(null);
  const mapRef = useRef(null);
  const mapContainerRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    setChurch(null);
    setError(null);
    api(`churches?id=${churchId}`)
      .then((data) => { if (!cancelled) setChurch(data); })
      .catch((err) => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [churchId]);

  useEffect(() => {
    if (!church || !mapContainerRef.current) return undefined;
    const lat = church.latitude ? parseFloat(church.latitude) : -26.2041;
    const lng = church.longitude ? parseFloat(church.longitude) : 28.0473;
    const hasCoords = Boolean(church.latitude && church.longitude);

    const timer = setTimeout(() => {
      if (!mapContainerRef.current) return;
      const map = L.map(mapContainerRef.current, {
        center: [lat, lng],
        zoom: hasCoords ? 14 : 6,
        zoomControl: true,
      });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
      }).addTo(map);
      if (hasCoords) {
        L.marker([lat, lng])
          .addTo(map)
          .bindPopup(`<b>${escapeHtml(church.local_church_name)}</b><br>${escapeHtml(church.address || '')}`)
          .openPopup();
      }
      map.invalidateSize();
      mapRef.current = map;
    }, 150);

    return () => {
      clearTimeout(timer);
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [church]);

  const destinationQuery = church
    ? church.latitude && church.longitude
      ? `${church.latitude},${church.longitude}`
      : church.address
        ? encodeURIComponent(church.address)
        : encodeURIComponent(`${church.local_church_name} AME Church South Africa`)
    : '';

  const status = church?.status || 'active';

  const title = (
    <div>
      <h5 className="modal-title fw-bold mb-0">{church?.local_church_name || 'Church Details'}</h5>
      <span className={`badge rounded-pill mt-1 ${status === 'active' ? 'bg-light text-success' : 'bg-secondary text-white'}`}>{status}</span>
    </div>
  );

  return (
    <Modal
      title={title}
      onClose={onClose}
      size="modal-lg"
      footer={<button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={onClose}>Close</button>}
    >
      {error && <div className="alert alert-danger">{error}</div>}
      {!church && !error && (
        <div className="text-center py-5">
          <div className="spinner-border text-success" role="status"></div>
          <p className="mt-2 text-muted">Loading church details...</p>
        </div>
      )}
      {church && (
        <>
          {church.distance_km !== undefined && church.distance_km !== null && (
            <div className="mb-3">
              <span className="distance-pill"><i className="bi bi-pin-map-fill"></i> {church.distance_km} km from your current location</span>
            </div>
          )}

          <div className="mb-4">
            <div className="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2">
              <span className="detail-section-title"><i className="bi bi-geo-alt-fill me-1"></i> Location &amp; Directions</span>
              <a href={`https://www.google.com/maps/dir/?api=1&destination=${destinationQuery}`} target="_blank" rel="noreferrer" className="btn btn-sm btn-primary rounded-pill px-3 fw-semibold">
                <i className="bi bi-cursor-fill me-1"></i> Get Directions in Google Maps
              </a>
            </div>
            <div id="church-modal-map" ref={mapContainerRef}></div>
            <div className="mt-2 text-muted small">
              <i className="bi bi-pin-map text-danger me-1"></i>
              <span className="fw-semibold text-dark">{church.address || 'Not specified'}</span>
              {' • '}
              <span>{[church.city, church.province].filter(Boolean).join(', ') || '—'}</span>
            </div>
          </div>

          <div className="row g-3 mb-4">
            <div className="col-md-6">
              <div className="border rounded p-3 bg-light h-100">
                <span className="detail-section-title d-block"><i className="bi bi-diagram-3 me-1"></i> Conference</span>
                <h6 className="fw-bold text-dark mb-1">{church.conference_name || '—'}</h6>
                <div className="small text-muted"><strong>President:</strong> {church.conference_president || 'Not assigned'}</div>
                <div className="small text-muted"><strong>Director:</strong> {church.conference_director || 'Not assigned'}</div>
              </div>
            </div>
            <div className="col-md-6">
              <div className="border rounded p-3 bg-light h-100">
                <span className="detail-section-title d-block"><i className="bi bi-diagram-2 me-1"></i> Presiding Elder Area</span>
                <h6 className="fw-bold text-dark mb-1">{church.area_name ? `Area ${church.area_name}` : '—'}</h6>
                <div className="small text-muted"><strong>Area President:</strong> {church.area_president_name || 'Not assigned'}</div>
                <div className="small text-muted"><strong>Area Director:</strong> {church.area_director_name || 'Not assigned'}</div>
              </div>
            </div>
          </div>

          <div className="border rounded p-3 bg-light mb-2">
            <span className="detail-section-title d-block mb-3"><i className="bi bi-people-fill me-1"></i> Local Congregation Leadership &amp; Contact</span>
            <div className="row g-3 small">
              <div className="col-sm-6">
                <div className="text-secondary fw-semibold">Local President</div>
                <div className="fw-bold text-dark">{church.local_church_president_name || 'Not assigned'}</div>
              </div>
              <div className="col-sm-6">
                <div className="text-secondary fw-semibold">Local Director</div>
                <div className="fw-bold text-dark">{church.local_church_director_name || 'Not assigned'}</div>
              </div>
              <div className="col-sm-6">
                <div className="text-secondary fw-semibold">Pastor</div>
                <div className="fw-bold text-dark">{church.pastor_name || 'Not assigned'}</div>
              </div>
              <div className="col-sm-6">
                <div className="text-secondary fw-semibold">Members</div>
                <div className="fw-bold text-dark">{church.members !== null && church.members !== undefined ? church.members : 'Not recorded'}</div>
              </div>
              <div className="col-sm-6">
                <div className="text-secondary fw-semibold">Contact Phone</div>
                {church.contact_phone ? (
                  <a href={`tel:${church.contact_phone}`} className="text-success fw-bold text-decoration-none">
                    <i className="bi bi-telephone-fill me-1"></i>{church.contact_phone}
                  </a>
                ) : '—'}
              </div>
              <div className="col-12">
                <div className="text-secondary fw-semibold">Contact Email</div>
                {church.contact_email ? (
                  <a href={`mailto:${church.contact_email}`} className="text-success fw-bold text-decoration-none">
                    <i className="bi bi-envelope-fill me-1"></i>{church.contact_email}
                  </a>
                ) : '—'}
              </div>
            </div>
          </div>
        </>
      )}
    </Modal>
  );
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
