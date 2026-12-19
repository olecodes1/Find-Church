import { useState } from 'react';
import { useAuth } from '../auth.jsx';
import { useUI } from '../ui.jsx';

function AuthShell({ icon, title, subtitle, children }) {
  return (
    <div className="auth-page py-5">
      <div className="container" style={{ maxWidth: 480 }}>
        <div className="card glass-card border-0 shadow-lg rounded-4">
          <div className="card-body p-4 p-md-5">
            <div className="text-center mb-4">
              <div className="auth-icon mb-3"><i className={`bi ${icon}`}></i></div>
              <h2 className="h4 fw-bold mb-1">{title}</h2>
              <p className="text-muted small mb-0">{subtitle}</p>
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminAuth({ children }) {
  const auth = useAuth();
  const { showAlert } = useUI();
  const [busy, setBusy] = useState(false);

  // Sign in / first-time sign up form
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  // Forced password change form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newConfirm, setNewConfirm] = useState('');

  if (auth.loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-success" role="status"></div>
        <p className="mt-3 text-muted">Checking sign-in...</p>
      </div>
    );
  }

  const isSignup = !auth.adminExists;

  const submitCredentials = async (event) => {
    event.preventDefault();
    if (isSignup && password !== confirm) {
      showAlert('The two passwords do not match.', 'danger');
      return;
    }
    setBusy(true);
    try {
      if (isSignup) {
        await auth.signup(username.trim(), password);
        showAlert('Superuser account created. Set your own password now.', 'success');
      } else {
        await auth.login(username.trim(), password);
      }
      setPassword('');
      setConfirm('');
    } catch (error) {
      showAlert(error.message, 'danger');
    } finally {
      setBusy(false);
    }
  };

  if (!auth.authenticated) {
    return (
      <AuthShell
        icon="bi-shield-lock-fill"
        title={isSignup ? 'Create the Superuser Account' : 'Admin Sign In'}
        subtitle={
          isSignup
            ? 'No admin exists yet. The first account becomes the only admin. You will change this password after you sign in.'
            : 'Sign in to manage churches, conferences and areas.'
        }
      >
        <form onSubmit={submitCredentials}>
          <div className="mb-3">
            <label htmlFor="auth-username" className="form-label fw-semibold small">Username</label>
            <input
              type="text"
              className="form-control"
              id="auth-username"
              autoComplete="username"
              required
              minLength={3}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={isSignup ? 'Choose a username, e.g. admin' : 'Your username'}
            />
          </div>
          <div className="mb-3">
            <label htmlFor="auth-password" className="form-label fw-semibold small">Password</label>
            <input
              type="password"
              className="form-control"
              id="auth-password"
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
            />
          </div>
          {isSignup && (
            <div className="mb-3">
              <label htmlFor="auth-confirm" className="form-label fw-semibold small">Confirm password</label>
              <input
                type="password"
                className="form-control"
                id="auth-confirm"
                autoComplete="new-password"
                required
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
          )}
          <button type="submit" className="btn btn-primary w-100 rounded-pill fw-semibold py-2" disabled={busy}>
            {busy
              ? <span className="spinner-border spinner-border-sm me-2"></span>
              : <i className={`bi ${isSignup ? 'bi-person-plus-fill' : 'bi-box-arrow-in-right'} me-2`}></i>}
            {isSignup ? 'Create Account & Sign In' : 'Sign In'}
          </button>
        </form>
      </AuthShell>
    );
  }

  if (auth.user?.must_change_password) {
    const submitNewPassword = async (event) => {
      event.preventDefault();
      if (newPassword !== newConfirm) {
        showAlert('The two new passwords do not match.', 'danger');
        return;
      }
      setBusy(true);
      try {
        await auth.changePassword(currentPassword, newPassword);
        showAlert('Password changed. You can now manage the directory.', 'success');
        setCurrentPassword('');
        setNewPassword('');
        setNewConfirm('');
      } catch (error) {
        showAlert(error.message, 'danger');
      } finally {
        setBusy(false);
      }
    };

    return (
      <AuthShell
        icon="bi-key-fill"
        title="Change Your Password"
        subtitle="This is your first sign-in. Choose a new password before you continue."
      >
        <form onSubmit={submitNewPassword}>
          <div className="mb-3">
            <label htmlFor="pw-current" className="form-label fw-semibold small">Current password</label>
            <input
              type="password"
              className="form-control"
              id="pw-current"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div className="mb-3">
            <label htmlFor="pw-new" className="form-label fw-semibold small">New password</label>
            <input
              type="password"
              className="form-control"
              id="pw-new"
              autoComplete="new-password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 characters"
            />
          </div>
          <div className="mb-4">
            <label htmlFor="pw-confirm" className="form-label fw-semibold small">Confirm new password</label>
            <input
              type="password"
              className="form-control"
              id="pw-confirm"
              autoComplete="new-password"
              required
              minLength={8}
              value={newConfirm}
              onChange={(e) => setNewConfirm(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary w-100 rounded-pill fw-semibold py-2" disabled={busy}>
            {busy && <span className="spinner-border spinner-border-sm me-2"></span>}
            <i className="bi bi-check-circle-fill me-2"></i>Save New Password
          </button>
          <button
            type="button"
            className="btn btn-link w-100 text-muted small mt-2 text-decoration-none"
            onClick={() => auth.logout()}
          >
            Sign out
          </button>
        </form>
      </AuthShell>
    );
  }

  return children;
}
