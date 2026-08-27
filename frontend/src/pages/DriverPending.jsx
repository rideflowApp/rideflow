import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function DriverPending() {
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const signOut = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="auth-page">
      <div className="auth-card center-card">
        <div className="verify-icon" aria-hidden="true">!</div>
        <h1>Account under review</h1>
        <p>
          Thanks for signing up, {user?.fullName || "driver"}. Your driver account will be reviewed by an admin.
        </p>
        <p>Stay tuned. We will let you know when your account is approved.</p>
        <button type="button" className="btn secondary full" onClick={signOut}>Sign out</button>
      </div>
    </div>
  );
}