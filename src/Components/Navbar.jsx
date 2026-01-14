import { Link, useNavigate } from 'react-router-dom';
import './Navbar.css';

const Navbar = ({ isAuthenticated, onLogout }) => {
  const navigate = useNavigate();

  return (
    <nav className="navbar">
      <div className="nav-brand">
        <Link to="/">
          Skill<span className="brand-highlight">Swap</span>
        </Link>
      </div>
      
      <div className="nav-links">
        <Link to="/" className="nav-link">Home</Link>
        <Link to="/about" className="nav-link">About</Link>
      </div>

      <div className="nav-actions">
        {isAuthenticated ? (
          <button onClick={onLogout} className="nav-auth-btn logout">
            Logout
          </button>
        ) : (
          <button onClick={() => navigate('/login')} className="nav-auth-btn login">
            Login
          </button>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
