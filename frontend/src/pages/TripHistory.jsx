import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import TripCard from "../components/TripCard";
import api from "../lib/api";

const filters = ["all", "requested", "accepted", "driver_arriving", "passenger_picked_up", "in_transit", "pending_passenger_confirmation", "completed", "cancelled"];

export default function TripHistory() {
	const [trips, setTrips] = useState([]);
	const [filter, setFilter] = useState("all");
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	useEffect(() => {
		let active = true;
		const loadTrips = () => api.get("/trips")
			.then(({ data }) => { if (active) setTrips(data.trips || []); })
			.catch((requestError) => { if (active) setError(requestError.response?.data?.message || "Could not load bookings"); })
			.finally(() => { if (active) setLoading(false); });
		loadTrips();
		window.addEventListener("focus", loadTrips);
		return () => { active = false; window.removeEventListener("focus", loadTrips); };
	}, []);

	const activeStatuses = ["accepted", "driver_arriving", "passenger_picked_up", "in_transit"];
	const visibleTrips = filter === "all" ? trips : trips.filter((trip) => {
		const status = String(trip.status || "").toLowerCase();
		return filter === "accepted" ? activeStatuses.includes(status) : status === filter;
	});

	const label = (value) => value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
	return <Layout><div className="page"><h1>My Bookings</h1><div className="tabs">{filters.map((value) => <button key={value} className={filter === value ? "active" : ""} onClick={() => setFilter(value)}>{label(value)}</button>)}</div>{loading && <p className="muted">Loading bookings...</p>}{error && <p className="error">{error}</p>}{!loading && !error && visibleTrips.length === 0 && <p className="muted">No {filter === "all" ? "bookings" : `${label(filter).toLowerCase()} bookings`} yet.</p>}{visibleTrips.map((trip) => <TripCard key={trip._id} trip={trip}/>)}</div></Layout>;
}
