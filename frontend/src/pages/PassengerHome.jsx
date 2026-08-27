import { Link, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon';
import Map from '../components/Map';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { useEffect, useState } from 'react';

export default function PassengerHome() {
  const { user } = useAuth();
  const firstName = user?.fullName?.split(' ')[0] || 'there';
  const [addresses] = useState(() => JSON.parse(localStorage.getItem('rideflow_addresses') || '{"home":"","work":"","school":""}'));
  const [savedDestinationPoint, setSavedDestinationPoint] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const savedAddress = ['home', 'work', 'school'].map((key) => addresses[key]?.trim()).find(Boolean);
    if (!savedAddress) return undefined;

    let cancelled = false;
    const loadSavedDestination = async () => {
      try {
        const params = new URLSearchParams({ format: 'jsonv2', q: `${savedAddress}, Cameroon`, countrycodes: 'cm', limit: '1' });
        const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`);
        if (!response.ok) throw new Error('Saved address lookup failed');
        const results = await response.json();
        if (!cancelled && results[0]) setSavedDestinationPoint([Number(results[0].lat), Number(results[0].lon)]);
      } catch {
        if (!cancelled) setSavedDestinationPoint(null);
      }
    };

    loadSavedDestination();
    return () => { cancelled = true; };
  }, [addresses]);

  const chooseSavedDestination = (address) => {
    if (address) navigate('/booking', { state: { savedDestination: address } });
    else navigate('/settings?section=addresses');
  };

  return (
    <Layout>
      <div className="screen map-screen">
        <Map destination={savedDestinationPoint} />

        <button type="button" className="map-menu" aria-label="Open menu" style={{ zIndex: 1000 }}>
          <Icon name="menu" size={20} />
        </button>

        <div className="booking-sheet" style={{ zIndex: 1000 }}>
          <p className="muted">Hello, {firstName}</p>
          <h2>Where to?</h2>

          <Link to="/booking" className="search-box">
            <Icon name="search" size={17} />
            <span>Search destination</span>
          </Link>

          <Link to="/booking" className="btn primary full">
            Book a Ride
          </Link>

          <button type="button" onClick={() => chooseSavedDestination(addresses.home)} className="saved-place">
            <Icon name="home" size={16} />
            <div>
              <b>Home</b>
              <small>{addresses.home || 'Set home address'}</small>
            </div>
          </button>

          <button type="button" onClick={() => chooseSavedDestination(addresses.work)} className="saved-place">
            <Icon name="map-pin" size={16} />
            <div>
              <b>Work</b>
              <small>{addresses.work || 'Set work address'}</small>
            </div>
          </button>

          <button type="button" onClick={() => chooseSavedDestination(addresses.school)} className="saved-place">
            <Icon name="map-pin" size={16} />
            <div>
              <b>School</b>
              <small>{addresses.school || 'Set school address'}</small>
            </div>
          </button>

          <p className="section-label">Recent Places</p>

          <div className="saved-place">
            <Icon name="map-pin" size={16} />
            <div>
              <b>Choose on map</b>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
