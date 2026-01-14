import { useState } from 'react';
import Login from '../components/Login';
import Signup from '../components/Signup';
import './AuthPage.css';

const AuthPage = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);

  const toggleAuth = () => {
    setIsLogin(!isLogin);
  };

  return (
    <div className="auth-container">
      {/* Animated Background Elements */}
      <div className="auth-bg-circle circle-1"></div>
      <div className="auth-bg-circle circle-2"></div>
      <div className="auth-bg-circle circle-3"></div>

      {/* Main Content */}
      {isLogin ? (
        <Login onToggle={toggleAuth} onLogin={onLogin} />
      ) : (
        <Signup onToggle={toggleAuth} onLogin={onLogin} />
      )}
    </div>
  );
};

export default AuthPage;
