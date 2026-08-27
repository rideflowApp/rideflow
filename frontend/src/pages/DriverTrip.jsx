import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import Map from '../components/Map';
import StatusTimeline from '../components/StatusTimeline';
import api from '../lib/api';

const nextStatus = { requested: 'accepted', accepted: 'driver_arriving', driver_arriving: 'passenger_picked_up', passenger_picked_up: 'in_transit', in_transit: 'pending_passenger_confirmation' };
const labels = { accepted: 'Accept trip', driver_arriving: 'Start driving to pickup', passenger_picked_up: 'Mark passenger picked up', in_transit: 'Start trip', pending_passenger_confirmation: 'Request passenger confirmation' };

const formatStatus = (value) => String(value || '').replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function DriverTrip() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [trip, setTrip] = useState(state?.trip || null);
  const [selectedStatus, setSelectedStatus] = useState(state?.trip?.status || 'requested');
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadTrip = async () => {
      try {
        const data = trip?._id
          ? (await api.get(`/trips/${trip._id}`)).data
          : (await api.get('/trips')).data;
        const loadedTrip = data.trip || data.trips?.find((item) => ['requested', 'accepted', 'driver_arriving', 'passenger_picked_up', 'in_transit'].includes(item.status));
        if (loadedTrip) {
          setTrip(loadedTrip);
          setSelectedStatus(loadedTrip.status);
        }
      } catch {
        setError('Could not load trip details.');
      }
    };
    loadTrip();
  }, [trip?._id]);

  const updateStatus = async (status = selectedStatus) => {
    if (!trip?._id || !status || status === trip.status || updating) return;
    setUpdating(true);
    setError('');
    try {
      const response = trip.status === 'requested' && status === 'accepted'
        ? await api.patch(`/trips/${trip._id}/accept`)
        : await api.patch(`/trips/${trip._id}/status`, { status });
      setTrip(response.data.trip);
      setSelectedStatus(response.data.trip.status);
    } catch (requestError) {
      setSelectedStatus(trip.status);
      setError(requestError.response?.data?.message || 'Could not update trip status.');
    } finally {
      setUpdating(false);
    }
  };

  if (!trip) return <Layout><div className="page"><p className="muted">No active trip found.</p><button className="btn primary" onClick={() => navigate('/driver/requests')}>View requests</button></div></Layout>;

  const next = nextStatus[trip.status];
  const pickup = trip.pickup?.coordinates ? [trip.pickup.coordinates.latitude, trip.pickup.coordinates.longitude] : undefined;
  const destination = trip.destination?.coordinates ? [trip.destination.coordinates.latitude, trip.destination.coordinates.longitude] : null;

  return (
    <Layout>
      <div className="screen map-screen">
        <Map useCurrentLocation={false} pickup={pickup} destination={destination} />
        <div className="booking-sheet">
          <div className="trip-card" style={{ background: '#fff', border: '1px solid #ece7f8', borderRadius: 18, padding: 20, boxShadow: '0 12px 30px rgba(24, 12, 48, 0.08)' }}>
            <div className="trip-top">
              <div><small className="muted">Current trip</small><h2 style={{ margin: '4px 0 0' }}>Trip details</h2></div>
              <span className={`status ${trip.status === 'completed' ? 'success' : ''}`}>{formatStatus(trip.status)}</span>
            </div>
            <div style={{ display: 'grid', gap: 10, margin: '18px 0' }}>
              <div><strong>Pickup</strong><div className="muted">{trip.pickup?.address || 'Pickup unavailable'}</div></div>
              <div><strong>Destination</strong><div className="muted">{trip.destination?.address || 'Destination unavailable'}</div></div>
            </div>
            <div className="metrics">
              <div><b>FCFA {Number(trip.fareAmount || 0).toLocaleString()}</b><small>Fare</small></div>
              <div><b>{trip.distanceKm || 0} km</b><small>Distance</small></div>
              <div><b>{trip.durationMin || 0} min</b><small>Duration</small></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12, margin: '16px 0', fontSize: 14 }}>
              <div><strong>Ride type</strong><div className="muted">{trip.rideType === 'lux' ? 'VIP' : 'Economy'}</div></div>
              <div><strong>Payment</strong><div className="muted">{formatStatus(trip.paymentMethod || 'payment required')}</div></div>
              <div><strong>Requested</strong><div className="muted">{trip.createdAt ? new Date(trip.createdAt).toLocaleString() : 'Unavailable'}</div></div>
              <div><strong>Accepted</strong><div className="muted">{trip.acceptedAt ? new Date(trip.acceptedAt).toLocaleString() : 'Not yet'}</div></div>
            </div>
            <StatusTimeline current={trip.status} />
            {error && <p className="error">{error}</p>}
            {trip.status !== 'completed' && next && (
              <>
                <label htmlFor="trip-status" style={{ marginTop: 16 }}>Update trip status</label>
                <select id="trip-status" value={selectedStatus} disabled={updating} onChange={(event) => { setSelectedStatus(event.target.value); updateStatus(event.target.value); }} style={{ width: '100%', minHeight: 48, padding: '0 12px', border: '1px solid #d9d2eb', borderRadius: 10, background: '#fff', color: '#17171d', fontSize: 16 }}>
                  <option value={trip.status}>{formatStatus(trip.status)}</option>
                  <option value={next}>{formatStatus(next)}</option>
                </select>
                <button className="btn primary full" onClick={() => updateStatus()} disabled={selectedStatus === trip.status || updating}>{updating ? 'Updating...' : labels[selectedStatus] || 'Save status'}</button>
              </>
            )}
            {trip.status === 'completed' && <button className="btn secondary full" onClick={() => navigate('/driver/requests')}>Back to requests</button>}
          </div>
        </div>
      </div>
    </Layout>
  );
}
