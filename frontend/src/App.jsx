import { Link, Outlet, useNavigate } from 'react-router-dom';
import { getToken, logout } from './services/api';

export default function App() {
  const navigate = useNavigate();
  const token = getToken();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div>
      <nav className="navbar">
        <Link className="brand" to="/dashboard">PEX</Link>
        <div className="nav-links">
          {token ? <button onClick={handleLogout}>Logout</button> : <><Link to="/login">Login</Link><Link to="/register">Register</Link></>}
        </div>
      </nav>
      <main className="container">
        <Outlet />
      </main>
    </div>
  );
}
