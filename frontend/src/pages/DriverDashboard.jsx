import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import Icon from '../components/Icon';
import { socket } from '../lib/socket';
import api from '../lib/api';

const formatLabel = (value) => String(value || '').replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function DriverDashboard() {
  const [request, setRequest] = useState(null);
  const [requestStatus, setRequestStatus] = useState('requested');
  const [bookingDecision, setBookingDecision] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    api.get('/trips')
      .then(({ data }) => {
        const storedRequest = data.trips?.find((trip) => trip.status === 'requested');
        if (active) {
          setRequest(storedRequest || null);
          setRequestStatus(storedRequest?.status || 'requested');
          setBookingDecision('');
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    socket.connect();
    socket.emit('join_role', 'driver');
    const handleRequest = (event) => {
      setRequest(event.trip);
      setRequestStatus(event.trip?.status || 'requested');
      setBookingDecision('');
    };
    socket.on('ride_requested', handleRequest);

    return () => {
      active = false;
      socket.off('ride_requested', handleRequest);
      socket.disconnect();
    };
  }, []);

  const accept = async () => {
    if (!request) return;
    try {
      const { data } = await api.patch(`/trips/${request._id}/accept`);
      setRequestStatus(data.trip.status);
      navigate('/driver/trip', { state: { trip: data.trip } });
    } catch (error) {
      alert(error.response?.data?.message || 'Request unavailable');
    }
  };

  const handleRequestStatusChange = (event) => {
    const status = event.target.value;
    setRequestStatus(status);
    if (status === 'accepted') accept();
  };

  const handleBookingDecision = (event) => {
    const decision = event.target.value;
    setBookingDecision(decision);
    if (decision === 'accept') accept();
    if (decision === 'reject') setRequest(null);
  };

  return (
    <Layout>
      <div className="page">
        <h1>Ride Requests</h1>
        {loading ? <p className="muted">Loading trip requests...</p> : request ? (
          <article className="trip-card" style={{ padding: 20 }}>
            <div className="trip-top">
              <div>
                <small className="muted">New trip request</small>
                <h2 style={{ margin: '4px 0 0' }}>Passenger ride</h2>
              </div>
              <span className="status">Requested</span>
            </div>

            <div style={{ display: 'grid', gap: 12, margin: '18px 0' }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}><Icon name="map-pin" size={17} /><div><strong>Pickup</strong><div className="muted">{request.pickup?.address || 'Pickup unavailable'}</div></div></div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}><Icon name="map-pin" size={17} /><div><strong>Destination</strong><div className="muted">{request.destination?.address || request.dropoff?.address || 'Destination unavailable'}</div></div></div>
            </div>

            <div className="metrics" style={{ marginBottom: 16 }}>
              <div><b>FCFA {Number(request.fareAmount || 0).toLocaleString()}</b><small>Fare</small></div>
              <div><b>{request.distanceKm || 0} km</b><small>Distance</small></div>
              <div><b>{request.durationMin || 0} min</b><small>Duration</small></div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12, marginBottom: 18, fontSize: 14 }}>
              <div><strong>Ride type</strong><div className="muted">{request.rideType === 'lux' ? 'VIP' : 'Economy'}</div></div>
              <div><strong>Payment</strong><div className="muted">{formatLabel(request.paymentMethod || 'payment required')}</div></div>
              <div><strong>Requested</strong><div className="muted">{request.createdAt ? new Date(request.createdAt).toLocaleString() : 'Unavailable'}</div></div>
              <div><strong>Trip status</strong><div className="muted">{formatLabel(request.status)}</div></div>
            </div>

            <label htmlFor="request-status" style={{ marginBottom: 6 }}>Trip status</label>
            <select id="request-status" value={requestStatus} onChange={handleRequestStatusChange} style={{ width: '100%', minHeight: 48, padding: '0 12px', border: '1px solid #d9d2eb', borderRadius: 10, background: '#fff', color: '#17171d', fontSize: 16, marginBottom: 16 }}>
              <option value="requested">Requested</option>
              <option value="accepted">Accepted</option>
            </select>
            <label htmlFor="booking-decision">Booking decision</label>
            <select id="booking-decision" value={bookingDecision} onChange={handleBookingDecision} style={{ width: '100%', minHeight: 50, padding: '0 12px', border: '2px solid #6737e8', borderRadius: 10, background: '#fff', color: '#17171d', fontSize: 16, marginBottom: 16 }}>
              <option value="">Choose an action</option>
              <option value="accept">Accept booking</option>
              <option value="reject">Reject booking</option>
            </select>
            <div className="two-buttons">
              <button className="btn danger-btn" onClick={() => setRequest(null)}><Icon name="close" /> Reject</button>
              <button className="btn primary" onClick={accept}><Icon name="check" /> Accept trip</button>
            </div>
          </article>
        ) : (
          <div className="empty"><div className="empty-icon"><Icon name="phone" size={30} /></div><h2>No ride requests</h2><p>New passenger requests will appear here.</p></div>
        )}
      </div>
    </Layout>
  );
}
