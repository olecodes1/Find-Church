import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, jsonRequest } from '../api.js';
import { useUI, Modal } from '../ui.jsx';
import { useAuth } from '../auth.jsx';
import AdminAuth from '../components/AdminAuth.jsx';

const emptyChurchForm = {
  church_id: '',
  local_church_name: '',
  conference_id: '',
  area_id: '',
  local_church_president_name: '',
  local_church_director_name: '',
  pastor_name: '',
  contact_phone: '',
  contact_email: '',
  members: '',
  address: '',
  city: '',
  province: '',
  status: 'active',
  latitude: '',
  longitude: '',
};

const emptyConferenceForm = {
  conference_id: '',
  conference_name: '',
  conference_president: '',
  conference_director: '',
  provinces: '',
};

const emptyAreaForm = {
  area_id: '',
  conference_id: '',
  area_name: '',
  area_president_name: '',
  area_director_name: '',
};

function AdminPortal() {
  const { showAlert, showLoading } = useUI();
  const auth = useAuth();

  const [activeTab, setActiveTab] = useState('churches');
  const [data, setData] = useState({ conferences: [], areas: [], churches: [] });

  const [churchSearch, setChurchSearch] = useState('');
  const [churchConfFilter, setChurchConfFilter] = useState('');
  const [churchStatusFilter, setChurchStatusFilter] = useState('');
  const [areaSearch, setAreaSearch] = useState('');
  const [areaConfFilter, setAreaConfFilter] = useState('');

  const [churchForm, setChurchForm] = useState(null); // null | form object
  const [conferenceForm, setConferenceForm] = useState(null);
  const [areaForm, setAreaForm] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadAll = useCallback(async () => {
    showLoading(true);
    try {
      const [conferences, areas, churches] = await Promise.all([
        api('conferences'),
        api('areas'),
        api('churches'),
      ]);
      setData({
        conferences: conferences || [],
        areas: areas || [],
        churches: churches || [],
      });
    } catch (error) {
      showAlert('Failed to load admin data: ' + error.message, 'danger');
    } finally {
      showLoading(false);
    }
  }, [showAlert, showLoading]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const filteredChurches = useMemo(() => {
    const term = churchSearch.toLowerCase().trim();
    return data.churches.filter((c) => {
      const matchesTerm = !term ||
        (c.local_church_name && c.local_church_name.toLowerCase().includes(term)) ||
        (c.city && c.city.toLowerCase().includes(term)) ||
        (c.pastor_name && c.pastor_name.toLowerCase().includes(term)) ||
        (c.local_church_president_name && c.local_church_president_name.toLowerCase().includes(term));
      const matchesConf = !churchConfFilter || String(c.conference_id) === String(churchConfFilter);
      const matchesStatus = !churchStatusFilter || (c.status || 'active').toLowerCase() === churchStatusFilter.toLowerCase();
      return matchesTerm && matchesConf && matchesStatus;
    });
  }, [data.churches, churchSearch, churchConfFilter, churchStatusFilter]);

  const filteredAreas = useMemo(() => {
    const term = areaSearch.toLowerCase().trim();
    return data.areas.filter((a) => {
      const matchesTerm = !term ||
        (a.area_name && String(a.area_name).toLowerCase().includes(term)) ||
        (a.area_president_name && a.area_president_name.toLowerCase().includes(term)) ||
        (a.area_director_name && a.area_director_name.toLowerCase().includes(term));
      const matchesConf = !areaConfFilter || String(a.conference_id) === String(areaConfFilter);
      return matchesTerm && matchesConf;
    });
  }, [data.areas, areaSearch, areaConfFilter]);

  // ----- Church modal -----
  const openCreateChurch = () => setChurchForm({ ...emptyChurchForm });

  const openEditChurch = async (churchId) => {
    showLoading(true);
    try {
      const church = await api(`churches?id=${churchId}`);
      setChurchForm({
        church_id: church.church_id,
        local_church_name: church.local_church_name || '',
        conference_id: church.conference_id ?? '',
        area_id: church.area_id ?? '',
        local_church_president_name: church.local_church_president_name || '',
        local_church_director_name: church.local_church_director_name || '',
        pastor_name: church.pastor_name || '',
        contact_phone: church.contact_phone || '',
        contact_email: church.contact_email || '',
        members: church.members ?? '',
        address: church.address || '',
        city: church.city || '',
        province: church.province || '',
        status: church.status || 'active',
        latitude: church.latitude ?? '',
        longitude: church.longitude ?? '',
      });
    } catch (error) {
      showAlert('Could not load church details: ' + error.message, 'danger');
    } finally {
      showLoading(false);
    }
  };

  const submitChurch = async (event) => {
    event.preventDefault();
    if (!churchForm.conference_id || !churchForm.area_id) {
      showAlert('Please select a conference and an area.', 'danger');
      return;
    }
    const isEdit = Boolean(churchForm.church_id);
    const payload = {
      local_church_name: churchForm.local_church_name.trim(),
      conference_id: parseInt(churchForm.conference_id, 10),
      area_id: parseInt(churchForm.area_id, 10),
      local_church_president_name: churchForm.local_church_president_name.trim() || null,
      local_church_director_name: churchForm.local_church_director_name.trim() || null,
      pastor_name: churchForm.pastor_name.trim() || null,
      contact_phone: churchForm.contact_phone.trim() || null,
      contact_email: churchForm.contact_email.trim() || null,
      members: churchForm.members === '' ? null : parseInt(churchForm.members, 10),
      address: churchForm.address.trim() || null,
      city: churchForm.city.trim() || null,
      province: churchForm.province.trim() || null,
      status: churchForm.status,
      latitude: churchForm.latitude === '' ? null : churchForm.latitude,
      longitude: churchForm.longitude === '' ? null : churchForm.longitude,
    };

    showLoading(true);
    try {
      const endpoint = isEdit ? `churches?id=${churchForm.church_id}` : 'churches';
      await api(endpoint, jsonRequest(isEdit ? 'PUT' : 'POST', payload));
      showLoading(false);
      setChurchForm(null);
      showAlert(`Church "${payload.local_church_name}" successfully ${isEdit ? 'updated' : 'created'}!`, 'success');
      await loadAll();
    } catch (error) {
      showLoading(false);
      showAlert('Error saving church: ' + error.message, 'danger');
    }
  };

  // ----- Conference modal -----
  const openCreateConference = () => setConferenceForm({ ...emptyConferenceForm });

  const openEditConference = async (confId) => {
    showLoading(true);
    try {
      const conf = await api(`conferences?id=${confId}`);
      setConferenceForm({
        conference_id: conf.conference_id,
        conference_name: conf.conference_name || '',
        conference_president: conf.conference_president || '',
        conference_director: conf.conference_director || '',
        provinces: (conf.provinces || []).join(', '),
      });
    } catch (error) {
      showAlert('Could not load conference: ' + error.message, 'danger');
    } finally {
      showLoading(false);
    }
  };

  const submitConference = async (event) => {
    event.preventDefault();
    const isEdit = Boolean(conferenceForm.conference_id);
    const payload = {
      conference_name: conferenceForm.conference_name.trim(),
      conference_president: conferenceForm.conference_president.trim() || null,
      conference_director: conferenceForm.conference_director.trim() || null,
      provinces: conferenceForm.provinces.split(',').map((p) => p.trim()).filter(Boolean),
    };

    showLoading(true);
    try {
      const endpoint = isEdit ? `conferences?id=${conferenceForm.conference_id}` : 'conferences';
      await api(endpoint, jsonRequest(isEdit ? 'PUT' : 'POST', payload));
      showLoading(false);
      setConferenceForm(null);
      showAlert(`Conference "${payload.conference_name}" successfully ${isEdit ? 'updated' : 'created'}!`, 'success');
      await loadAll();
    } catch (error) {
      showLoading(false);
      showAlert('Error saving conference: ' + error.message, 'danger');
    }
  };

  // ----- Area modal -----
  const openCreateArea = () => setAreaForm({ ...emptyAreaForm });

  const openEditArea = async (areaId) => {
    showLoading(true);
    try {
      const area = await api(`areas?id=${areaId}`);
      setAreaForm({
        area_id: area.area_id,
        conference_id: area.conference_id ?? '',
        area_name: area.area_name || '',
        area_president_name: area.area_president_name || '',
        area_director_name: area.area_director_name || '',
      });
    } catch (error) {
      showAlert('Could not load area details: ' + error.message, 'danger');
    } finally {
      showLoading(false);
    }
  };

  const submitArea = async (event) => {
    event.preventDefault();
    if (!areaForm.conference_id) {
      showAlert('Please select a conference.', 'danger');
      return;
    }
    const isEdit = Boolean(areaForm.area_id);
    const payload = {
      conference_id: parseInt(areaForm.conference_id, 10),
      area_name: areaForm.area_name.trim(),
      area_president_name: areaForm.area_president_name.trim() || null,
      area_director_name: areaForm.area_director_name.trim() || null,
    };

    showLoading(true);
    try {
      const endpoint = isEdit ? `areas?id=${areaForm.area_id}` : 'areas';
      await api(endpoint, jsonRequest(isEdit ? 'PUT' : 'POST', payload));
      showLoading(false);
      setAreaForm(null);
      showAlert(`Area "${payload.area_name}" successfully ${isEdit ? 'updated' : 'created'}!`, 'success');
      await loadAll();
    } catch (error) {
      showLoading(false);
      showAlert('Error saving area: ' + error.message, 'danger');
    }
  };

  // ----- Delete -----
  const executeDelete = async () => {
    if (!deleteTarget) return;
    showLoading(true);
    try {
      const endpoint = `${deleteTarget.type}?id=${deleteTarget.id}`;
      await api(endpoint, { method: 'DELETE' });
      showLoading(false);
      setDeleteTarget(null);
      showAlert(`Successfully deleted ${deleteTarget.type === 'churches' ? 'church' : deleteTarget.type === 'conferences' ? 'conference' : 'area'} "${deleteTarget.name}".`, 'success');
      await loadAll();
    } catch (error) {
      showLoading(false);
      showAlert('Failed to delete item: ' + error.message, 'danger');
    }
  };

  const formAreas = churchForm
    ? data.areas.filter((a) => String(a.conference_id) === String(churchForm.conference_id))
    : [];

  const updateChurch = (field, value) => setChurchForm((prev) => {
    const next = { ...prev, [field]: value };
    if (field === 'conference_id') next.area_id = '';
    return next;
  });

  const deleteLabel = deleteTarget
    ? deleteTarget.type === 'churches' ? 'church' : deleteTarget.type === 'conferences' ? 'conference' : 'area'
    : '';

  return (
    <>
      <div className="dashboard-header py-4">
        <div className="container">
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
            <div className="d-flex align-items-center">
              <i className="bi bi-gear-fill me-3" style={{ fontSize: '2.2rem' }}></i>
              <div>
                <h1 className="h3 fw-bold mb-0">Management Portal</h1>
                <p className="mb-0 mt-1 opacity-75 small">Manage Churches, Presiding Elder Areas, Conferences, and District Leadership</p>
              </div>
            </div>
            <div className="d-flex gap-2 align-items-center">
              {auth.user && (
                <span className="small opacity-75 d-none d-md-inline">
                  <i className="bi bi-person-circle me-1"></i>{auth.user.username}
                </span>
              )}
              <button type="button" className="btn btn-light btn-sm rounded-pill px-3 fw-semibold shadow-sm" onClick={loadAll}>
                <i className="bi bi-arrow-clockwise me-1"></i> Refresh Data
              </button>
              <button type="button" className="btn btn-outline-light btn-sm rounded-pill px-3 fw-semibold" onClick={() => auth.logout()}>
                <i className="bi bi-box-arrow-right me-1"></i> Sign out
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="container py-4">
        <ul className="nav nav-pills mb-4 bg-white p-2 rounded-4 shadow-sm border">
          <li className="nav-item">
            <button className={`nav-link ${activeTab === 'churches' ? 'active' : ''}`} type="button" onClick={() => setActiveTab('churches')}>
              <i className="bi bi-building me-2"></i>Churches ({data.churches.length})
            </button>
          </li>
          <li className="nav-item">
            <button className={`nav-link ${activeTab === 'conferences' ? 'active' : ''}`} type="button" onClick={() => setActiveTab('conferences')}>
              <i className="bi bi-diagram-3 me-2"></i>Conferences ({data.conferences.length})
            </button>
          </li>
          <li className="nav-item">
            <button className={`nav-link ${activeTab === 'areas' ? 'active' : ''}`} type="button" onClick={() => setActiveTab('areas')}>
              <i className="bi bi-diagram-2 me-2"></i>Areas ({data.areas.length})
            </button>
          </li>
        </ul>

        {activeTab === 'churches' && (
          <div className="card border-0 shadow-sm rounded-4 mb-4">
            <div className="card-body p-4">
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
                <div>
                  <h4 className="fw-bold mb-0">Local Churches Directory</h4>
                  <small className="text-muted">Add, update, or remove local congregations and geographic coordinates</small>
                </div>
                <button type="button" className="btn btn-primary rounded-pill px-4 fw-semibold shadow-sm" onClick={openCreateChurch}>
                  <i className="bi bi-plus-circle me-1"></i> Add New Church
                </button>
              </div>

              <div className="row g-2 mb-3 bg-light p-3 rounded-3 border">
                <div className="col-md-4">
                  <input type="text" className="form-control form-control-sm" placeholder="Search church name, city, pastor..." value={churchSearch} onChange={(e) => setChurchSearch(e.target.value)} />
                </div>
                <div className="col-md-3">
                  <select className="form-select form-select-sm" value={churchConfFilter} onChange={(e) => setChurchConfFilter(e.target.value)}>
                    <option value="">All Conferences</option>
                    {data.conferences.map((c) => <option key={c.conference_id} value={c.conference_id}>{c.conference_name}</option>)}
                  </select>
                </div>
                <div className="col-md-3">
                  <select className="form-select form-select-sm" value={churchStatusFilter} onChange={(e) => setChurchStatusFilter(e.target.value)}>
                    <option value="">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                <div className="col-md-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm w-100"
                    onClick={() => { setChurchSearch(''); setChurchConfFilter(''); setChurchStatusFilter(''); }}
                  >
                    <i className="bi bi-arrow-counterclockwise me-1"></i> Reset
                  </button>
                </div>
              </div>

              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th style={{ width: 50 }}>ID</th>
                      <th>Church Name</th>
                      <th>Conference &amp; Area</th>
                      <th>City &amp; Location</th>
                      <th>Leadership &amp; Pastor</th>
                      <th className="text-center">Members</th>
                      <th className="text-center">Status</th>
                      <th className="text-end pe-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredChurches.length === 0 && (
                      <tr><td colSpan="8" className="text-center py-4 text-muted">No churches found.</td></tr>
                    )}
                    {filteredChurches.map((c) => {
                      const status = c.status || 'active';
                      const isActive = status.toLowerCase() === 'active';
                      return (
                        <tr key={c.church_id}>
                          <td className="text-muted small">{c.church_id}</td>
                          <td>
                            <strong className="text-dark">{c.local_church_name}</strong>
                            {c.address && <div className="small text-muted text-truncate" style={{ maxWidth: 240 }}>{c.address}</div>}
                          </td>
                          <td>
                            <div className="small fw-semibold text-success">{c.conference_name || '—'}</div>
                            <div className="small text-muted">{c.area_name ? `Area ${c.area_name}` : 'Area —'}</div>
                          </td>
                          <td>
                            <div className="small">
                              {c.city ? <>{c.city}{c.province ? `, ${c.province}` : ''}</> : <span className="text-muted fst-italic">No location</span>}
                              {c.latitude && c.longitude && (
                                <span className="badge bg-light text-dark border ms-1" title={`${c.latitude}, ${c.longitude}`}>
                                  <i className="bi bi-geo-alt text-success"></i> GPS
                                </span>
                              )}
                            </div>
                          </td>
                          <td>
                            <div className="small">
                              {c.pastor_name && <div><strong className="text-secondary">Pastor:</strong> {c.pastor_name}</div>}
                              {c.local_church_president_name && <div><strong className="text-secondary">Pres:</strong> {c.local_church_president_name}</div>}
                              {c.local_church_director_name && <div><strong className="text-secondary">Dir:</strong> {c.local_church_director_name}</div>}
                              {!c.pastor_name && !c.local_church_president_name && !c.local_church_director_name && (
                                <span className="text-muted fst-italic">Not assigned</span>
                              )}
                            </div>
                          </td>
                          <td className="text-center">
                            {c.members !== null && c.members !== undefined ? <strong>{c.members}</strong> : <span className="text-muted">—</span>}
                          </td>
                          <td className="text-center">
                            <span className={`badge ${isActive ? 'bg-success bg-opacity-10 text-success border border-success border-opacity-25' : 'bg-secondary text-white'} rounded-pill px-2 py-1`}>{status}</span>
                          </td>
                          <td className="text-end pe-3">
                            <div className="btn-group btn-group-sm">
                              <button type="button" className="btn btn-outline-primary" title="Edit Church" onClick={() => openEditChurch(c.church_id)}>
                                <i className="bi bi-pencil"></i>
                              </button>
                              <button type="button" className="btn btn-outline-danger" title="Delete Church" onClick={() => setDeleteTarget({ type: 'churches', id: c.church_id, name: c.local_church_name })}>
                                <i className="bi bi-trash"></i>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'conferences' && (
          <div className="card border-0 shadow-sm rounded-4 mb-4">
            <div className="card-body p-4">
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
                <div>
                  <h4 className="fw-bold mb-0">Conferences Management</h4>
                  <small className="text-muted">Manage District Conferences, Leadership, and Province coverages</small>
                </div>
                <button type="button" className="btn btn-primary rounded-pill px-4 fw-semibold shadow-sm" onClick={openCreateConference}>
                  <i className="bi bi-plus-circle me-1"></i> Add New Conference
                </button>
              </div>
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th style={{ width: 50 }}>ID</th>
                      <th>Conference Name</th>
                      <th>President</th>
                      <th>Director</th>
                      <th>Provinces</th>
                      <th className="text-center">Areas</th>
                      <th className="text-center">Churches</th>
                      <th className="text-end pe-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.conferences.length === 0 && (
                      <tr><td colSpan="8" className="text-center py-4 text-muted">No conferences found.</td></tr>
                    )}
                    {data.conferences.map((c) => (
                      <tr key={c.conference_id}>
                        <td className="text-muted small">{c.conference_id}</td>
                        <td><strong className="text-dark">{c.conference_name}</strong></td>
                        <td>{c.conference_president || <span className="text-muted fst-italic">Not assigned</span>}</td>
                        <td>{c.conference_director || <span className="text-muted fst-italic">Not assigned</span>}</td>
                        <td>
                          {(c.provinces || []).length
                            ? c.provinces.map((p) => (
                                <span key={p} className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 me-1 mb-1">{p}</span>
                              ))
                            : <span className="text-muted fst-italic">—</span>}
                        </td>
                        <td className="text-center"><span className="badge bg-secondary bg-opacity-10 text-dark px-2 py-1">{c.area_count || 0}</span></td>
                        <td className="text-center"><strong className="text-success">{c.church_count || 0}</strong></td>
                        <td className="text-end pe-3">
                          <div className="btn-group btn-group-sm">
                            <button type="button" className="btn btn-outline-primary" title="Edit Conference" onClick={() => openEditConference(c.conference_id)}>
                              <i className="bi bi-pencil"></i>
                            </button>
                            <button type="button" className="btn btn-outline-danger" title="Delete Conference" onClick={() => setDeleteTarget({ type: 'conferences', id: c.conference_id, name: c.conference_name })}>
                              <i className="bi bi-trash"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'areas' && (
          <div className="card border-0 shadow-sm rounded-4 mb-4">
            <div className="card-body p-4">
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
                <div>
                  <h4 className="fw-bold mb-0">Presiding Elder Areas</h4>
                  <small className="text-muted">Manage Areas under each Conference and their presiding officers</small>
                </div>
                <button type="button" className="btn btn-primary rounded-pill px-4 fw-semibold shadow-sm" onClick={openCreateArea}>
                  <i className="bi bi-plus-circle me-1"></i> Add New Area
                </button>
              </div>

              <div className="row g-2 mb-3 bg-light p-3 rounded-3 border">
                <div className="col-md-6">
                  <input type="text" className="form-control form-control-sm" placeholder="Search area name or leadership..." value={areaSearch} onChange={(e) => setAreaSearch(e.target.value)} />
                </div>
                <div className="col-md-4">
                  <select className="form-select form-select-sm" value={areaConfFilter} onChange={(e) => setAreaConfFilter(e.target.value)}>
                    <option value="">All Conferences</option>
                    {data.conferences.map((c) => <option key={c.conference_id} value={c.conference_id}>{c.conference_name}</option>)}
                  </select>
                </div>
                <div className="col-md-2">
                  <button type="button" className="btn btn-outline-secondary btn-sm w-100" onClick={() => { setAreaSearch(''); setAreaConfFilter(''); }}>
                    <i className="bi bi-arrow-counterclockwise me-1"></i> Reset
                  </button>
                </div>
              </div>

              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th style={{ width: 50 }}>ID</th>
                      <th>Area Name</th>
                      <th>Conference</th>
                      <th>Area President</th>
                      <th>Area Director</th>
                      <th className="text-center">Churches</th>
                      <th className="text-end pe-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAreas.length === 0 && (
                      <tr><td colSpan="7" className="text-center py-4 text-muted">No areas found.</td></tr>
                    )}
                    {filteredAreas.map((a) => (
                      <tr key={a.area_id}>
                        <td className="text-muted small">{a.area_id}</td>
                        <td><strong className="text-dark">Area {a.area_name}</strong></td>
                        <td><span className="text-success fw-semibold">{a.conference_name || '—'}</span></td>
                        <td>{a.area_president_name || <span className="text-muted fst-italic">Not assigned</span>}</td>
                        <td>{a.area_director_name || <span className="text-muted fst-italic">Not assigned</span>}</td>
                        <td className="text-center"><span className="badge bg-secondary bg-opacity-10 text-dark px-2 py-1">{a.church_count || 0}</span></td>
                        <td className="text-end pe-3">
                          <div className="btn-group btn-group-sm">
                            <button type="button" className="btn btn-outline-primary" title="Edit Area" onClick={() => openEditArea(a.area_id)}>
                              <i className="bi bi-pencil"></i>
                            </button>
                            <button type="button" className="btn btn-outline-danger" title="Delete Area" onClick={() => setDeleteTarget({ type: 'areas', id: a.area_id, name: `Area ${a.area_name}` })}>
                              <i className="bi bi-trash"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Church modal */}
      {churchForm && (
        <Modal
          title={churchForm.church_id ? 'Edit Church' : 'Add Church'}
          onClose={() => setChurchForm(null)}
          size="modal-lg"
          footer={(
            <>
              <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={() => setChurchForm(null)}>Cancel</button>
              <button type="submit" form="churchForm" className="btn btn-success rounded-pill px-4 fw-semibold">Save Church</button>
            </>
          )}
        >
          <form id="churchForm" onSubmit={submitChurch}>
            <div className="row g-3">
              <div className="col-md-12">
                <label htmlFor="form-church-name" className="form-label fw-semibold small">Local Church Name <span className="text-danger">*</span></label>
                <input type="text" className="form-control" id="form-church-name" required placeholder="e.g. Lake Bethesda AME Church" value={churchForm.local_church_name} onChange={(e) => updateChurch('local_church_name', e.target.value)} />
              </div>
              <div className="col-md-6">
                <label htmlFor="form-church-conf" className="form-label fw-semibold small">Conference <span className="text-danger">*</span></label>
                <select className="form-select" id="form-church-conf" required value={churchForm.conference_id} onChange={(e) => updateChurch('conference_id', e.target.value)}>
                  <option value="">Select Conference</option>
                  {data.conferences.map((c) => <option key={c.conference_id} value={c.conference_id}>{c.conference_name}</option>)}
                </select>
              </div>
              <div className="col-md-6">
                <label htmlFor="form-church-area" className="form-label fw-semibold small">Presiding Elder Area <span className="text-danger">*</span></label>
                <select className="form-select" id="form-church-area" required value={churchForm.area_id} onChange={(e) => updateChurch('area_id', e.target.value)}>
                  <option value="">{churchForm.conference_id ? 'Select Area' : 'Select Conference First'}</option>
                  {formAreas.map((a) => <option key={a.area_id} value={a.area_id}>Area {a.area_name}</option>)}
                </select>
              </div>
              <div className="col-md-6">
                <label htmlFor="form-church-pres" className="form-label fw-semibold small">Local Church President</label>
                <input type="text" className="form-control" id="form-church-pres" placeholder="e.g. Brother John Doe" value={churchForm.local_church_president_name} onChange={(e) => updateChurch('local_church_president_name', e.target.value)} />
              </div>
              <div className="col-md-6">
                <label htmlFor="form-church-dir" className="form-label fw-semibold small">Local Church Director</label>
                <input type="text" className="form-control" id="form-church-dir" placeholder="e.g. Sister Jane Smith" value={churchForm.local_church_director_name} onChange={(e) => updateChurch('local_church_director_name', e.target.value)} />
              </div>
              <div className="col-md-4">
                <label htmlFor="form-church-pastor" className="form-label fw-semibold small">Pastor</label>
                <input type="text" className="form-control" id="form-church-pastor" placeholder="e.g. Rev. T. Mokoena" value={churchForm.pastor_name} onChange={(e) => updateChurch('pastor_name', e.target.value)} />
              </div>
              <div className="col-md-4">
                <label htmlFor="form-church-phone" className="form-label fw-semibold small">Contact Phone</label>
                <input type="text" className="form-control" id="form-church-phone" placeholder="e.g. 011 555 0101" value={churchForm.contact_phone} onChange={(e) => updateChurch('contact_phone', e.target.value)} />
              </div>
              <div className="col-md-4">
                <label htmlFor="form-church-email" className="form-label fw-semibold small">Contact Email</label>
                <input type="email" className="form-control" id="form-church-email" placeholder="e.g. church@ame19.org" value={churchForm.contact_email} onChange={(e) => updateChurch('contact_email', e.target.value)} />
              </div>
              <div className="col-md-4">
                <label htmlFor="form-church-members" className="form-label fw-semibold small">Members</label>
                <input type="number" min="0" className="form-control" id="form-church-members" placeholder="e.g. 24" value={churchForm.members} onChange={(e) => updateChurch('members', e.target.value)} />
              </div>
              <div className="col-md-12">
                <label htmlFor="form-church-address" className="form-label fw-semibold small">Full Physical Address</label>
                <input type="text" className="form-control" id="form-church-address" placeholder="e.g. 12 Church Street, Soweto, Gauteng" value={churchForm.address} onChange={(e) => updateChurch('address', e.target.value)} />
              </div>
              <div className="col-md-4">
                <label htmlFor="form-church-city" className="form-label fw-semibold small">City / Town</label>
                <input type="text" className="form-control" id="form-church-city" placeholder="e.g. Soweto" value={churchForm.city} onChange={(e) => updateChurch('city', e.target.value)} />
              </div>
              <div className="col-md-4">
                <label htmlFor="form-church-province" className="form-label fw-semibold small">Province</label>
                <input type="text" className="form-control" id="form-church-province" placeholder="e.g. Gauteng" value={churchForm.province} onChange={(e) => updateChurch('province', e.target.value)} />
              </div>
              <div className="col-md-4">
                <label htmlFor="form-church-status" className="form-label fw-semibold small">Status</label>
                <select className="form-select" id="form-church-status" value={churchForm.status} onChange={(e) => updateChurch('status', e.target.value)}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div className="col-md-6">
                <label htmlFor="form-church-lat" className="form-label fw-semibold small">Latitude (GPS)</label>
                <input type="number" step="any" className="form-control" id="form-church-lat" placeholder="e.g. -26.248500" value={churchForm.latitude} onChange={(e) => updateChurch('latitude', e.target.value)} />
              </div>
              <div className="col-md-6">
                <label htmlFor="form-church-lng" className="form-label fw-semibold small">Longitude (GPS)</label>
                <input type="number" step="any" className="form-control" id="form-church-lng" placeholder="e.g. 27.854000" value={churchForm.longitude} onChange={(e) => updateChurch('longitude', e.target.value)} />
              </div>
            </div>
          </form>
        </Modal>
      )}

      {/* Conference modal */}
      {conferenceForm && (
        <Modal
          title={conferenceForm.conference_id ? 'Edit Conference' : 'Add Conference'}
          onClose={() => setConferenceForm(null)}
          footer={(
            <>
              <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={() => setConferenceForm(null)}>Cancel</button>
              <button type="submit" form="conferenceForm" className="btn btn-success rounded-pill px-4 fw-semibold">Save Conference</button>
            </>
          )}
        >
          <form id="conferenceForm" onSubmit={submitConference}>
            <div className="mb-3">
              <label htmlFor="form-conf-name" className="form-label fw-semibold small">Conference Name <span className="text-danger">*</span></label>
              <input type="text" className="form-control" id="form-conf-name" required placeholder="e.g. Orangia Conference" value={conferenceForm.conference_name} onChange={(e) => setConferenceForm({ ...conferenceForm, conference_name: e.target.value })} />
            </div>
            <div className="mb-3">
              <label htmlFor="form-conf-pres" className="form-label fw-semibold small">Conference President</label>
              <input type="text" className="form-control" id="form-conf-pres" placeholder="e.g. Bishop L. Khoza" value={conferenceForm.conference_president} onChange={(e) => setConferenceForm({ ...conferenceForm, conference_president: e.target.value })} />
            </div>
            <div className="mb-3">
              <label htmlFor="form-conf-dir" className="form-label fw-semibold small">Conference Director</label>
              <input type="text" className="form-control" id="form-conf-dir" placeholder="e.g. Rev. N. Buthelezi" value={conferenceForm.conference_director} onChange={(e) => setConferenceForm({ ...conferenceForm, conference_director: e.target.value })} />
            </div>
            <div className="mb-3">
              <label htmlFor="form-conf-provinces" className="form-label fw-semibold small">Provinces (comma separated)</label>
              <input type="text" className="form-control" id="form-conf-provinces" placeholder="e.g. Free State, Northern Cape" value={conferenceForm.provinces} onChange={(e) => setConferenceForm({ ...conferenceForm, provinces: e.target.value })} />
            </div>
          </form>
        </Modal>
      )}

      {/* Area modal */}
      {areaForm && (
        <Modal
          title={areaForm.area_id ? 'Edit Area' : 'Add Area'}
          onClose={() => setAreaForm(null)}
          footer={(
            <>
              <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={() => setAreaForm(null)}>Cancel</button>
              <button type="submit" form="areaForm" className="btn btn-success rounded-pill px-4 fw-semibold">Save Area</button>
            </>
          )}
        >
          <form id="areaForm" onSubmit={submitArea}>
            <div className="mb-3">
              <label htmlFor="form-area-conf" className="form-label fw-semibold small">Conference <span className="text-danger">*</span></label>
              <select className="form-select" id="form-area-conf" required value={areaForm.conference_id} onChange={(e) => setAreaForm({ ...areaForm, conference_id: e.target.value })}>
                <option value="">Select Conference</option>
                {data.conferences.map((c) => <option key={c.conference_id} value={c.conference_id}>{c.conference_name}</option>)}
              </select>
            </div>
            <div className="mb-3">
              <label htmlFor="form-area-name" className="form-label fw-semibold small">Area Name / Number <span className="text-danger">*</span></label>
              <input type="text" className="form-control" id="form-area-name" required placeholder="e.g. 10 or Area 10" value={areaForm.area_name} onChange={(e) => setAreaForm({ ...areaForm, area_name: e.target.value })} />
            </div>
            <div className="mb-3">
              <label htmlFor="form-area-pres" className="form-label fw-semibold small">Area President</label>
              <input type="text" className="form-control" id="form-area-pres" placeholder="e.g. Presiding Elder Nkosi" value={areaForm.area_president_name} onChange={(e) => setAreaForm({ ...areaForm, area_president_name: e.target.value })} />
            </div>
            <div className="mb-3">
              <label htmlFor="form-area-dir" className="form-label fw-semibold small">Area Director</label>
              <input type="text" className="form-control" id="form-area-dir" placeholder="e.g. Sister Sarah Dlamini" value={areaForm.area_director_name} onChange={(e) => setAreaForm({ ...areaForm, area_director_name: e.target.value })} />
            </div>
          </form>
        </Modal>
      )}

      {/* Delete confirm modal */}
      {deleteTarget && (
        <Modal
          title={<h5 className="modal-title fw-bold">Confirm Delete</h5>}
          onClose={() => setDeleteTarget(null)}
          size="modal-sm"
          bodyClass="modal-body text-center p-4"
          footer={(
            <>
              <button type="button" className="btn btn-outline-secondary rounded-pill px-3" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button type="button" className="btn btn-danger rounded-pill px-3 fw-semibold" onClick={executeDelete}>Yes, Delete</button>
            </>
          )}
        >
          <i className="bi bi-exclamation-octagon text-danger" style={{ fontSize: '3rem' }}></i>
          <h5 className="fw-bold mt-2">Confirm Delete</h5>
          <p className="text-muted small mb-0">
            Are you sure you want to delete {deleteLabel} &quot;{deleteTarget.name}&quot;? This action cannot be undone.
          </p>
        </Modal>
      )}
    </>
  );
}

export default function Admin() {
  return (
    <AdminAuth>
      <AdminPortal />
    </AdminAuth>
  );
}
