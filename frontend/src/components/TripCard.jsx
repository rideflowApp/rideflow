import Icon from "./Icon";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../lib/api";

export default function TripCard({ trip }) {
	const { user } = useAuth();
	const navigate = useNavigate();
	const [currentStatus, setCurrentStatus] = useState(trip.status || "requested");
	const [selectedStatus, setSelectedStatus] = useState(trip.status || "requested");
	const [updating, setUpdating] = useState(false);
	const status = currentStatus;
	const passengerStatus = ["driver_arriving", "passenger_picked_up"].includes(status) ? "accepted" : status;
	const statusLabel = (user?.role === "passenger" ? passengerStatus : status).replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
	const date = trip.createdAt ? new Date(trip.createdAt).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "Date unavailable";
	const fare = typeof trip.fareAmount === "number" ? `FCFA ${trip.fareAmount.toLocaleString()}` : "Fare unavailable";
	const nextStatus = { requested: "accepted", accepted: "driver_arriving", driver_arriving: "passenger_picked_up", passenger_picked_up: "in_transit", in_transit: "pending_passenger_confirmation" }[status];
	const updateStatus = async (next) => {
		if (!next || next === status || updating) return;
		setUpdating(true);
		try {
			const response = status === "requested" && next === "accepted"
				? await api.patch(`/trips/${trip._id}/accept`)
				: await api.patch(`/trips/${trip._id}/status`, { status: next });
			setCurrentStatus(response.data.trip.status);
			setSelectedStatus(response.data.trip.status);
		} catch (error) {
			setSelectedStatus(status);
			alert(error.response?.data?.message || "Could not update trip status");
		} finally {
			setUpdating(false);
		}
	};
	return <div className="trip-card"><div className="trip-top"><div><span className="muted">{date}</span><div style={{ marginTop: 4, fontWeight: 600 }}>{trip.rideType === "lux" ? "VIP ride" : "Economy ride"}</div></div><strong>{fare}</strong></div><div className="trip-route"><Icon name="map-pin" size={15}/><span>{trip.pickup?.address || "Pickup unavailable"}</span><Icon name="arrow-right" size={14}/><span>{trip.destination?.address || "Destination unavailable"}</span></div><div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10, margin: "12px 0", fontSize: 12 }}><div><strong>{trip.distanceKm || 0} km</strong><small className="muted" style={{ display: "block" }}>Distance</small></div><div><strong>{trip.durationMin || 0} min</strong><small className="muted" style={{ display: "block" }}>Duration</small></div><div><strong>{statusLabel}</strong><small className="muted" style={{ display: "block" }}>Status</small></div></div><div className="muted" style={{ fontSize: 12, marginBottom: 10 }}>Payment: {String(trip.paymentMethod || "cash").replaceAll("_", " ")}{trip.acceptedAt ? ` • Accepted ${new Date(trip.acceptedAt).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : ""}</div>{user?.role === "driver" && nextStatus && <><label htmlFor={`trip-status-${trip._id}`}>Update trip status</label><select id={`trip-status-${trip._id}`} value={selectedStatus} disabled={updating} onChange={(event) => { setSelectedStatus(event.target.value); updateStatus(event.target.value); }} style={{ width: "100%", minHeight: 46, padding: "0 10px", border: "2px solid #6737e8", borderRadius: 9, background: "#fff", color: "#17171d", fontSize: 15, marginBottom: 10 }}><option value={status}>{statusLabel}</option><option value={nextStatus}>{nextStatus.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase())}</option></select></>}{user?.role === "passenger" && ["accepted", "driver_arriving", "passenger_picked_up", "in_transit", "pending_passenger_confirmation"].includes(status) && <button type="button" className="btn secondary full" onClick={() => navigate("/trip", { state: { trip } })}>View driver location</button>}<span className={`status ${status === "cancelled" ? "danger" : status === "completed" ? "success" : ""}`}>{statusLabel}</span></div>;
}
