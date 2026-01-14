import { useState } from 'react';
import './AuthStyles.css';

const Login = ({ onToggle, onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); // Clear previous error
    
    try {
      const response = await fetch('http://localhost:5000/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        if (onLogin) onLogin(data.user);
      } else {
        setError(data.message || 'Login failed');
      }
    } catch (error) {
      setError('Error connecting to server. Please try again later.');
    }
  };

  return (
    <div className="auth-card fade-in">
      <div className="auth-header">
        <h2>Welcome Back</h2>
        <p>Enter your credentials to access your account</p>
      </div>

      <form onSubmit={handleSubmit}>
        {error && (
          <div style={{ 
            color: '#ff4d4d', 
            background: 'rgba(255, 77, 77, 0.1)', 
            padding: '10px', 
            borderRadius: '8px', 
            marginBottom: '15px',
            fontSize: '0.9rem',
            textAlign: 'center',
            border: '1px solid rgba(255, 77, 77, 0.2)'
          }}>
            {error}
          </div>
        )}
        <div className="form-group">
          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
            <polyline points="22,6 12,13 2,6"></polyline>
          </svg>
        </div>

        <div className="form-group">
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
        </div>

        <button type="submit" className="auth-btn">
          Sign In
        </button>
      </form>

      <div className="auth-toggle">
        Don't have an account? <span onClick={onToggle}>Sign Up</span>
      </div>
    </div>
  );
};

export default Login;
