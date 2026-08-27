import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import PhoneInput from '../components/PhoneInput';
import api from '../lib/api';

const pickupLabel = (data, point) => {
  const address = data.address || {};
  return address.amenity || address.building || address.shop || address.road || address.neighbourhood || address.suburb || address.city_district || address.city || address.town || address.village || `${point[0].toFixed(5)}, ${point[1].toFixed(5)}`;
};

export default function PaymentCheckout() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [paymentMethod, setPaymentMethod] = useState(state?.paymentMethod || 'mtn_momo');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [paymentInstruction, setPaymentInstruction] = useState('');
  const [pendingCharge, setPendingCharge] = useState(null);
  const methodLabel = paymentMethod === 'orange_money' ? 'Orange Money' : 'MTN MoMo';
  const [fare, setFare] = useState(Number(state?.fareAmount || 0));
  const [fareLoading, setFareLoading] = useState(Boolean(state?.selectedDriver && state?.routeInfo));

  const lookupPickupAddress = async (point) => {
    try {
      const params = new URLSearchParams({ format: 'jsonv2', lat: point[0], lon: point[1] });
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`);
      if (!response.ok) throw new Error('Pickup lookup failed');
      const data = await response.json();
      return pickupLabel(data, point);
    } catch {
      return `${point[0].toFixed(5)}, ${point[1].toFixed(5)}`;
    }
  };

  useEffect(() => {
    if (!state?.selectedDriver || !state?.routeInfo) return;
    const driverId = state.selectedDriver.userId?._id || state.selectedDriver.userId;
    api.post('/trips/estimate', {
      driverId: typeof driverId === 'object' ? driverId._id : driverId,
      pickup: { coordinates: { latitude: state.pickupLocation[0], longitude: state.pickupLocation[1] } },
      destination: { coordinates: { latitude: state.destinationPoint[0], longitude: state.destinationPoint[1] } },
      rideType: state.serviceTier,
    }).then(({ data }) => setFare(Number(data.fareAmount || 0))).catch(() => {}).finally(() => setFareLoading(false));
  }, [state]);

  useEffect(() => {
    if (!pendingCharge) return undefined;
    const checkPayment = () => api.post('/payments/verify', { paymentId: pendingCharge.paymentId, chargeId: pendingCharge.chargeId })
      .then(({ data }) => {
        sessionStorage.removeItem('rideflow_pending_payment');
        navigate('/trip', { replace: true, state: { trip: data.trip, driver: state.selectedDriver } });
      })
      .catch((requestError) => {
        if (requestError.response?.status !== 202) setError(requestError.response?.data?.message || 'Payment verification failed.');
      });
    const interval = window.setInterval(checkPayment, 5000);
    return () => window.clearInterval(interval);
  }, [navigate, pendingCharge, state.selectedDriver]);

  const createTrip = async () => {
      const point = state.destinationPoint;
      const pickupAddress = state.pickupAddress && state.pickupAddress !== 'Current location'
        ? state.pickupAddress
        : await lookupPickupAddress(state.pickupLocation);
      return api.post('/trips', {
        pickup: { address: pickupAddress, coordinates: { latitude: state.pickupLocation[0], longitude: state.pickupLocation[1] } },
        destination: { address: `${state.destination}, Cameroon`, coordinates: { latitude: point[0], longitude: point[1] } },
        driverId: state.selectedDriver.userId?._id || state.selectedDriver.userId,
        rideType: state.serviceTier,
        paymentMethod,
      });
  };

  const confirmPayment = async (event) => {
    event.preventDefault();
    if (!/^6\d{8}$/.test(phone)) {
      setError('Enter 9 digits beginning with 6.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { data } = await createTrip();
      const paymentResponse = await api.post('/payments/initialize', {
        tripId: data.trip._id,
        phoneNumber: phone.trim(),
      });
      sessionStorage.setItem('rideflow_pending_payment', JSON.stringify({ paymentId: paymentResponse.data.paymentId, driver: state.selectedDriver }));
      if (paymentResponse.data.paymentLink) {
        window.location.assign(paymentResponse.data.paymentLink);
      } else if (paymentResponse.data.chargeId) {
        setPaymentInstruction(paymentResponse.data.paymentInstruction || 'Approve the payment request on your phone.');
        setPendingCharge({ paymentId: paymentResponse.data.paymentId, chargeId: paymentResponse.data.chargeId });
        setLoading(false);
      } else {
        throw new Error('Flutterwave did not return a payment action.');
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Could not create booking.');
    } finally {
      setLoading(false);
    }
  };

  const skipPayment = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await createTrip();
      const response = await api.post('/payments/skip', { tripId: data.trip._id });
      navigate('/trip', { state: { trip: response.data.trip, driver: state.selectedDriver } });
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Could not skip payment.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="page payment-checkout-page">
        <h1>Make payment</h1>
        <p className="muted">Pay with {methodLabel} to continue your booking.</p>
        <div className="payment-choice-grid">
          {[['mtn_momo', 'MTN MoMo', 'Pay with MTN Mobile Money'], ['orange_money', 'Orange Money', 'Pay with Orange Money']].map(([value, label, description]) => <button key={value} type="button" className={paymentMethod === value ? 'selected' : ''} onClick={() => { setPaymentMethod(value); setError(''); }}><strong>{label}</strong><small>{description}</small></button>)}
        </div>
        <div className="payment-summary"><span>Calculated fare</span><strong>{fareLoading ? 'Calculating...' : `FCFA ${fare.toLocaleString()}`}</strong></div>
        {paymentInstruction && <p className="muted">{paymentInstruction}</p>}
        <form className="form" onSubmit={confirmPayment}>
          <label>{methodLabel} phone number<PhoneInput value={phone} onChange={(value) => { setPhone(value); setError(''); }} /></label>
          {error && <p className="error">{error}</p>}
          <button type="submit" className="btn primary full" disabled={loading || fareLoading}>{loading ? 'Opening trip...' : 'Confirm payment'}</button>
          <button type="button" className="btn secondary full" onClick={skipPayment} disabled={loading || fareLoading}>Skip payment for now</button>
          <button type="button" className="btn secondary full" onClick={() => navigate('/booking')}>Cancel</button>
        </form>
      </div>
    </Layout>
  );
}
