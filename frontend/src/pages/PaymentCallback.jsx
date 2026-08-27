import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Layout from '../components/Layout';
import api from '../lib/api';

export default function PaymentCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [error, setError] = useState('');

  useEffect(() => {
    const pendingPayment = JSON.parse(sessionStorage.getItem('rideflow_pending_payment') || 'null');
    const transactionId = searchParams.get('transaction_id') || searchParams.get('id');
    if (!pendingPayment?.paymentId || !transactionId) {
      setError('Payment details are missing.');
      return;
    }

    api.post('/payments/verify', { paymentId: pendingPayment.paymentId, transactionId })
      .then(({ data }) => {
        sessionStorage.removeItem('rideflow_pending_payment');
        navigate('/trip', { replace: true, state: { trip: data.trip, driver: pendingPayment.driver } });
      })
      .catch((requestError) => setError(requestError.response?.data?.message || 'Payment verification failed.'));
  }, [navigate, searchParams]);

  return <Layout title="Payment status"><div className="page">{error ? <><p className="error">{error}</p><button type="button" className="btn primary" onClick={() => navigate('/booking')}>Back to booking</button></> : <p className="muted">Verifying your payment...</p>}</div></Layout>;
}