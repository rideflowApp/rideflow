import { useEffect, useState } from "react";
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";

const YAOUNDE = [3.848, 11.502];
function straightLineDistanceKm(first, second) {
	const earthRadiusKm = 6371;
	const latitudeDelta = (second[0] - first[0]) * Math.PI / 180;
	const longitudeDelta = (second[1] - first[1]) * Math.PI / 180;
	const latitudeOne = first[0] * Math.PI / 180;
	const latitudeTwo = second[0] * Math.PI / 180;
	const haversine = Math.sin(latitudeDelta / 2) ** 2 + Math.cos(latitudeOne) * Math.cos(latitudeTwo) * Math.sin(longitudeDelta / 2) ** 2;
	return earthRadiusKm * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function FitRoute({ points }) {
	const map = useMap();
	useEffect(() => {
		if (points.length > 1) map.fitBounds(points, { padding: [36, 36] });
	}, [map, points]);
	return null;
}

function RecenterMap({ center }) {
	const map = useMap();
	useEffect(() => {
		if (center) map.setView(center, map.getZoom(), { animate: true });
	}, [center, map]);
	return null;
}

function MapPanControls() {
	const map = useMap();
	const pan = (x, y) => map.panBy([x, y], { animate: true, duration: 0.25 });
	const controlStyle = { position: "absolute", right: 16, top: 16, zIndex: 1000, display: "grid", gridTemplateColumns: "repeat(3, 36px)", gridTemplateRows: "repeat(3, 36px)", gap: 4, padding: 5, background: "#fff", borderRadius: 10, boxShadow: "0 3px 15px #0003" };
	const buttonStyle = { width: 36, height: 36, border: 0, borderRadius: 7, background: "#faf9fd", color: "#17171d", fontSize: 22, lineHeight: 1, cursor: "pointer" };

	return <div className="map-pan-controls" style={controlStyle} aria-label="Map navigation"><button className="map-pan-button" type="button" style={{ ...buttonStyle, gridColumn: 2 }} aria-label="Pan up" onClick={() => pan(0, -180)}>↑</button><button className="map-pan-button" type="button" style={{ ...buttonStyle, gridColumn: 1, gridRow: 2 }} aria-label="Pan left" onClick={() => pan(-180, 0)}>←</button><button className="map-pan-button" type="button" style={{ ...buttonStyle, gridColumn: 3, gridRow: 2 }} aria-label="Pan right" onClick={() => pan(180, 0)}>→</button><button className="map-pan-button" type="button" style={{ ...buttonStyle, gridColumn: 2, gridRow: 3 }} aria-label="Pan down" onClick={() => pan(0, 180)}>↓</button></div>;
}

function MapClickHandler({ onMapClick }) {
	useMapEvents({ click: (event) => onMapClick?.([event.latlng.lat, event.latlng.lng]) });
	return null;
}

export default function Map({ pickup = [3.87, 11.51], destination = null, driver, onRouteInfo, onLocationChange, onLocationResolved, onMapClick, useCurrentLocation = true }) {
	const [currentLocation, setCurrentLocation] = useState(null);
	const [locationResolved, setLocationResolved] = useState(!useCurrentLocation);
	const [route, setRoute] = useState([]);
	const activePickup = currentLocation || pickup;
	const driverPoint = Array.isArray(driver) && driver.length === 2 && driver.every(Number.isFinite) ? driver : null;
	const pickupLatitude = activePickup?.[0];
	const pickupLongitude = activePickup?.[1];
	const destinationLatitude = destination?.[0];
	const destinationLongitude = destination?.[1];

	useEffect(() => {
		if (!useCurrentLocation || !navigator.geolocation) {
			onLocationResolved?.(true);
			return;
		}
		navigator.geolocation.getCurrentPosition(
			({ coords }) => {
				const location = [coords.latitude, coords.longitude];
				setCurrentLocation(location);
				setLocationResolved(true);
				onLocationResolved?.(true);
				onLocationChange?.(location);
			},
			() => {
				setLocationResolved(true);
				onLocationResolved?.(true);
			},
			{ enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
		);
	}, [useCurrentLocation]);

	useEffect(() => {
		let cancelled = false;
		if (!destination) {
			setRoute([]);
			onRouteInfo?.(null);
			return undefined;
		}
		if (useCurrentLocation && (!locationResolved || !currentLocation)) {
			setRoute([]);
			onRouteInfo?.(null);
			return undefined;
		}
		onRouteInfo?.(null);
		const coordinates = `${pickupLongitude},${pickupLatitude};${destinationLongitude},${destinationLatitude}`;
		const controller = new AbortController();
		fetch(`https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson&alternatives=true&continue_straight=false`, { signal: controller.signal })
			.then((response) => {
				if (!response.ok) throw new Error("Route lookup failed");
				return response.json();
			})
			.then((data) => {
				if (cancelled || !data.routes?.length) return;
				const selectedRoute = data.routes.reduce((shortestRoute, candidateRoute) => candidateRoute.distance < shortestRoute.distance ? candidateRoute : shortestRoute);
				const directDistanceKm = straightLineDistanceKm(activePickup, destination);
				const routedDistanceKm = selectedRoute.distance / 1000;
				if (routedDistanceKm > directDistanceKm * 2.5) {
					setRoute([activePickup, destination]);
					onRouteInfo?.({ distanceKm: Number(directDistanceKm.toFixed(1)), durationMin: Math.max(1, Math.ceil(directDistanceKm * 3)) });
					return;
				}
				setRoute(selectedRoute.geometry.coordinates.map(([longitude, latitude]) => [latitude, longitude]));
				onRouteInfo?.({ distanceKm: Number(routedDistanceKm.toFixed(1)), durationMin: Math.max(1, Math.ceil(selectedRoute.duration / 60)) });
			})
			.catch((error) => {
				if (cancelled || error.name === "AbortError") return;
				setRoute([]);
				onRouteInfo?.(null);
			});
		return () => { cancelled = true; controller.abort(); };
	}, [currentLocation, destination, destinationLatitude, destinationLongitude, locationResolved, onRouteInfo, pickupLatitude, pickupLongitude, useCurrentLocation]);

	const visiblePoints = route.length > 1 ? route : destination ? [activePickup, destination] : [activePickup];
	return <div className="map" style={{ height: "100%", width: "100%", zIndex: 0 }}><MapContainer center={activePickup || YAOUNDE} zoom={13} minZoom={2} maxZoom={20} scrollWheelZoom className="leaflet-map" style={{ height: "100%", width: "100%" }}><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.de/{z}/{x}/{y}.png" subdomains="abc"/><RecenterMap center={currentLocation}/><FitRoute points={visiblePoints}/><MapPanControls/><MapClickHandler onMapClick={onMapClick}/>{route.length > 1 && <Polyline positions={route} pathOptions={{ color: "#6737e8", weight: 5 }}/>}<CircleMarker center={activePickup} radius={10} pathOptions={{ color: "#fff", weight: 3, fillColor: "#36c879", fillOpacity: 1 }}><Popup>{currentLocation ? "Your current location" : "Selected address"}</Popup></CircleMarker>{destination && <CircleMarker center={destination} radius={9} pathOptions={{ color: "#fff", weight: 3, fillColor: "#ef5350", fillOpacity: 1 }}><Popup>Destination</Popup></CircleMarker>}{driverPoint && <CircleMarker center={driverPoint} radius={8} pathOptions={{ color: "#fff", weight: 3, fillColor: "#1d72f3", fillOpacity: 1 }}><Popup>Driver location</Popup></CircleMarker>}</MapContainer></div>;
}
