import { useState, useEffect } from 'react';

const API = 'http://localhost:4000';

export default function App() {
  const [reports, setReports] = useState([]);
  const [error, setError] = useState('');
  const [cause, setCause] = useState('waterlogging');
  const [lat, setLat] = useState('23.7930');
  const [lng, setLng] = useState('90.3830');
  const [meters, setMeters] = useState('200');

  async function loadAll() {
    setError('');
    try {
      const res = await fetch(`${API}/test-reports`);
      if (!res.ok) throw new Error('Server error ' + res.status);
      setReports(await res.json());
    } catch (e) {
      setError(e.message);
    }
  }

  async function searchNear() {
    setError('');
    try {
      const res = await fetch(
        `${API}/test-reports/near?lat=${lat}&lng=${lng}&meters=${meters}`
      );
      if (!res.ok) throw new Error('Server error ' + res.status);
      setReports(await res.json());
    } catch (e) {
      setError(e.message);
    }
  }

  async function addReport() {
    setError('');
    try {
      const res = await fetch(`${API}/test-reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cause, lat, lng }),
      });
      if (!res.ok) throw new Error('Server error ' + res.status);
      await loadAll();
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  return (
    <div style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <h2>Test reports</h2>

      <div style={{ marginBottom: 12 }}>
        <input value={cause} onChange={(e) => setCause(e.target.value)} placeholder="cause" />
        <input value={lat} onChange={(e) => setLat(e.target.value)} placeholder="lat" />
        <input value={lng} onChange={(e) => setLng(e.target.value)} placeholder="lng" />
        <input value={meters} onChange={(e) => setMeters(e.target.value)} placeholder="meters" />
      </div>

      <button onClick={loadAll}>Show all</button>{' '}
      <button onClick={searchNear}>Search near (lat, lng, meters)</button>{' '}
      <button onClick={addReport}>Add report at (lat, lng)</button>

      {error && <p style={{ color: 'red' }}>Error: {error}</p>}

      <ul>
        {reports.map((r) => (
          <li key={r.id}>
            #{r.id} {r.cause} ({r.lat}, {r.lng})
            {r.meters !== undefined && ` - ${Math.round(r.meters)} m away`}
          </li>
        ))}
      </ul>
    </div>
  );
}