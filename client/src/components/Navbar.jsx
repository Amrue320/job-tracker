import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">💼 Job Tracker</Link>
        {user && (
          <nav className="nav-links">
            <NavLink to="/" end>Dashboard</NavLink>
            <NavLink to="/applications/new">+ Add</NavLink>
            <span className="nav-user" title={user.email}>Hi, {user.name.split(' ')[0]}</span>
            <button type="button" className="btn btn-small btn-ghost" onClick={logout}>Log out</button>
          </nav>
        )}
      </div>
    </header>
  );
}
