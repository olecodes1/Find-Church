import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const auth = useAuth();
  const navigate = useNavigate();
  const close = () => setOpen(false);
  const handleSignOut = async () => {
    close();
    await auth.logout();
    navigate('/');
  };
  const linkClass = ({ isActive }) => `nav-link fw-semibold ${isActive ? 'active' : ''}`;

  return (
    <nav className="navbar navbar-expand-lg navbar-dark sticky-top">
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center" to="/" onClick={close}>
          <img src="/19thDistrict.png" alt="YPD Logo" width="40" height="40" className="me-2 rounded-circle bg-white p-1" />
          <span className="fw-bold">19th Episcopal District YPD</span>
        </Link>
        <button className="navbar-toggler border-0" type="button" onClick={() => setOpen((v) => !v)} aria-label="Toggle navigation">
          <span className="navbar-toggler-icon"></span>
        </button>
        <div className={`collapse navbar-collapse ${open ? 'show' : ''}`}>
          <ul className="navbar-nav ms-auto">
            <li className="nav-item">
              <NavLink to="/" end className={linkClass} onClick={close}>Home</NavLink>
            </li>
            <li className="nav-item">
              <NavLink to="/find-church" className={linkClass} onClick={close}>Find Church</NavLink>
            </li>
            <li className="nav-item">
              <NavLink to="/dashboard" className={linkClass} onClick={close}>Dashboard</NavLink>
            </li>
            <li className="nav-item">
              <NavLink to="/admin" className={({ isActive }) => `nav-link fw-semibold text-warning ${isActive ? 'active' : ''}`} onClick={close}>
                <i className="bi bi-shield-lock me-1"></i>Admin Portal
              </NavLink>
            </li>
            <li className="nav-item d-flex align-items-center ms-lg-2 my-2 my-lg-0">
              {auth.authenticated ? (
                <button type="button" className="btn btn-sm btn-glass-light rounded-pill px-3 fw-semibold" onClick={handleSignOut}>
                  <i className="bi bi-box-arrow-right me-1"></i>Sign out
                </button>
              ) : (
                <Link to="/admin" className="btn btn-sm btn-glass-light rounded-pill px-3 fw-semibold" onClick={close}>
                  <i className="bi bi-box-arrow-in-right me-1"></i>Sign in
                </Link>
              )}
            </li>
          </ul>
        </div>
      </div>
    </nav>
  );
}
