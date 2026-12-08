import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Icon, { LogoMark } from './Icon.jsx';
import { initials } from '../utils/helpers.js';

export default function NavBar() {
  const { token, role, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <LogoMark />
          <span>
            Medi<b>Slot</b>
          </span>
        </Link>

        <nav className="nav-links">
          {!token && <NavLink to="/">Login</NavLink>}
          {token && <NavLink to="/book">Book Appointment</NavLink>}
          {token && <NavLink to="/my-appointments">My Appointments</NavLink>}
          {token && role === 'doctor' && <NavLink to="/doctor">Doctor Panel</NavLink>}
        </nav>

        {token && (
          <div className="nav-user">
            <div className="avatar" title={user?.email}>
              {initials(user?.name)}
            </div>
            <div className="nav-user-text">
              <strong>{user?.name}</strong>
              <span className={`role-badge role-${role}`}>{role}</span>
            </div>
            <button className="btn btn-ghost btn-icon" onClick={handleLogout} aria-label="Log out" title="Log out">
              <Icon name="logout" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
