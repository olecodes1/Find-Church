import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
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
          </ul>
        </div>
      </div>
    </nav>
  );
}
