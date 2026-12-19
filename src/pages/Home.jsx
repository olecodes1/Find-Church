import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

export default function Home() {
  const [conferences, setConferences] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    api('conferences')
      .then((data) => { if (!cancelled) setConferences(data); })
      .catch((err) => { if (!cancelled) { setError(err.message); setConferences([]); } });
    return () => { cancelled = true; };
  }, []);

  return (
    <>
      <header className="hero-section text-center text-white py-5">
        <div className="container py-4">
          <span className="badge bg-light text-dark px-3 py-2 rounded-pill mb-3 fw-semibold shadow-sm">
            <i className="bi bi-geo-alt-fill text-success me-1"></i> Church Locator &amp; Hierarchy
          </span>
          <h1 className="display-4 fw-bold mb-3">Find Your AME Church Family</h1>
          <p className="lead mx-auto mb-4" style={{ maxWidth: 750 }}>
            Browse local churches across 5 Conferences, 46 Areas, and congregations throughout the 19th Episcopal District.
          </p>
          <div className="d-flex justify-content-center gap-3 flex-wrap">
            <Link to="/find-church" className="btn btn-light btn-lg px-4 fw-semibold shadow">
              <i className="bi bi-search me-2"></i>Find a Church
            </Link>
            <Link to="/dashboard" className="btn btn-outline-light btn-lg px-4 fw-semibold">
              <i className="bi bi-graph-up me-2"></i>View Dashboard
            </Link>
          </div>
        </div>
      </header>

      <section className="features-section py-5">
        <div className="container">
          <div className="row g-4">
            <div className="col-md-4">
              <div className="feature-card text-center p-4">
                <div className="feature-icon mb-3"><i className="bi bi-building"></i></div>
                <h4 className="fw-bold">Find Local Churches</h4>
                <p className="text-muted">Search and filter AME congregations by Conference, Area, or church name across all provinces.</p>
                <Link to="/find-church" className="btn btn-sm btn-outline-primary rounded-pill px-3">Browse Directory &rarr;</Link>
              </div>
            </div>
            <div className="col-md-4">
              <div className="feature-card text-center p-4">
                <div className="feature-icon mb-3"><i className="bi bi-diagram-3"></i></div>
                <h4 className="fw-bold">Conference Structure</h4>
                <p className="text-muted">Explore the 19th District hierarchy from Conferences down to Presiding Elder Areas and local churches.</p>
                <Link to="/dashboard" className="btn btn-sm btn-outline-primary rounded-pill px-3">View Structure &rarr;</Link>
              </div>
            </div>
            <div className="col-md-4">
              <div className="feature-card text-center p-4">
                <div className="feature-icon mb-3"><i className="bi bi-pie-chart"></i></div>
                <h4 className="fw-bold">District Statistics</h4>
                <p className="text-muted">Interactive visual analytics on church counts, active congregations, and area distribution.</p>
                <Link to="/dashboard" className="btn btn-sm btn-outline-primary rounded-pill px-3">View Analytics &rarr;</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="conferences-section py-5 bg-light">
        <div className="container">
          <div className="text-center mb-5">
            <h2 className="fw-bold">19th Episcopal District Conferences</h2>
            <p className="text-muted">Overview of the five constituent Conferences and their leadership</p>
          </div>
          <div className="row g-4">
            {conferences === null && (
              <div className="col-12 text-center py-5">
                <div className="spinner-border text-success" role="status">
                  <span className="visually-hidden">Loading Conferences...</span>
                </div>
                <p className="mt-3 text-muted">Loading conferences...</p>
              </div>
            )}
            {error && (
              <div className="col-12 text-center py-4">
                <div className="alert alert-danger d-inline-block">
                  <i className="bi bi-exclamation-triangle me-2"></i> Failed to load conferences: {error}
                </div>
              </div>
            )}
            {conferences && conferences.length === 0 && !error && (
              <div className="col-12 text-center py-4 text-muted">No conference data found.</div>
            )}
            {conferences && conferences.map((conf) => (
              <div className="col-md-6 col-lg-4" key={conf.conference_id}>
                <div className="card conference-card h-100 border-0 shadow-sm">
                  <div className="card-header bg-success text-white py-3">
                    <h5 className="mb-0 fw-bold">{conf.conference_name}</h5>
                  </div>
                  <div className="card-body d-flex flex-column">
                    <div className="mb-3">
                      <div className="small text-muted mb-1 fw-semibold">Provinces Covered</div>
                      <div className="d-flex flex-wrap">
                        {(conf.provinces || []).length
                          ? conf.provinces.map((p) => (
                              <span className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 me-1 mb-1" key={p}>{p}</span>
                            ))
                          : <span className="text-muted small">None listed</span>}
                      </div>
                    </div>
                    <div className="leadership-section rounded p-3 mb-3 bg-light">
                      <h6 className="fw-bold text-success mb-2 small text-uppercase">Leadership</h6>
                      <div className="small mb-1">
                        <strong className="text-secondary">President:</strong>{' '}
                        <span className="text-dark">{conf.conference_president || 'Not assigned'}</span>
                      </div>
                      <div className="small">
                        <strong className="text-secondary">Director:</strong>{' '}
                        <span className="text-dark">{conf.conference_director || 'Not assigned'}</span>
                      </div>
                    </div>
                    <div className="row g-2 text-center mt-auto mb-3">
                      <div className="col-6">
                        <div className="border rounded p-2 bg-white">
                          <div className="fs-5 fw-bold text-success">{conf.area_count || 0}</div>
                          <div className="small text-muted">Areas</div>
                        </div>
                      </div>
                      <div className="col-6">
                        <div className="border rounded p-2 bg-white">
                          <div className="fs-5 fw-bold text-primary">{conf.church_count || 0}</div>
                          <div className="small text-muted">Churches</div>
                        </div>
                      </div>
                    </div>
                    <Link to={`/find-church?conference_id=${conf.conference_id}`} className="btn btn-outline-success w-100 rounded-pill fw-semibold">
                      <i className="bi bi-search me-1"></i> View Churches
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
