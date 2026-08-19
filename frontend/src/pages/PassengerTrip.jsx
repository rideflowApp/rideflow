import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import Map from '../components/Map';
import StatusTimeline from '../components/StatusTimeline';
import api from '../lib/api';
import { socket } from '../lib/socket';
import { useAuth } from '../context/AuthContext';

export default function PassengerTrip() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [trip, setTrip] = useState(state?.trip || null);
  const [driver, setDriver] = useState(state?.driver || null);
  const [driverLocation, setDriverLocation] = useState(state?.trip?.driverLocation || null);
  const [notAvailable, setNotAvailable] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const tripId = trip?._id;
    if (!tripId) {
      setError('No active booking was found.');
      return undefined;
    }

    let cancelled = false;
    socket.connect();
    socket.emit('join_role', 'passenger');
    socket.emit('join_user', user?._id);
    const handleStatusUpdate = (event) => {
      if (event.tripId === tripId && event.trip) {
        setTrip(event.trip);
        if (event.trip.driverId && typeof event.trip.driverId === 'object') setDriver(event.trip.driverId);
      }
    };
    socket.on('trip_status_updated', handleStatusUpdate);
    const loadTrip = async () => {
      try {
        const { data } = await api.get(`/trips/${tripId}`);
        if (cancelled) return;
        setTrip(data.trip);
        setDriverLocation(data.trip.driverLocation || null);
        if (data.trip.driverId && typeof data.trip.driverId === 'object') setDriver(data.trip.driverId);
      } catch (requestError) {
        if (!cancelled) setError(requestError.response?.data?.message || 'Could not load booking status.');
      }
    };

    loadTrip();
    const poll = window.setInterval(loadTrip, 5000);
    const timeout = window.setTimeout(async () => {
      if (cancelled) return;
      const { data } = await api.get(`/trips/${tripId}`).catch(() => ({ data: { trip: null } }));
      if (data.trip?.status === 'requested') {
        await api.patch(`/trips/${tripId}/cancel`).catch(() => {});
        if (!cancelled) {
          setTrip(data.trip);
          setNotAvailable(true);
        }
      }
    }, 120000);

    return () => {
      cancelled = true;
      window.clearInterval(poll);
      window.clearTimeout(timeout);
      socket.off('trip_status_updated', handleStatusUpdate);
      socket.disconnect();
    };
  }, [trip?._id, user?._id]);

  const status = trip?.status || 'requested';
  const driverName = driver?.fullName || driver?.userId?.fullName || 'Your driver';
  const vehicle = driver?.vehicle;

  return (
    <Layout>
      <div className="screen map-screen">
        <Map pickup={trip?.pickup?.coordinates ? [trip.pickup.coordinates.latitude, trip.pickup.coordinates.longitude] : undefined} destination={trip?.destination?.coordinates ? [trip.destination.coordinates.latitude, trip.destination.coordinates.longitude] : null} driver={driverLocation ? [driverLocation.latitude, driverLocation.longitude] : null} />
        <div className="booking-sheet">
          {notAvailable ? (
            <>
              <span className="status" style={{ background: '#fff1f1', color: '#c63838' }}>Driver unavailable</span>
              <h2>Driver is not available</h2>
              <p className="muted">The selected driver did not accept your request within 2 minutes. Please choose another driver.</p>
              <button type="button" className="btn primary full" onClick={() => navigate('/booking')}>Choose another driver</button>
            </>
          ) : error ? (
            <p className="error">{error}</p>
          ) : (
            <>
              <div className="trip-header">
                <div><b>{status === 'requested' ? 'Waiting for driver acceptance' : driverName}</b><small>{status === 'requested' ? 'Your request has been sent' : `${vehicle?.make || 'Vehicle'} ${vehicle?.model || ''} • ${vehicle?.plate || 'Plate pending'}`}</small></div>
                <span className={`status ${status === 'requested' ? '' : 'success'}`}>{status === 'requested' ? 'Requested' : status.replaceAll('_', ' ')}</span>
              </div>
              <p className="muted">{status === 'requested' ? 'We are waiting for the selected driver to accept your trip.' : 'Your trip status is updated automatically.'}</p>
              <StatusTimeline current={status} />
              {trip?.fareAmount > 0 && <div className="metrics"><div><b>FCFA {Number(trip.fareAmount).toLocaleString()}</b><small>Fare</small></div><div><b>{trip.distanceKm} km</b><small>Distance</small></div><div><b>{trip.durationMin} min</b><small>Estimate</small></div></div>}
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}
