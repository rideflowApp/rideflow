import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import api from '../lib/api';
import { Clock3, Wallet as WalletIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const currency = (value) => `FCFA ${Number(value || 0).toLocaleString()}`;

export default function Wallet() {
	const { user } = useAuth();
	const [wallet, setWallet] = useState(null);
	const [amount, setAmount] = useState('');
	const [message, setMessage] = useState('');
	const [error, setError] = useState('');
	const [loading, setLoading] = useState(true);
	const [submitting, setSubmitting] = useState(false);

	useEffect(() => {
		if (user?.role !== 'driver') {
			setLoading(false);
			return;
		}
		api.get('/drivers/wallet')
			.then(({ data }) => setWallet(data.wallet))
			.catch(() => setError('Could not load earnings'))
			.finally(() => setLoading(false));
	}, [user?.role]);

	const submitWithdrawal = async (event) => {
		event.preventDefault();
		setError('');
		setMessage('');
		setSubmitting(true);
		try {
			const { data } = await api.post('/drivers/wallet/withdrawals', { amount });
			setMessage(data.message);
			setAmount('');
			const response = await api.get('/drivers/wallet');
			setWallet(response.data.wallet);
		} catch (requestError) {
			setError(requestError.response?.data?.message || 'Could not submit withdrawal');
		} finally {
			setSubmitting(false);
		}
	};

	if (user?.role !== 'driver') {
		return <Layout><div className="page"><h1>Wallet</h1><p className="muted">Wallet access is available to drivers and admins.</p></div></Layout>;
	}

	return <Layout><div className="page">
		<div className="wallet-card"><small>Available earnings</small><h1>{currency(wallet?.availableBalance)}</h1><small>{wallet?.completedTrips || 0} completed trips</small></div>
		{loading ? <p className="muted">Loading earnings...</p> : <>
			<div className="metrics"><div><b>{currency(wallet?.totalEarnings)}</b><small>Total income</small></div><div><b>{currency(wallet?.withdrawn)}</b><small>Withdrawn</small></div></div>
			<section style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 14, padding: 18, marginTop: 18 }}>
				<h2 style={{ marginTop: 0 }}>Request withdrawal</h2>
				<p className="muted">Every withdrawal must be approved by an admin before payment.</p>
				<form onSubmit={submitWithdrawal} className="form"><label>Amount<input type="number" min="1" max={wallet?.availableBalance || 0} value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Enter amount in FCFA" required /></label><button type="submit" className="btn primary full" disabled={submitting || !wallet?.availableBalance}>{submitting ? 'Submitting...' : 'Request admin approval'}</button></form>
			</section>
			{error && <p className="error" role="alert">{error}</p>}{message && <p className="status success" role="status">{message}</p>}
			<h3>Completed trips</h3>
			{(wallet?.trips || []).map((trip) => <div className="transaction" key={trip._id}><span><Clock3 size={15} /> Completed trip<small>{trip.completedAt ? new Date(trip.completedAt).toLocaleString() : 'Completed'}</small></span><b className="positive">+{currency(trip.fareAmount)}</b></div>)}
			<h3>Withdrawal requests</h3>
			{(wallet?.withdrawals || []).map((withdrawal) => <div className="transaction" key={withdrawal._id}><span><WalletIcon size={15} /> Withdrawal<small>{new Date(withdrawal.createdAt).toLocaleString()}</small></span><b>{currency(withdrawal.amount)} · {withdrawal.status}</b></div>)}
		</>}
	</div></Layout>;
}
