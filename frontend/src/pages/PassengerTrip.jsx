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
  const [confirmingCompletion, setConfirmingCompletion] = useState(false);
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
  const vehicle = driver?.vehicle || trip?.driverVehicle;
  const driverPicture = driver?.profilePicture || driver?.userId?.profilePicture;
  const vehiclePicture = trip?.driverVehicle?.vehiclePhoto;
  const confirmCompletion = async () => {
    setConfirmingCompletion(true);
    setError('');
    try {
      const { data } = await api.patch(`/trips/${trip._id}/confirm-completion`);
      setTrip(data.trip);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not confirm trip completion.');
    } finally {
      setConfirmingCompletion(false);
    }
  };

  return (
    <Layout>
      <div className="screen map-screen">
        <Map useCurrentLocation={false} pickup={trip?.pickup?.coordinates ? [trip.pickup.coordinates.latitude, trip.pickup.coordinates.longitude] : undefined} destination={trip?.destination?.coordinates ? [trip.destination.coordinates.latitude, trip.destination.coordinates.longitude] : null} driver={driverLocation ? [driverLocation.latitude, driverLocation.longitude] : null} />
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
              {status !== 'requested' && <div style={{ display: 'grid', gridTemplateColumns: '2fr 3fr', gap: 18, alignItems: 'center', margin: '18px 0' }}>
                <div className="avatar large" style={{ width: '100%', aspectRatio: '1', height: 'auto', overflow: 'hidden', display: 'grid', placeItems: 'center' }}>
                  {driverPicture ? <img src={driverPicture} alt={`${driverName} profile`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : driverName.charAt(0).toUpperCase()}
                </div>
                {vehiclePicture && <img src={vehiclePicture} alt={`${vehicle?.make || 'Driver'} vehicle`} style={{ width: '100%', aspectRatio: '1.57', height: 'auto', borderRadius: 14, objectFit: 'cover' }} />}
              </div>}
              <p className="muted">{status === 'requested' ? 'We are waiting for the selected driver to accept your trip.' : 'Your trip status is updated automatically.'}</p>
              {status === 'pending_passenger_confirmation' && <div style={{ background: '#fff8e8', border: '1px solid #f2dfb7', borderRadius: 12, padding: 14, margin: '14px 0' }}><strong>Have you arrived?</strong><p className="muted" style={{ margin: '5px 0 12px' }}>The driver marked this trip as finished. Confirm that you reached your destination.</p><button type="button" className="btn primary full" onClick={confirmCompletion} disabled={confirmingCompletion}>{confirmingCompletion ? 'Confirming...' : 'Confirm trip completion'}</button></div>}
              <StatusTimeline current={status} audience="passenger" />
              {trip?.fareAmount > 0 && <div className="metrics"><div><b>FCFA {Number(trip.fareAmount).toLocaleString()}</b><small>Fare</small></div><div><b>{trip.distanceKm} km</b><small>Distance</small></div><div><b>{trip.durationMin} min</b><small>Estimate</small></div></div>}
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}
