import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import api from '../lib/api';

const currency = (value) => `FCFA ${Number(value || 0).toLocaleString()}`;
const calculateFare = (distanceKm, rate) => {
  return Math.ceil(Number(distanceKm || 0) * Number(rate || 0));
};

export default function DriverSelection() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [drivers, setDrivers] = useState([]);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [serviceTier, setServiceTier] = useState('basic');
  const [paymentMethod, setPaymentMethod] = useState('mtn_momo');
  const [routeInfo, setRouteInfo] = useState(null);

  useEffect(() => {
    if (!state?.pickupLocation || !state?.destinationPoint) return;
    api.get(`/drivers/available?latitude=${state.pickupLocation[0]}&longitude=${state.pickupLocation[1]}`)
      .then(({ data }) => setDrivers(data.drivers || []))
      .catch(() => setError('Could not load available drivers'))
      .finally(() => setLoading(false));
  }, [state]);

  useEffect(() => {
    if (!state?.pickupLocation || !state?.destinationPoint) return;
    setRouteInfo(null);
    api.post('/trips/estimate', {
      pickup: { coordinates: { latitude: state.pickupLocation[0], longitude: state.pickupLocation[1] } },
      destination: { coordinates: { latitude: state.destinationPoint[0], longitude: state.destinationPoint[1] } },
      rideType: serviceTier,
    })
      .then(({ data }) => setRouteInfo({ distanceKm: Number(data.distanceKm || 0), durationMin: Number(data.durationMin || 0) }))
      .catch(() => setError('Could not calculate the trip distance'));
  }, [serviceTier, state]);

  if (!state?.pickupLocation || !state?.destinationPoint) {
    return <Layout><div className="page"><p className="error">Your destination details are missing.</p><button type="button" className="btn primary" onClick={() => navigate('/booking')}>Back to booking</button></div></Layout>;
  }

  const continueToPayment = () => navigate('/payment-methods', { state: {
    checkout: true,
    destination: state.destination,
    destinationPoint: state.destinationPoint,
    routeInfo,
    pickupLocation: state.pickupLocation,
    pickupAddress: state.pickupAddress,
    selectedDriver,
    serviceTier,
    paymentMethod,
    fareAmount: calculateFare(routeInfo?.distanceKm, serviceTier === 'lux' ? selectedDriver.pricing?.vipPerKm : selectedDriver.pricing?.economyPerKm)
  } });

  return <Layout><div className="driver-selection-page page">
    <p className="muted">Step 2 of 4: Select an approved driver for your trip.</p>
    {error && <p className="error" role="alert">{error}</p>}
    {loading ? <p className="muted">Finding available drivers...</p> : drivers.length === 0 ? <p>No approved drivers are online right now.</p> : <div className="driver-selection-list">{drivers.map((driver) => {
      const profilePicture = driver.userId?.profilePicture;
      const vehiclePicture = driver.documents?.vehiclePhoto;
      return <button key={driver._id} type="button" className={`driver-selection-card ${selectedDriver?._id === driver._id ? 'selected' : ''}`} onClick={() => setSelectedDriver(driver)}>
        <div className="driver-selection-images"><div className="avatar large">{profilePicture ? <img src={profilePicture} alt={`${driver.userId?.fullName || 'Driver'} profile`} /> : (driver.userId?.fullName || 'D').charAt(0)}</div>{vehiclePicture ? <img src={vehiclePicture} alt={`${driver.vehicle?.make || 'Driver'} vehicle`} /> : <div className="vehicle-placeholder">Car</div>}</div>
        <div className="driver-selection-info"><h2>{driver.userId?.fullName || 'Driver'}</h2><p className="muted">{driver.vehicle?.make || 'Vehicle'} {driver.vehicle?.model || ''} · {driver.vehicle?.plate || 'No plate'}</p><p>Economy {currency(driver.pricing?.economyPerKm)}/km · VIP {currency(driver.pricing?.vipPerKm)}/km</p><small className="muted">{driver.userId?.averageRating || 0} rating · Approved driver</small></div>
      </button>;
    })}</div>}
    {selectedDriver && <section className="driver-selection-options"><h2>Choose ride type</h2><div className="ride-type-options">{[['basic', 'Economy', selectedDriver.pricing?.economyPerKm], ['lux', 'VIP', selectedDriver.pricing?.vipPerKm]].map(([value, label, rate]) => <button key={value} type="button" className={serviceTier === value ? 'selected' : ''} onClick={() => setServiceTier(value)}><strong>{label}</strong><span>{currency(rate)}/km</span></button>)}</div>{!routeInfo && <p className="muted">Calculating your fare...</p>}<button type="button" className="btn primary full" disabled={!routeInfo} onClick={continueToPayment}>Continue to payment</button></section>}
  </div></Layout>;
}