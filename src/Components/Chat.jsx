import { useState, useEffect } from 'react';
import socket from '../socket';
import './AuthStyles.css'; // Reusing glassmorphism styles

const Chat = ({ room, username, onLeave, mode, startTime }) => {
  const [currentMessage, setCurrentMessage] = useState('');
  const [messageList, setMessageList] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    if (mode === 'teach' && startTime) {
      const interval = setInterval(() => {
        const elapsed = (Date.now() - startTime) / 1000;
        const remaining = Math.max(0, 600 - elapsed); // 10 minutes = 600 seconds
        setTimeLeft(Math.floor(remaining));
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [mode, startTime]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  useEffect(() => {
    const handler = (data) => {
      setMessageList((list) => [...list, data]);
    };
    socket.on('receive_message', handler);
    return () => socket.off('receive_message', handler);
  }, []);

  const sendMessage = async () => {
    if (currentMessage !== '') {
      const messageData = {
        room: room,
        author: username,
        message: currentMessage,
        time: new Date(Date.now()).getHours() + ':' + new Date(Date.now()).getMinutes(),
      };

      await socket.emit('send_message', messageData);
      setMessageList((list) => [...list, messageData]);
      setCurrentMessage('');
    }
  };

  return (
    <div className="chat-window auth-card" style={{ maxWidth: '800px', height: '600px' }}>
      <div className="chat-header auth-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
        <div>
          <p style={{ margin: 0, fontWeight: 'bold' }}>Live Chat - Room: {room}</p>
          {mode === 'teach' && (
            <p style={{ margin: 0, fontSize: '0.9rem', color: !startTime ? 'var(--secondary)' : (timeLeft > 0 ? 'var(--primary)' : 'var(--accent)') }}>
              {!startTime 
                ? "Waiting for a learner to join..." 
                : (timeLeft > 0 ? `Time remaining to earn credit: ${formatTime(timeLeft)}` : "Session requirements met! Credits reward available on exit.")}
            </p>
          )}
        </div>
        <button className="auth-btn" style={{ width: 'auto', padding: '0.5rem 1rem' }} onClick={onLeave}>
          End Session
        </button>
      </div>
      <div className="chat-body" style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1rem', background: 'rgba(0,0,0,0.2)', borderRadius: '12px' }}>
        {messageList.map((messageContent, idx) => {
          const isMe = username === messageContent.author;
          return (
            <div
              key={idx}
              className="message"
              style={{
                alignSelf: isMe ? 'flex-end' : 'flex-start',
                maxWidth: '70%',
              }}
            >
              <div 
                className="message-content"
                style={{
                  background: isMe ? 'var(--secondary)' : 'rgba(255,255,255,0.1)',
                  padding: '0.8rem 1.2rem',
                  borderRadius: '12px',
                  color: 'white',
                  borderBottomRightRadius: isMe ? '0' : '12px',
                  borderBottomLeftRadius: isMe ? '12px' : '0'
                }}
              >
                <p style={{ margin: 0 }}>{messageContent.message}</p>
              </div>
              <div className="message-meta" style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)', marginTop: '0.2rem', textAlign: isMe ? 'right' : 'left' }}>
                <p id="time">{messageContent.time} • {messageContent.author}</p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="chat-footer form-group" style={{ display: 'flex', marginTop: '1rem', gap: '1rem' }}>
        <input
          type="text"
          value={currentMessage}
          placeholder="Hey..."
          onChange={(event) => setCurrentMessage(event.target.value)}
          onKeyPress={(event) => {
            event.key === 'Enter' && sendMessage();
          }}
          style={{ marginBottom: 0 }}
        />
        <button onClick={sendMessage} className="auth-btn" style={{ width: 'auto', marginTop: 0 }}>&#9658;</button>
      </div>
    </div>
  );
};

export default Chat;
