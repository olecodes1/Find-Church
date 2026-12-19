import { useEffect, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import { api, getStatistics } from '../api.js';
import { useUI } from '../ui.jsx';

const FOREST_GREEN = '#228B22';
const FOREST_DARK = '#1a6b1a';
const CHART_COLORS = [
  '#228B22', '#2e8b2e', '#3cb371', '#66c266',
  '#8fd18f', '#1a6b1a', '#4a8f4a', '#7ab87a',
  '#20c997', '#0dcaf0', '#0d6efd', '#6610f2',
];

function shortenName(name) {
  if (!name) return '';
  return name.length > 22 ? name.substring(0, 20) + '…' : name;
}

function getConferenceAcronym(name) {
  if (!name) return 'Conf';
  if (name.includes('Mangena') || name.includes('Mokone')) return 'MMM';
  if (name.includes('East')) return 'East';
  if (name.includes('West')) return 'West';
  if (name.includes('Orangia')) return 'Orangia';
  if (name.includes('Natal')) return 'Natal';
  return name.substring(0, 8);
}

export default function Dashboard() {
  const { showAlert, showLoading } = useUI();
  const [overview, setOverview] = useState(null);
  const [conferenceStats, setConferenceStats] = useState([]);
  const [areaStats, setAreaStats] = useState([]);
  const [tree, setTree] = useState([]);
  const [conferences, setConferences] = useState([]);
  const [conferenceFilter, setConferenceFilter] = useState('');
  const [openConf, setOpenConf] = useState(0);
  const [openAreas, setOpenAreas] = useState({});

  const conferenceBarRef = useRef(null);
  const conferencePieRef = useRef(null);
  const areaBarRef = useRef(null);
  const charts = useRef({});

  useEffect(() => {
    let cancelled = false;
    showLoading(true);
    Promise.all([
      getStatistics('overview'),
      getStatistics('by_conference'),
      getStatistics('conference_tree'),
      getStatistics('by_area'),
      api('conferences'),
    ])
      .then(([ov, confStats, treeData, areaData, confList]) => {
        if (cancelled) return;
        setOverview(ov);
        setConferenceStats(confStats || []);
        setTree(treeData || []);
        setAreaStats(areaData || []);
        setConferences(confList || []);
        showLoading(false);
      })
      .catch((error) => {
        if (cancelled) return;
        showLoading(false);
        showAlert('Error loading dashboard data: ' + error.message, 'danger');
      });
    return () => { cancelled = true; };
  }, [showAlert, showLoading]);

  // Conference bar chart
  useEffect(() => {
    if (!conferenceBarRef.current || !conferenceStats.length) return;
    charts.current.conferenceBar?.destroy();
    charts.current.conferenceBar = new Chart(conferenceBarRef.current, {
      type: 'bar',
      data: {
        labels: conferenceStats.map((c) => shortenName(c.conference_name)),
        datasets: [{
          label: 'Local Churches',
          data: conferenceStats.map((c) => c.church_count || 0),
          backgroundColor: CHART_COLORS.slice(0, conferenceStats.length),
          borderColor: FOREST_DARK,
          borderWidth: 1,
          borderRadius: 6,
          borderSkipped: false,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(0,0,0,0.85)',
            titleFont: { weight: 'bold' },
            padding: 12,
            cornerRadius: 8,
            callbacks: {
              title: (items) => conferenceStats[items[0].dataIndex].conference_name,
              label: (item) => ` ${item.raw} churches`,
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0, font: { size: 12 } },
            grid: { color: 'rgba(0,0,0,0.05)' },
          },
          x: { ticks: { font: { size: 11 } }, grid: { display: false } },
        },
      },
    });
  }, [conferenceStats]);

  // Conference pie chart
  useEffect(() => {
    if (!conferencePieRef.current || !conferenceStats.length) return;
    charts.current.conferencePie?.destroy();
    const data = conferenceStats.map((c) => c.church_count || 0);
    charts.current.conferencePie = new Chart(conferencePieRef.current, {
      type: 'doughnut',
      data: {
        labels: conferenceStats.map((c) => shortenName(c.conference_name)),
        datasets: [{
          data,
          backgroundColor: CHART_COLORS.slice(0, conferenceStats.length),
          borderColor: '#fff',
          borderWidth: 2,
          hoverOffset: 6,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '55%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: { boxWidth: 12, padding: 10, font: { size: 11 } },
          },
          tooltip: {
            backgroundColor: 'rgba(0,0,0,0.85)',
            padding: 12,
            cornerRadius: 8,
            callbacks: {
              title: (items) => conferenceStats[items[0].dataIndex].conference_name,
              label: (item) => {
                const total = data.reduce((a, b) => a + b, 0);
                const pct = total > 0 ? Math.round((item.raw / total) * 100) : 0;
                return ` ${item.raw} churches (${pct}%)`;
              },
            },
          },
        },
      },
    });
  }, [conferenceStats]);

  // Area bar chart
  useEffect(() => {
    if (!areaBarRef.current || !areaStats.length) return;
    const isSingleConference = Boolean(conferenceFilter);
    const labels = areaStats.map((a) => {
      const aName = a.area_name || 'Unknown';
      if (isSingleConference) return `Area ${aName}`;
      return `${getConferenceAcronym(a.conference_name)} - Area ${aName}`;
    });
    const data = areaStats.map((a) => a.church_count || 0);
    const dynamicHeight = Math.max(250, areaStats.length * 20);
    areaBarRef.current.parentElement.style.height = `${dynamicHeight}px`;

    charts.current.areaBar?.destroy();
    charts.current.areaBar = new Chart(areaBarRef.current, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Churches',
          data,
          backgroundColor: areaStats.map((_, i) => CHART_COLORS[i % CHART_COLORS.length]),
          borderColor: FOREST_GREEN,
          borderWidth: 1,
          borderRadius: 4,
          borderSkipped: false,
        }],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(0,0,0,0.85)',
            padding: 12,
            cornerRadius: 8,
            callbacks: {
              title: (items) => {
                const idx = items[0].dataIndex;
                return `${areaStats[idx].conference_name} — Area ${areaStats[idx].area_name}`;
              },
              label: (item) => ` ${item.raw} churches`,
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: { precision: 0, font: { size: 11 } },
            grid: { color: 'rgba(0,0,0,0.05)' },
          },
          y: { ticks: { font: { size: 11 } }, grid: { display: false } },
        },
      },
    });
  }, [areaStats, conferenceFilter]);

  useEffect(() => () => {
    Object.values(charts.current).forEach((chart) => chart?.destroy());
    charts.current = {};
  }, []);

  const handleConferenceFilter = async (value) => {
    setConferenceFilter(value);
    try {
      const data = value
        ? await getStatistics('by_area', { conference_id: value })
        : await getStatistics('by_area');
      setAreaStats(data || []);
    } catch (error) {
      showAlert('Error loading area stats: ' + error.message, 'danger');
    }
  };

  const toggleArea = (key) => setOpenAreas((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <>
      <div className="dashboard-header py-4">
        <div className="container">
          <div className="d-flex align-items-center">
            <i className="bi bi-graph-up-arrow me-3" style={{ fontSize: '2.5rem' }}></i>
            <div>
              <h1 className="h2 fw-bold mb-0">Church Statistics Dashboard</h1>
              <p className="mb-0 mt-1 opacity-75 small">Comprehensive analytics on Conferences, Areas, and Local Congregations across the 19th District</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container py-4">
        <div className="row mb-4 g-3">
          <div className="col-md-3 col-sm-6">
            <div className="card stat-card h-100 border-0 shadow-sm">
              <div className="card-body text-center py-4">
                <div className="stat-icon mb-2 text-success"><i className="bi bi-diagram-3" style={{ fontSize: '2.2rem' }}></i></div>
                <div className="stat-value text-success">{overview?.total_conferences ?? 0}</div>
                <div className="stat-label">Conferences</div>
              </div>
            </div>
          </div>
          <div className="col-md-3 col-sm-6">
            <div className="card stat-card h-100 border-0 shadow-sm">
              <div className="card-body text-center py-4">
                <div className="stat-icon mb-2 text-dark"><i className="bi bi-list-ul" style={{ fontSize: '2.2rem' }}></i></div>
                <div className="stat-value text-dark">{overview?.total_areas ?? 0}</div>
                <div className="stat-label">Presiding Elder Areas</div>
              </div>
            </div>
          </div>
          <div className="col-md-3 col-sm-6">
            <div className="card stat-card h-100 border-0 shadow-sm">
              <div className="card-body text-center py-4">
                <div className="stat-icon mb-2 text-primary"><i className="bi bi-building" style={{ fontSize: '2.2rem' }}></i></div>
                <div className="stat-value text-primary">{overview?.total_churches ?? 0}</div>
                <div className="stat-label">Local Churches</div>
              </div>
            </div>
          </div>
          <div className="col-md-3 col-sm-6">
            <div className="card stat-card h-100 border-0 shadow-sm">
              <div className="card-body text-center py-4">
                <div className="stat-icon mb-2 text-success"><i className="bi bi-check-circle" style={{ fontSize: '2.2rem' }}></i></div>
                <div className="stat-value text-success">{overview?.active_churches ?? 0}</div>
                <div className="stat-label">Active Churches</div>
              </div>
            </div>
          </div>
        </div>

        <div className="row mb-4 g-4">
          <div className="col-lg-7">
            <div className="card h-100 border-0 shadow-sm">
              <div className="card-header bg-white border-bottom py-3">
                <h5 className="mb-0 fw-bold text-dark"><i className="bi bi-bar-chart text-success me-2"></i>Churches per Conference</h5>
              </div>
              <div className="card-body" style={{ minHeight: 280, position: 'relative' }}>
                <canvas ref={conferenceBarRef}></canvas>
              </div>
            </div>
          </div>
          <div className="col-lg-5">
            <div className="card h-100 border-0 shadow-sm">
              <div className="card-header bg-white border-bottom py-3">
                <h5 className="mb-0 fw-bold text-dark"><i className="bi bi-pie-chart text-success me-2"></i>Church Distribution</h5>
              </div>
              <div className="card-body d-flex align-items-center justify-content-center" style={{ minHeight: 280, position: 'relative' }}>
                <canvas ref={conferencePieRef}></canvas>
              </div>
            </div>
          </div>
        </div>

        <div className="row mb-4">
          <div className="col-12">
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-white border-bottom py-3">
                <h5 className="mb-0 fw-bold text-dark"><i className="bi bi-table text-success me-2"></i>Conference Leadership &amp; Summary</h5>
              </div>
              <div className="card-body p-0">
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th className="ps-3">Conference</th>
                        <th>President</th>
                        <th>Director</th>
                        <th>Provinces</th>
                        <th className="text-center">Areas</th>
                        <th className="text-center">Churches</th>
                        <th className="text-center pe-3">Active</th>
                      </tr>
                    </thead>
                    <tbody>
                      {conferenceStats.length === 0 && (
                        <tr>
                          <td colSpan="7" className="text-center text-muted py-4">No conference data available</td>
                        </tr>
                      )}
                      {conferenceStats.map((c) => (
                        <tr key={c.conference_id}>
                          <td className="ps-3 fw-bold text-dark">{c.conference_name}</td>
                          <td>{c.conference_president || <span className="text-muted fst-italic">Not assigned</span>}</td>
                          <td>{c.conference_director || <span className="text-muted fst-italic">Not assigned</span>}</td>
                          <td>
                            {(c.provinces || []).length
                              ? c.provinces.map((p) => (
                                  <span key={p} className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 me-1">{p}</span>
                                ))
                              : <span className="text-muted fst-italic">—</span>}
                          </td>
                          <td className="text-center"><span className="badge bg-secondary bg-opacity-10 text-dark px-2 py-1">{c.area_count || 0}</span></td>
                          <td className="text-center"><strong className="text-success">{c.church_count || 0}</strong></td>
                          <td className="text-center pe-3"><span className="badge bg-success bg-opacity-10 text-success px-2 py-1">{c.active_churches || 0}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="row mb-4">
          <div className="col-12">
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-white border-bottom py-3">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                  <h5 className="mb-0 fw-bold text-dark"><i className="bi bi-bar-chart-steps text-success me-2"></i>Churches per Area</h5>
                  <div className="d-flex align-items-center">
                    <label htmlFor="conference-filter" className="form-label mb-0 me-2 small text-muted fw-semibold">Filter:</label>
                    <select
                      className="form-select form-select-sm d-inline-block"
                      id="conference-filter"
                      style={{ minWidth: 240 }}
                      value={conferenceFilter}
                      onChange={(e) => handleConferenceFilter(e.target.value)}
                    >
                      <option value="">All Conferences</option>
                      {conferences.map((c) => (
                        <option key={c.conference_id} value={c.conference_id}>{c.conference_name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="card-body p-3" style={{ minHeight: 300, position: 'relative' }}>
                <canvas ref={areaBarRef}></canvas>
              </div>
            </div>
          </div>
        </div>

        <div className="row mb-4">
          <div className="col-12">
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-white border-bottom py-3">
                <h5 className="mb-0 fw-bold text-dark"><i className="bi bi-diagram-2 text-success me-2"></i>Conference Structure</h5>
              </div>
              <div className="card-body p-4">
                <p className="text-muted mb-4 small">Browse Conferences, Presiding Elder Areas, and Local Congregations below. Click any section to expand details.</p>
                <div className="accordion" id="conferenceTree">
                  {tree.map((conf, idx) => {
                    const isOpen = openConf === idx;
                    const totalChurches = (conf.areas || []).reduce((sum, a) => sum + (a.churches ? a.churches.length : 0), 0);
                    return (
                      <div className="accordion-item border rounded mb-3 shadow-sm overflow-hidden" key={conf.conference_id}>
                        <h2 className="accordion-header">
                          <button
                            className={`accordion-button ${isOpen ? '' : 'collapsed'} py-3 px-4`}
                            type="button"
                            onClick={() => setOpenConf(isOpen ? null : idx)}
                          >
                            <i className="bi bi-diagram-3 text-success me-2 fs-5"></i>
                            <strong className="fs-6 text-dark me-2">{conf.conference_name}</strong>
                            <span className="badge bg-success text-white me-1">{(conf.areas || []).length} areas</span>
                            <span className="badge bg-primary text-white">{totalChurches} churches</span>
                          </button>
                        </h2>
                        <div className={`accordion-collapse collapse ${isOpen ? 'show' : ''}`}>
                          <div className="accordion-body bg-white p-4">
                            <div className="row g-3 mb-4 p-3 bg-light rounded border">
                              <div className="col-md-4">
                                <small className="text-muted d-block fw-semibold">Conference President</small>
                                <span className="fw-medium">{conf.conference_president || <span className="text-muted fst-italic">Not assigned</span>}</span>
                              </div>
                              <div className="col-md-4">
                                <small className="text-muted d-block fw-semibold">Conference Director</small>
                                <span className="fw-medium">{conf.conference_director || <span className="text-muted fst-italic">Not assigned</span>}</span>
                              </div>
                              <div className="col-md-4">
                                <small className="text-muted d-block fw-semibold mb-1">Provinces</small>
                                <div>
                                  {(conf.provinces || []).length
                                    ? conf.provinces.map((p) => (
                                        <span key={p} className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 me-1">{p}</span>
                                      ))
                                    : <span className="text-muted fst-italic">—</span>}
                                </div>
                              </div>
                            </div>
                            <h6 className="fw-bold text-dark mb-3"><i className="bi bi-list-nested text-success me-1"></i> Presiding Elder Areas &amp; Churches</h6>
                            <div className="accordion">
                              {(conf.areas || []).map((area, aIdx) => {
                                const key = `${idx}-${aIdx}`;
                                const areaOpen = Boolean(openAreas[key]);
                                return (
                                  <div className="accordion-item border rounded mb-2 overflow-hidden" key={area.area_id}>
                                    <h3 className="accordion-header">
                                      <button
                                        className={`accordion-button ${areaOpen ? '' : 'collapsed'} py-2 px-3 bg-light`}
                                        type="button"
                                        onClick={() => toggleArea(key)}
                                      >
                                        <i className="bi bi-geo-alt text-success me-2"></i>
                                        <strong className="text-dark">Area {area.area_name}</strong>
                                        <span className="badge bg-secondary bg-opacity-10 text-dark ms-2">{(area.churches || []).length} churches</span>
                                      </button>
                                    </h3>
                                    <div className={`accordion-collapse collapse ${areaOpen ? 'show' : ''}`}>
                                      <ul className="list-group list-group-flush small mb-0">
                                        {(area.churches || []).length === 0 && (
                                          <li className="list-group-item text-muted py-2 px-3">No churches in this area</li>
                                        )}
                                        {(area.churches || []).map((ch) => (
                                          <li className="list-group-item d-flex justify-content-between align-items-center py-2 px-3" key={ch.church_id}>
                                            <span className="fw-medium"><i className="bi bi-building text-success me-2"></i>{ch.local_church_name}</span>
                                            <span className={`badge ${ch.status === 'active' ? 'bg-success bg-opacity-10 text-success' : 'bg-secondary text-white'} rounded-pill small`}>
                                              {ch.status || 'active'}
                                            </span>
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
