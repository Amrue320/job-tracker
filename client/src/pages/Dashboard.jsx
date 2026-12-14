import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, STATUSES } from '../api/client';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';
import StatusBadge from '../components/StatusBadge';

const formatDate = (d) =>
  new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export default function Dashboard() {
  // Filters live in the URL (?status=Offer&search=goo) so they survive a refresh.
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') || '';
  const search = searchParams.get('search') || '';
  const [searchInput, setSearchInput] = useState(search);

  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const updateParam = useCallback((key, value) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value); else next.delete(key);
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  // Debounce the search box: only query 300 ms after the user stops typing.
  useEffect(() => {
    const t = setTimeout(() => updateParam('search', searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput, updateParam]);

  // Load the list + counts whenever filters change.
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    Promise.all([api.listApplications({ status, search }, controller.signal), api.getStats(controller.signal)])
      .then(([list, s]) => {
        setApplications(list.applications);
        setStats(s);
      })
      .catch((err) => { if (err.name !== 'AbortError') setError(err); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort(); // cancel stale requests
  }, [status, search, reloadKey]);

  const handleDelete = async (app) => {
    if (!window.confirm(`Delete your application to ${app.company}?`)) return;
    setDeletingId(app.id);
    setDeleteError(null);
    try {
      await api.deleteApplication(app.id);
      setApplications((list) => list.filter((a) => a.id !== app.id));
      setStats((s) => s && {
        total: s.total - 1,
        byStatus: { ...s.byStatus, [app.status]: s.byStatus[app.status] - 1 },
      });
    } catch (err) {
      setDeleteError(err);
    } finally {
      setDeletingId(null);
    }
  };

  const hasFilters = status || search;

  return (
    <div className="container page">
      <div className="page-header">
        <h1>Your applications</h1>
        <Link to="/applications/new" className="btn btn-primary">+ Add application</Link>
      </div>

      {/* Count per status - click a tile to filter */}
      {stats && (
        <section className="stats" aria-label="Applications per status">
          <button type="button" className={`stat ${!status ? 'active' : ''}`} onClick={() => updateParam('status', '')}>
            <span className="stat-count">{stats.total}</span>
            <span className="stat-label">All</span>
          </button>
          {STATUSES.map((s) => (
            <button key={s} type="button" className={`stat stat-${s.toLowerCase()} ${status === s ? 'active' : ''}`}
              onClick={() => updateParam('status', status === s ? '' : s)}>
              <span className="stat-count">{stats.byStatus[s]}</span>
              <span className="stat-label">{s}</span>
            </button>
          ))}
        </section>
      )}

      <section className="toolbar">
        <input type="search" placeholder="Search by company..." value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)} aria-label="Search by company" />
        <select value={status} onChange={(e) => updateParam('status', e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        {hasFilters && (
          <button type="button" className="btn btn-ghost" onClick={() => { setSearchInput(''); setSearchParams({}); }}>
            Clear
          </button>
        )}
      </section>

      <ErrorMessage error={deleteError} />

      {loading ? (
        <Spinner label="Loading applications..." />
      ) : error ? (
        <ErrorMessage error={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : applications.length === 0 ? (
        <div className="empty card">
          {hasFilters ? (
            <p>No applications match your filters.</p>
          ) : (
            <>
              <p>You haven't added any applications yet.</p>
              <Link to="/applications/new" className="btn btn-primary">Add your first one</Link>
            </>
          )}
        </div>
      ) : (
        <ul className="app-list">
          {applications.map((app) => (
            <li key={app.id} className="card app-card">
              <div className="app-main">
                <div>
                  <h2 className="app-company">{app.company}</h2>
                  <p className="app-role">{app.role}</p>
                </div>
                <StatusBadge status={app.status} />
              </div>
              <p className="app-date">Applied {formatDate(app.appliedDate)}</p>
              {app.notes && <p className="app-notes">{app.notes}</p>}
              <div className="app-actions">
                <Link to={`/applications/${app.id}/edit`} className="btn btn-small btn-ghost">Edit</Link>
                <button type="button" className="btn btn-small btn-danger" onClick={() => handleDelete(app)}
                  disabled={deletingId === app.id}>
                  {deletingId === app.id ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
