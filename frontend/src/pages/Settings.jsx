import React, { useEffect, useState } from 'react';
import useStore from '../store';
import { getVoices } from '../api';

const Settings = () => {
  const { settings, setSettings } = useStore();
  const [engines, setEngines] = useState([]);
  const [availableVoices, setAvailableVoices] = useState([]);

  useEffect(() => {
    getVoices().then((res) => {
      setEngines(res.data.engines);
    }).catch(console.error);
  }, []);

  useEffect(() => {
    if (settings.engine && engines.length > 0) {
      const engine = engines.find(e => e.id === settings.engine);
      if (engine) {
        setAvailableVoices(engine.voices);
      }
    }
  }, [settings.engine, engines]);

  const handleEngineChange = (e) => {
    setSettings({ engine: e.target.value, voice: null });
  };

  const handleVoiceChange = (e) => {
    setSettings({ voice: e.target.value });
  };

  const handleSpeedChange = (e) => {
    setSettings({ speed: parseFloat(e.target.value) });
  };

  return (
    <div style={{ padding: '20px' }}>
      <h1>Settings</h1>

      <div style={{ marginBottom: '20px' }}>
        <label>TTS Engine:</label>
        <select value={settings.engine} onChange={handleEngineChange} style={{ marginLeft: '10px' }}>
          {engines.map(e => (
            <option key={e.id} value={e.id}>{e.name}</option>
          ))}
        </select>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <label>Voice:</label>
        <select value={settings.voice || ''} onChange={handleVoiceChange} style={{ marginLeft: '10px' }} disabled={!availableVoices.length}>
          <option value="">Default (Auto)</option>
          {availableVoices.map(v => (
            <option key={v.id} value={v.id}>{v.name}</option>
          ))}
        </select>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <label>Speed (Playback rate):</label>
        <input
          type="number"
          step="0.1"
          min="0.5"
          max="2.0"
          value={settings.speed}
          onChange={handleSpeedChange}
          style={{ marginLeft: '10px', width: '60px' }}
        />
        <span style={{ marginLeft: '5px', fontSize: '0.8em', color: '#888' }}>(Note: Speed affects audio element playback rate)</span>
      </div>
    </div>
  );
};

export default Settings;
