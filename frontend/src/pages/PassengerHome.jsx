import { Link, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon';
import Map from '../components/Map';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { useState } from 'react';

export default function PassengerHome() {
  const { user } = useAuth();
  const firstName = user?.fullName?.split(' ')[0] || 'there';
  const [addresses] = useState(() => JSON.parse(localStorage.getItem('rideflow_addresses') || '{"home":"","work":"","school":""}'));
  const navigate = useNavigate();

  const chooseSavedDestination = (address) => {
    if (address) navigate('/booking', { state: { savedDestination: address } });
    else navigate('/settings?section=addresses');
  };

  return (
    <Layout>
      <div className="screen map-screen">
        <Map pickup={[3.87, 11.51]} destination={[3.86, 11.52]} />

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
