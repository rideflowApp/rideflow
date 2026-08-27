import { useState } from 'react';
import Layout from '../components/Layout';
import Map from '../components/Map';

const defaults = { home: '', work: '', school: '' };

export default function Addresses() {
  const [addresses, setAddresses] = useState(() => JSON.parse(localStorage.getItem('rideflow_addresses') || JSON.stringify(defaults)));
  const [saved, setSaved] = useState(false);
  const [selectedKey, setSelectedKey] = useState('home');
  const [selectedPoint, setSelectedPoint] = useState(null);
  const [mapMessage, setMapMessage] = useState('Click the map to choose a location.');
  const [searching, setSearching] = useState(false);
  const [editing, setEditing] = useState(false);

  const update = (key, value) => setAddresses((current) => ({ ...current, [key]: value }));
  const save = (event) => {
    event.preventDefault();
    localStorage.setItem('rideflow_addresses', JSON.stringify(addresses));
    setEditing(false);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  };

  const selectOnMap = async (point) => {
    setSelectedPoint(point);
    setMapMessage('Looking up this location...');
    try {
      const params = new URLSearchParams({ format: 'jsonv2', lat: point[0], lon: point[1] });
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`);
      const data = await response.json();
      update(selectedKey, data.display_name || `${point[0].toFixed(5)}, ${point[1].toFixed(5)}`);
      setMapMessage('Location selected. Save addresses to keep it.');
    } catch {
      update(selectedKey, `${point[0].toFixed(5)}, ${point[1].toFixed(5)}`);
      setMapMessage('Location selected. Save addresses to keep it.');
    }
  };

  const showTypedAddress = async () => {
    const address = addresses[selectedKey]?.trim();
    if (!address) {
      setMapMessage('Type an address first.');
      return;
    }
    setSearching(true);
    setMapMessage('Finding this address on the map...');
    try {
      const params = new URLSearchParams({ format: 'jsonv2', q: `${address}, Cameroon`, countrycodes: 'cm', limit: '1' });
      const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`);
      const results = await response.json();
      if (!results[0]) throw new Error('Address not found');
      setSelectedPoint([Number(results[0].lat), Number(results[0].lon)]);
      setMapMessage(`${selectedKey[0].toUpperCase() + selectedKey.slice(1)} location found. Save addresses to keep it.`);
    } catch {
      setMapMessage('Address not found. Try a neighborhood, landmark, or city.');
    } finally {
      setSearching(false);
    }
  };

  return (
    <Layout>
      <div className={`address-screen ${editing ? 'address-editing' : ''}`}>
        <div className="address-content page addresses-page">
          <p className="muted">Set locations you use often for faster booking.</p>
          {!editing && <>
            <div className="saved-address-list">
              {['home', 'work', 'school'].filter((key) => addresses[key]).map((key) => <div className="saved-address-card" key={key}><div><strong>{key[0].toUpperCase() + key.slice(1)}</strong><p>{addresses[key]}</p></div><button type="button" className="btn secondary" onClick={() => { setSelectedKey(key); setEditing(true); }}>Edit</button></div>)}
              {!Object.values(addresses).some(Boolean) && <p className="muted">No saved addresses yet.</p>}
            </div>
            <button type="button" className="btn primary full" onClick={() => { setSelectedKey(['home', 'work', 'school'].find((key) => !addresses[key]) || 'home'); setEditing(true); }}>+ Add address</button>
          </>}
          {editing && <button type="button" className="btn secondary" onClick={() => setEditing(false)} style={{ marginBottom: 12 }}>Back to saved addresses</button>}
        </div>
        {editing && <div className="address-map" style={{ position: 'relative', height: 300, borderRadius: 16, overflow: 'hidden', border: '1px solid #ece7f8' }}>
          <Map pickup={selectedPoint || [3.848, 11.502]} useCurrentLocation={false} onMapClick={selectOnMap} />
        </div>}
        {editing && <div className="address-form-content">
          <p className="muted" style={{ fontSize: 12 }}>{mapMessage}</p>
          <div className="pay-row" style={{ marginBottom: 16 }}>
            {['home', 'work', 'school'].map((key) => <button key={key} type="button" className={selectedKey === key ? 'selected' : ''} onClick={() => setSelectedKey(key)}>{key[0].toUpperCase() + key.slice(1)}</button>)}
          </div>
          <form className="form" onSubmit={save}>
            <AddressField label="Home address" active={selectedKey === 'home'} value={addresses.home} onFocus={() => setSelectedKey('home')} onChange={(value) => update('home', value)} onShowMap={showTypedAddress} searching={searching} />
            <AddressField label="Work address" active={selectedKey === 'work'} value={addresses.work} onFocus={() => setSelectedKey('work')} onChange={(value) => update('work', value)} onShowMap={showTypedAddress} searching={searching} />
            <AddressField label="School address" active={selectedKey === 'school'} value={addresses.school} onFocus={() => setSelectedKey('school')} onChange={(value) => update('school', value)} onShowMap={showTypedAddress} searching={searching} />
            {saved && <div className="status success">Addresses saved</div>}
            <button className="btn primary full" type="submit">Save addresses</button>
          </form>
        </div>}
      </div>
    </Layout>
  );
}

function AddressField({ label, value, active, onFocus, onChange, onShowMap, searching }) {
  return <div className="address-field" style={{ display: 'grid', gap: 8 }}><label style={{ color: active ? '#6737e8' : undefined }}>{label}<input value={value} onFocus={onFocus} onChange={(event) => onChange(event.target.value)} placeholder="Type an address" /></label><button type="button" className="btn secondary" onClick={onShowMap} disabled={searching}>{searching ? 'Finding...' : 'Show typed address on map'}</button></div>;
}
