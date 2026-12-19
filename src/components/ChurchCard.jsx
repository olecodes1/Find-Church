export default function ChurchCard({ church, onClick }) {
  const areaName = church.area_name ? `Area ${church.area_name}` : 'Area Not Assigned';
  const confName = church.conference_name || 'Unknown Conference';
  const president = church.local_church_president_name || <span className="text-muted fst-italic">Not assigned</span>;
  const director = church.local_church_director_name || <span className="text-muted fst-italic">Not assigned</span>;
  const status = church.status || 'active';
  const isActive = status.toLowerCase() === 'active';
  const address = church.address || (church.city ? `${church.city}, ${church.province || ''}` : 'Address not specified');
  const hasDistance = church.distance_km !== undefined && church.distance_km !== null;

  return (
    <div className="col-md-6 col-lg-4">
      <div className="card church-card h-100 border-0 shadow-sm" onClick={onClick} title="Click to view details & directions" role="button">
        <div className="church-header p-3 bg-success text-white d-flex justify-content-between align-items-start">
          <h5 className="mb-0 fw-bold flex-grow-1 text-truncate pe-2">{church.local_church_name}</h5>
          <span className={`badge ${isActive ? 'bg-light text-success' : 'bg-secondary text-white'} rounded-pill small`}>{status}</span>
        </div>
        <div className="card-body d-flex flex-column p-3">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <div className="small fw-bold text-success">{confName}</div>
            {hasDistance && (
              <div className="distance-pill"><i className="bi bi-pin-map-fill"></i> {church.distance_km} km away</div>
            )}
          </div>
          <div className="small text-muted mb-2">
            <i className="bi bi-geo-alt-fill text-danger me-1"></i> {areaName} &bull; {address}
          </div>
          <div className="leadership-section rounded p-2 mb-3 bg-light border small">
            <div className="mb-1"><span className="text-secondary fw-semibold">President:</span> {president}</div>
            <div><span className="text-secondary fw-semibold">Director:</span> {director}</div>
            {church.members !== null && church.members !== undefined && (
              <div><span className="text-secondary fw-semibold">Members:</span> {church.members}</div>
            )}
          </div>
          <div className="mt-auto d-flex justify-content-between align-items-center pt-2 border-top">
            <span className="text-success small fw-semibold"><i className="bi bi-info-circle me-1"></i> Details &amp; Directions</span>
            <i className="bi bi-chevron-right text-muted small"></i>
          </div>
        </div>
      </div>
    </div>
  );
}
