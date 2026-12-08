import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function NavBar() {
  const { token, role, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <Link to="/" className="brand">
        Medi<span>Slot</span>
      </Link>
      <div className="nav-links">
        {!token && <Link to="/">Login</Link>}
        {token && <Link to="/book">Book Appointment</Link>}
        {token && <Link to="/my-appointments">My Appointments</Link>}
        {token && role === 'doctor' && <Link to="/doctor">Doctor Panel</Link>}
      </div>
      {token && (
        <div className="nav-user">
          <span>
            {user?.name} <em>({role})</em>
          </span>
          <button className="btn btn-outline" onClick={handleLogout}>
            Logout
          </button>
        </div>
      )}
    </nav>
  );
}
