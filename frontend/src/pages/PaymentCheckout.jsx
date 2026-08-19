import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';

export default function PaymentCheckout() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [paymentMethod, setPaymentMethod] = useState(state?.paymentMethod || 'mtn_momo');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const methodLabel = paymentMethod === 'orange_money' ? 'Orange Money' : 'MTN MoMo';
  const fare = Number(state?.fareAmount || 0);

  const confirmPayment = (event) => {
    event.preventDefault();
    if (!/^\+?[0-9\s]{8,15}$/.test(phone.trim())) {
      setError('Enter a valid mobile money phone number.');
      return;
    }
    navigate('/booking', {
      state: {
        savedDestination: state.destination,
        destinationPoint: state.destinationPoint,
        routeInfo: state.routeInfo,
        pickupLocation: state.pickupLocation,
        selectedDriver: state.selectedDriver,
        serviceTier: state.serviceTier,
        paymentMethod,
        paymentConfirmed: true,
        paymentPhone: phone.trim(),
      },
    });
  };

  return (
    <Layout>
      <div className="page payment-checkout-page">
        <h1>Make payment</h1>
        <p className="muted">Pay with {methodLabel} to continue your booking.</p>
        <div className="payment-choice-grid">
          {[['mtn_momo', 'MTN MoMo', 'Pay with MTN Mobile Money'], ['orange_money', 'Orange Money', 'Pay with Orange Money']].map(([value, label, description]) => <button key={value} type="button" className={paymentMethod === value ? 'selected' : ''} onClick={() => { setPaymentMethod(value); setError(''); }}><strong>{label}</strong><small>{description}</small></button>)}
        </div>
        <div className="payment-summary"><span>Calculated fare</span><strong>FCFA {fare.toLocaleString()}</strong></div>
        <form className="form" onSubmit={confirmPayment}>
          <label>{methodLabel} phone number<input value={phone} onChange={(event) => { setPhone(event.target.value); setError(''); }} placeholder="+237 6 00 00 00 00" inputMode="tel" required /></label>
          {error && <p className="error">{error}</p>}
          <button type="submit" className="btn primary full">Confirm payment</button>
          <button type="button" className="btn secondary full" onClick={() => navigate('/booking')}>Cancel</button>
        </form>
      </div>
    </Layout>
  );
}
