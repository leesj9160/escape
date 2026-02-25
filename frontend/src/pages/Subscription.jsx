import React from 'react';
import useStore from '../store';
import api from '../api';

const Subscription = () => {
  const { user, setPremium } = useStore();

  const handleSubscribe = async () => {
    if (!user) return;
    try {
      await api.post(`/users/${user.id}/subscribe`);
      setPremium(true);
      alert('Upgraded to Premium!');
    } catch (err) {
      alert('Subscription failed');
    }
  };

  return (
    <div style={{ padding: '40px', display: 'flex', gap: '30px', justifyContent: 'center', flexWrap: 'wrap' }}>
      {/* Free Plan */}
      <div style={{
        border: '1px solid #444',
        borderRadius: '12px',
        padding: '30px',
        width: '250px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        background: '#222'
      }}>
        <h2>Free</h2>
        <p style={{ fontSize: '2em', margin: '10px 0' }}>-bash</p>
        <ul style={{ listStyle: 'none', padding: 0, textAlign: 'center', color: '#ccc' }}>
          <li style={{ margin: '10px 0' }}>Standard TTS Voices</li>
          <li style={{ margin: '10px 0' }}>Basic Reader</li>
          <li style={{ margin: '10px 0' }}>Limited Processing</li>
        </ul>
        <button disabled style={{ marginTop: 'auto', background: '#444', cursor: 'default' }}>Current Plan</button>
      </div>

      {/* Pro Plan */}
      <div style={{
        border: '2px solid #ffd700',
        borderRadius: '12px',
        padding: '30px',
        width: '250px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        background: '#2a2a2a',
        boxShadow: '0 0 20px rgba(255, 215, 0, 0.2)',
        position: 'relative'
      }}>
        <div style={{ position: 'absolute', top: '-10px', background: '#ffd700', color: 'black', padding: '2px 10px', borderRadius: '10px', fontSize: '0.8em', fontWeight: 'bold' }}>RECOMMENDED</div>
        <h2 style={{ color: '#ffd700' }}>Pro</h2>
        <p style={{ fontSize: '2em', margin: '10px 0' }}>.99</p>
        <ul style={{ listStyle: 'none', padding: 0, textAlign: 'center', color: '#ccc' }}>
          <li style={{ margin: '10px 0' }}>AI Voice Acting (Multi-Character)</li>
          <li style={{ margin: '10px 0' }}>OpenAI High-Quality TTS</li>
          <li style={{ margin: '10px 0' }}>Unlimited Books</li>
          <li style={{ margin: '10px 0' }}>Premium Support</li>
        </ul>
        {user?.is_premium ? (
          <button disabled style={{ marginTop: 'auto', background: '#ffd700', color: 'black', cursor: 'default' }}>Active</button>
        ) : (
          <button onClick={handleSubscribe} style={{ marginTop: 'auto', background: '#ffd700', color: 'black', fontWeight: 'bold' }}>Upgrade to Pro</button>
        )}
      </div>
    </div>
  );
};

export default Subscription;
