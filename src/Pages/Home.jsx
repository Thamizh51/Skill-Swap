import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Chat from '../components/Chat';
import socket from '../socket';
import './Home.css';

const Home = ({ isAuthenticated, user }) => {
  const navigate = useNavigate();
  const [credits, setCredits] = useState(0);
  const [inChat, setInChat] = useState(false);
  const [mode, setMode] = useState(null); // 'teach' or 'learn'
  const [room, setRoom] = useState(null);
  
  const [showTeachModal, setShowTeachModal] = useState(false);
  const [showLearnModal, setShowLearnModal] = useState(false);
  const [availableSessions, setAvailableSessions] = useState([]);
  const [skillDetails, setSkillDetails] = useState({ name: '', description: '' });
  const [sessionStartTime, setSessionStartTime] = useState(null);

  useEffect(() => {
    if (isAuthenticated && user) {
      fetchCredits();
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    const handleSessionStarted = () => {
      if (mode === 'teach' && !sessionStartTime) {
        setSessionStartTime(Date.now());
        alert("A learner has joined your session! Timer started.");
      }
    };

    socket.on('session_started', handleSessionStarted);
    return () => socket.off('session_started', handleSessionStarted);
  }, [mode, sessionStartTime]);

  const fetchCredits = async () => {
    try {
      const res = await fetch(`http://localhost:5000/user/${user.email}/credits`);
      const data = await res.json();
      setCredits(data.credits);
    } catch (err) {
      console.error("Error fetching credits", err);
    }
  };

  const fetchAvailableSessions = async () => {
    try {
      const res = await fetch('http://localhost:5000/sessions/available');
      const data = await res.json();
      setAvailableSessions(data);
      setShowLearnModal(true);
    } catch (err) {
      console.error("Error fetching sessions", err);
    }
  };

  const startSession = async (type) => {
    if (type === 'teach') {
      setShowTeachModal(true);
    } else {
      fetchAvailableSessions();
    }
  };

  const handleStartTeaching = async () => {
    if (!skillDetails.name || !skillDetails.description) {
      alert("Please enter skill name and description");
      return;
    }

    try {
      const res = await fetch('http://localhost:5000/sessions/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: user.email, 
          username: user.username,
          skillName: skillDetails.name,
          skillDescription: skillDetails.description
        })
      });
      const data = await res.json();
      if (res.ok) {
        setRoom(data.room);
        setShowTeachModal(false);
        setMode('teach');
        setInChat(true);
        // startTime will be set by the 'session_started' listener
        socket.emit('join_room', data.room);
      }
    } catch (err) {
      console.error(err);
      alert("Error creating session");
    }
  };

  const joinSession = async (session) => {
    if (credits < 2) {
      alert("You need at least 2 credits to join a session.");
      return;
    }

    try {
      const res = await fetch('http://localhost:5000/sessions/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          sessionId: session._id,
          learnerEmail: user.email 
        })
      });
      const data = await res.json();
      if (res.ok) {
        setCredits(data.credits);
        setRoom(session.room);
        setMode('learn');
        setInChat(true);
        setShowLearnModal(false);
        socket.emit('join_room', session.room);
      } else {
        alert(data.message);
      }
    } catch (err) {
      console.error(err);
      alert("Error joining session");
    }
  };

  const completeTeachingSession = async () => {
    const sessionDuration = (Date.now() - sessionStartTime) / 1000 / 60; // in minutes
    if (sessionDuration < 10) {
      const confirmLeave = window.confirm(`You have only taught for ${Math.floor(sessionDuration)} minutes. You need to teach for 10 minutes to earn credits. Leave anyway?`);
      if (!confirmLeave) return false;
    } else {
      try {
        const res = await fetch('http://localhost:5000/transaction', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: user.email, type: 'teach' })
        });
        const data = await res.json();
        if (res.ok) {
          setCredits(data.credits);
          alert("Session complete! You earned 1 credit.");
        }
      } catch (err) {
        console.error("Error updating credits", err);
      }
    }

    // Tell backend session is over
    await fetch('http://localhost:5000/sessions/end', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ room })
    });

    return true;
  };

  if (inChat) {
    return (
      <div className="page-container" style={{ justifyContent: 'flex-start' }}>
        <Chat 
          room={room} 
          username={user.username} 
          mode={mode}
          startTime={sessionStartTime}
          onLeave={async () => {
            if (mode === 'teach') {
              const wantToLeave = await completeTeachingSession();
              if (wantToLeave) setInChat(false);
            } else {
              setInChat(false);
            }
          }} 
        />
      </div>
    );
  }

  return (
    <div className="page-container home-page">
      {/* Teach Modal */}
      {showTeachModal && (
        <div className="modal-overlay" style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(0,0,0,0.8)', zIndex: 1000, display: 'flex',
          justifyContent: 'center', alignItems: 'center'
        }}>
          <div className="auth-card" style={{ maxWidth: '400px', width: '90%' }}>
            <div className="auth-header">
              <h2>Teaching Details</h2>
              <p>What are you going to teach today?</p>
            </div>
            <div className="form-group">
              <input 
                type="text" 
                placeholder="Skill Name (e.g. React, Guitar)" 
                value={skillDetails.name}
                onChange={(e) => setSkillDetails({...skillDetails, name: e.target.value})}
              />
            </div>
            <div className="form-group">
              <textarea 
                placeholder="Brief description..." 
                value={skillDetails.description}
                onChange={(e) => setSkillDetails({...skillDetails, description: e.target.value})}
                style={{
                  width: '100%', padding: '1rem', background: 'rgba(0,0,0,0.2)',
                  border: '1px solid var(--glass-border)', borderRadius: '12px',
                  color: 'white', fontFamily: 'inherit', resize: 'none', height: '100px'
                }}
              />
            </div>
            <button className="auth-btn" onClick={handleStartTeaching}>Start Waiting for Learner</button>
            <button className="auth-btn secondary" onClick={() => setShowTeachModal(false)} style={{ background: 'transparent', border: '1px solid var(--glass-border)', marginTop: '0.5rem' }}>Cancel</button>
          </div>
        </div>
      )}

      {/* Learn Modal (Sessions List) */}
      {showLearnModal && (
        <div className="modal-overlay" style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(0,0,0,0.8)', zIndex: 1000, display: 'flex',
          justifyContent: 'center', alignItems: 'center'
        }}>
          <div className="auth-card" style={{ maxWidth: '600px', width: '90%', maxHeight: '80vh', overflowY: 'auto' }}>
            <div className="auth-header">
              <h2>Available Teaching Sessions</h2>
              <p>Join a session to start learning (Cost: 2 Credits)</p>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
              {availableSessions.length === 0 ? (
                <p style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>No active teachers at the moment.</p>
              ) : (
                availableSessions.map((session) => (
                  <div key={session._id} className="glass-panel" style={{ padding: '1.5rem', textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ color: 'var(--secondary)', marginBottom: '0.2rem' }}>{session.skillName}</h3>
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Teacher: {session.teacherName}</p>
                      <p style={{ fontSize: '0.9rem' }}>{session.skillDescription}</p>
                    </div>
                    <button className="cta-btn primary" onClick={() => joinSession(session)} style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}>Join</button>
                  </div>
                ))
              )}
            </div>
            
            <button className="auth-btn secondary" onClick={() => setShowLearnModal(false)} style={{ background: 'transparent', border: '1px solid var(--glass-border)', marginTop: '1.5rem' }}>Close</button>
          </div>
        </div>
      )}

      {!isAuthenticated ? (
        <div className="hero-section">
          <h1 className="hero-title">
            Master New Skills <br />
            <span className="hero-highlight">Through Exchange</span>
          </h1>
          <p className="hero-subtitle">
            Connect with experts, teach what you know, and learn what you love.
            The world's most collaborative learning platform.
          </p>
          
          <div className="hero-actions">
            <button onClick={() => navigate('/login')} className="cta-btn primary">
              Get Started
            </button>
            <button className="cta-btn secondary">
              Learn More
            </button>
          </div>
        </div>
      ) : (
        <div className="dashboard-section fade-in">
          <h1 style={{ marginBottom: '0.5rem' }}>Welcome, {user?.username}</h1>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '3rem' }}>
            Current Balance: <span style={{ color: 'var(--accent)', fontWeight: 'bold', fontSize: '1.2em' }}>{credits} Credits</span>
          </p>
          
          <div className="action-cards" style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            {/* Teach Card */}
            <div className="glass-panel" style={{ width: '300px', padding: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>👨‍🏫</div>
              <h2 style={{ color: 'var(--secondary)' }}>Teach</h2>
              <p style={{ margin: '1rem 0 1.5rem' }}>Share your expertise and earn 1 credit after a 10-min session.</p>
              <button onClick={() => startSession('teach')} className="cta-btn primary" style={{ width: '100%' }}>
                Start Teaching
              </button>
            </div>

            {/* Learn Card */}
            <div className="glass-panel" style={{ width: '300px', padding: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🎓</div>
              <h2 style={{ color: 'var(--primary)' }}>Learn</h2>
              <p style={{ margin: '1rem 0 1.5rem' }}>Browse available skills and learn from an expert for 2 credits.</p>
              <button onClick={() => startSession('learn')} className="cta-btn secondary" style={{ width: '100%', borderColor: 'var(--primary)' }}>
                Start Learning
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;
