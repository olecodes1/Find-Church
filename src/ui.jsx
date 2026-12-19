import { createContext, useCallback, useContext, useRef, useState } from 'react';

const UIContext = createContext(null);

export function UIProvider({ children }) {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const idRef = useRef(0);

  const showAlert = useCallback((message, type = 'info') => {
    const id = ++idRef.current;
    setAlerts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    }, 5000);
  }, []);

  const dismissAlert = (id) => setAlerts((prev) => prev.filter((a) => a.id !== id));

  return (
    <UIContext.Provider value={{ showAlert, showLoading: setLoading }}>
      {children}

      {loading && (
        <div className="loading-overlay">
          <div className="text-center bg-white p-4 rounded-4 shadow-lg">
            <div className="spinner-border text-success" role="status" style={{ width: '3rem', height: '3rem' }}>
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="mt-3 fw-bold text-dark mb-0">Please wait...</p>
          </div>
        </div>
      )}

      <div className="alert-container">
        {alerts.map((alert) => (
          <div key={alert.id} className={`alert alert-${alert.type} alert-dismissible fade show shadow-sm border-0`}>
            <div className="d-flex align-items-center">
              <i className={`bi ${alert.type === 'danger' ? 'bi-exclamation-triangle-fill text-danger' : 'bi-check-circle-fill text-success'} me-2 fs-5`}></i>
              <div className="fw-medium">{alert.message}</div>
              <button type="button" className="btn-close ms-auto" onClick={() => dismissAlert(alert.id)}></button>
            </div>
          </div>
        ))}
      </div>
    </UIContext.Provider>
  );
}

export function useUI() {
  return useContext(UIContext);
}

export function Modal({ title, onClose, children, footer, size = '', bodyClass = 'modal-body p-4' }) {
  return (
    <>
      <div className="modal fade show d-block" tabIndex="-1" role="dialog" aria-modal="true">
        <div className={`modal-dialog modal-dialog-centered modal-dialog-scrollable ${size}`}>
          <div className="modal-content border-0 shadow-lg">
            <div className="modal-header bg-success text-white py-3">
              <div className="flex-grow-1">{typeof title === 'string' ? <h5 className="modal-title fw-bold">{title}</h5> : title}</div>
              <button type="button" className="btn-close btn-close-white" onClick={onClose} aria-label="Close"></button>
            </div>
            {children ? <div className={bodyClass}>{children}</div> : null}
            {footer ? <div className="modal-footer bg-light py-2">{footer}</div> : null}
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show"></div>
    </>
  );
}
