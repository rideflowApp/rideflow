import { useState } from "react";
import { useLocation } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import Map from "../components/Map";
import Layout from "../components/Layout";
import api from "../lib/api";

const pickup = [3.87, 11.51];

const distanceBetween = (first, second) => Math.hypot(first[0] - second[0], first[1] - second[1]);

const geocode = async (address, nearPoint) => {
  const normalizedAddress = address.toLowerCase();
  const queries = normalizedAddress.includes('ub')
    ? [`${address}, Buea, Cameroon`, `${address}, Cameroon`, address]
    : [`${address}, Cameroon`, address, `${address}, Yaounde, Cameroon`];
  const candidates = [];
  for (const query of queries) {
    const params = new URLSearchParams({ format: "jsonv2", q: query, countrycodes: "cm", addressdetails: "1", limit: "10" });
    if (normalizedAddress.includes('ub') && nearPoint?.length === 2) {
      const [latitude, longitude] = nearPoint;
      params.set('viewbox', `${longitude - 0.15},${latitude + 0.15},${longitude + 0.15},${latitude - 0.15}`);
    }
    const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`);
    if (!response.ok) throw new Error("Location lookup failed");
    const results = await response.json();
    candidates.push(...results);
  }
  if (candidates.length) {
    const selected = nearPoint?.length === 2
      ? candidates.reduce((nearest, candidate) => {
        const point = [Number(candidate.lat), Number(candidate.lon)];
        return distanceBetween(point, nearPoint) < distanceBetween([Number(nearest.lat), Number(nearest.lon)], nearPoint) ? candidate : nearest;
      })
      : candidates[0];
    return [Number(selected.lat), Number(selected.lon)];
  }
  throw new Error("Destination not found in Cameroon. Try a city, neighborhood, or landmark.");
};

export default function PassengerBooking() {
  const { state } = useLocation();
  const [serviceTier, setServiceTier] = useState(state?.serviceTier || "basic");
  const [paymentMethod, setPaymentMethod] = useState(state?.paymentMethod || "mtn_momo");
  const [paymentConfirmed, setPaymentConfirmed] = useState(Boolean(state?.paymentConfirmed));
  const [pickupLocation, setPickupLocation] = useState(state?.pickupLocation || pickup);
  const [destination, setDestination] = useState(state?.savedDestination || "");
  const [destinationPoint, setDestinationPoint] = useState(state?.destinationPoint || null);
  const [routeInfo, setRouteInfo] = useState(state?.routeInfo || null);
  const [loading, setLoading] = useState(false);
  const [drivers, setDrivers] = useState([]);
  const [selectedDriver, setSelectedDriver] = useState(state?.selectedDriver || null);
  const [showDrivers, setShowDrivers] = useState(Boolean(state?.selectedDriver));
  const [destinationError, setDestinationError] = useState("");
  const [savedAddresses] = useState(() => JSON.parse(localStorage.getItem("rideflow_addresses") || '{"home":"","work":"","school":""}'));
  const nav = useNavigate();

  const findDrivers = async () => {
    setLoading(true);
    try {
      if (!destination.trim()) throw new Error("Enter a destination first");
      const point = await geocode(destination.trim(), pickupLocation);
      setDestinationPoint(point);
      const { data } = await api.get(`/drivers/available?latitude=${pickupLocation[0]}&longitude=${pickupLocation[1]}`);
      setDrivers(data.drivers || []);
      setSelectedDriver(null);
      setShowDrivers(true);
    } catch (error) {
      setDestinationError(error.response?.data?.message || error.message || "Could not find that destination");
    } finally {
      setLoading(false);
    }
  };

  const createTrip = async () => {
    if (!selectedDriver || !routeInfo || !destinationPoint) return;
    setLoading(true);
    try {
      const point = destinationPoint;
      const { data } = await api.post("/trips", {
        pickup: { address: "Current location", coordinates: { latitude: pickupLocation[0], longitude: pickupLocation[1] } },
        destination: { address: `${destination}, Cameroon`, coordinates: { latitude: point[0], longitude: point[1] } },
        driverId: selectedDriver.userId?._id || selectedDriver.userId,
        distanceKm: routeInfo.distanceKm,
        durationMin: routeInfo.durationMin,
        rideType: serviceTier,
        paymentMethod,
      });
      setShowDrivers(false);
      nav("/trip", { state: { trip: data.trip, driver: selectedDriver } });
    } catch (error) {
      alert(error.response?.data?.message || error.message || "Could not request ride");
    } finally {
      setLoading(false);
    }
  };

  const chooseDriver = (driver) => {
    setSelectedDriver(driver);
    setPaymentConfirmed(false);
  };

  const chooseSavedDestination = async (address) => {
    if (!address) return;
    setDestination(address);
    setDestinationError("");
    setDestinationPoint(null);
    setRouteInfo(null);
    setLoading(true);
    try {
      const point = await geocode(address, pickupLocation);
      setDestinationPoint(point);
    } catch (error) {
      setDestinationError(error.message || "Could not find saved address");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="screen map-screen">
        <Map pickup={pickupLocation} destination={destinationPoint} onRouteInfo={setRouteInfo} onLocationChange={setPickupLocation} />
        <div className="booking-sheet" style={{ zIndex: 1000 }}>
          <h2>Where are you going?</h2>
          <p className="muted">Step 1 of 4: Enter your destination</p>
          <label htmlFor="destination">Destination</label>
          <input id="destination" value={destination} onChange={(event) => { setDestination(event.target.value); setDestinationError(""); setDestinationPoint(null); setRouteInfo(null); }} placeholder="Search a place in Cameroon" />
          <p className="muted" style={{ margin: '12px 0 8px', fontSize: 12 }}>From current location to a saved place</p>
          <div className="saved-destination-options">
            {['home', 'work', 'school'].map((key) => <button key={key} type="button" disabled={!savedAddresses[key] || loading} className={destination === savedAddresses[key] ? 'selected' : ''} onClick={() => chooseSavedDestination(savedAddresses[key])}><strong>{key[0].toUpperCase() + key.slice(1)}</strong><small>{savedAddresses[key] || 'Set in Settings'}</small></button>)}
          </div>
          <p className="muted" style={{ margin: '10px 0 8px', fontSize: 12 }}>Or add a new location by typing above.</p>
          {destinationError && <p className="error" role="alert">{destinationError}</p>}
          <button disabled={loading || !destination.trim()} onClick={findDrivers} className="btn primary full">{loading ? "Finding drivers..." : "Choose a driver"}</button>
        </div>

        {showDrivers && (
          <div style={{ position: "absolute", inset: 0, zIndex: 1100, background: "#0006", display: "grid", alignItems: "end" }}>
            <div style={{ background: "#fff", borderRadius: "22px 22px 0 0", padding: 24, maxHeight: "78vh", overflowY: "auto" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div><h2 style={{ margin: "0 0 4px" }}>Choose a driver</h2><p className="muted" style={{ margin: 0 }}>Step 2 of 4: {drivers.length} approved driver{drivers.length === 1 ? "" : "s"} available</p></div>
                <button className="icon-btn" onClick={() => setShowDrivers(false)} aria-label="Close">×</button>
              </div>
              {drivers.length === 0 ? <p>No approved drivers are online right now.</p> : drivers.map((driver) => (
                <button key={driver._id} type="button" onClick={() => chooseDriver(driver)} style={{ width: "100%", textAlign: "left", border: selectedDriver?._id === driver._id ? "2px solid #6737e8" : "1px solid #ece7f8", background: "#fff", borderRadius: 14, padding: 14, marginTop: 12, cursor: "pointer" }}>
                  <strong>{driver.userId?.fullName || "Driver"}</strong>
                  <div className="muted">{driver.vehicle?.make || "Vehicle"} {driver.vehicle?.model || ""} • {driver.vehicle?.plate || "No plate"}</div>
                  <div style={{ marginTop: 6 }}>FCFA {Number(driver.pricing?.economyPerKm || 0).toLocaleString()}/km economy • FCFA {Number(driver.pricing?.vipPerKm || 0).toLocaleString()}/km VIP</div>
                </button>
              ))}

              {selectedDriver && (
                <div style={{ marginTop: 18, borderTop: "1px solid #ece7f8", paddingTop: 18 }}>
                  <p className="booking-step-title">Step 3 of 4: Choose your ride type</p>
                  <div className="ride-type-options">
                    {[['basic', 'Economy', selectedDriver.pricing?.economyPerKm, 'Affordable everyday ride'], ['lux', 'VIP', selectedDriver.pricing?.vipPerKm, 'Premium comfort ride']].map(([value, label, rate, description]) => <button key={value} type="button" className={serviceTier === value ? "selected" : ""} onClick={() => setServiceTier(value)}><strong>{label}</strong><span>{description}</span><b>FCFA {Number(rate || 0).toLocaleString()}/km</b></button>)}
                  </div>
                  <p className="booking-step-title">Step 4 of 4: Choose payment method</p>
                  <div className="pay-row">
                    {[['mtn_momo', 'MTN MoMo'], ['orange_money', 'Orange Money']].map(([value, label]) => <button key={value} type="button" className={paymentMethod === value ? "selected" : ""} onClick={() => { setPaymentMethod(value); setPaymentConfirmed(false); }}>{label}</button>)}
                  </div>
                  {!paymentConfirmed && <button type="button" className="btn secondary full" onClick={() => nav('/payment-methods', { state: { checkout: true, destination, destinationPoint, routeInfo, pickupLocation, selectedDriver, serviceTier, paymentMethod, fareAmount: Math.ceil((routeInfo?.distanceKm || 0) * Number(serviceTier === 'lux' ? selectedDriver.pricing?.vipPerKm : selectedDriver.pricing?.economyPerKm)) } })}>Make payment</button>}
                  {paymentConfirmed && <button type="button" disabled={loading} className="btn primary full" onClick={createTrip}>{loading ? "Opening trip..." : "Continue to booking"}</button>}
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </Layout>
  );
}
