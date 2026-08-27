import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import PhoneInput from "../components/PhoneInput";
export default function Register() {
  const [role, setRole] = useState("passenger");
  const [f, setF] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    licenseNumber: "",
    vehiclePlate: "",
    vehicleMake: "Toyota",
    vehicleModel: "Corolla",
    vehicleType: "basic",
    economyPerKm: "250",
    vipPerKm: "500",
    profilePicture: "",
    vehiclePhoto: "",
  });
  const [error, setError] = useState("");
  const { login } = useAuth();
  const nav = useNavigate();
  const readImage = (file, field) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError("Each image must be smaller than 5MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setF((current) => ({ ...current, [field]: reader.result }));
    reader.readAsDataURL(file);
  };
  const submit = async (e) => {
    e.preventDefault();
    try {
      const body = {
        ...f,
        role,
        driver:
          role === "driver"
            ? {
                licenseNumber: f.licenseNumber,
                vehiclePlate: f.vehiclePlate,
                vehicleMake: f.vehicleMake,
                vehicleModel: f.vehicleModel,
                vehicleType: f.vehicleType,
                economyPerKm: f.economyPerKm,
                vipPerKm: f.vipPerKm,
                profilePicture: f.profilePicture,
                vehiclePhoto: f.vehiclePhoto,
              }
            : undefined,
      };
      const { data } = await api.post("/auth/register", body);
      login(data.user, data.token);
      nav(role === "driver" && !data.user.driverApproved ? "/driver" : "/home");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    }
  };
  return (
    <div className="auth-page">
      <Link className="brand auth-brand" to="/">
        <img src="/images/rideflow%20logo.png" alt="RideFlow" style={{ height: 42, width: 'auto', objectFit: 'contain' }} />
      </Link>
      <div className="auth-card">
        <h1>Create account</h1>
        <p>Sign up to get started</p>
        <div className="role-toggle">
          <button
            className={role === "passenger" ? "active" : ""}
            onClick={() => setRole("passenger")}
          >
            Passenger
          </button>
          <button
            className={role === "driver" ? "active" : ""}
            onClick={() => setRole("driver")}
          >
            Driver
          </button>
        </div>
        <form onSubmit={submit} className="form">
          <Field
            label="Full Name"
            value={f.fullName}
            onChange={(v) => setF({ ...f, fullName: v })}
          />
          <Field
            label="Email"
            value={f.email}
            onChange={(v) => setF({ ...f, email: v })}
          />
          <label>Phone Number<PhoneInput value={f.phone} onChange={(phone) => setF({ ...f, phone })} /></label>
          {role === "driver" && (
            <>
              <Field
                label="License Number"
                value={f.licenseNumber}
                onChange={(v) => setF({ ...f, licenseNumber: v })}
                required
              />
              <Field
                label="Vehicle Plate"
                value={f.vehiclePlate}
                onChange={(v) => setF({ ...f, vehiclePlate: v })}
                required
              />
              <Field
                label="Economy Price per KM (FCFA)"
                type="number"
                min="0"
                value={f.economyPerKm}
                onChange={(v) => setF({ ...f, economyPerKm: v })}
                required
              />
              <Field
                label="VIP Price per KM (FCFA)"
                type="number"
                min="0"
                value={f.vipPerKm}
                onChange={(v) => setF({ ...f, vipPerKm: v })}
                required
              />
              <ImageField
                label="Profile Picture"
                onChange={(file) => readImage(file, "profilePicture")}
                required
              />
              <ImageField
                label="Car Picture"
                onChange={(file) => readImage(file, "vehiclePhoto")}
                required
              />
            </>
          )}
          <Field
            label="Password"
            type="password"
            value={f.password}
            onChange={(v) => setF({ ...f, password: v })}
          />
          <label className="check">
            <input type="checkbox" required /> I agree to the Terms & Conditions
          </label>
          {error && <div className="error">{error}</div>}
          <button className="btn primary full">Sign Up</button>
          <p className="center">
            Already have an account? <Link to="/login">Login</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
function Field({ label, value, onChange, type = "text", min, required = true }) {
  return (
    <div>
      <label>{label}</label>
      <input
        required={required}
        type={type}
        min={min}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function ImageField({ label, onChange, required = true }) {
  return (
    <div>
      <label>{label}</label>
      <input
        required={required}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => onChange(event.target.files?.[0])}
      />
    </div>
  );
}
