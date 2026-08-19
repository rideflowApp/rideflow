import Layout from '../components/Layout';
import { UserRound, WalletCards, MapPin, Users, Settings, HelpCircle, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import DriverProfile from './DriverProfile';

export default function Profile() {
  const { user, logout } = useAuth();

  if (user?.role === 'driver') return <DriverProfile />;

  const items = [
    ['Personal Info', UserRound, '/personal-info'],
    ['Payment Methods', WalletCards, '/payment-methods'],
    ['Addresses', MapPin, '/settings?section=addresses'],
    ['Invite Friends', Users, '/invite'],
    ['Settings', Settings, '/settings'],
    ['Help & Support', HelpCircle, '/help'],
  ];

  const profileInitial = (user?.fullName || 'J').charAt(0).toUpperCase();

  return (
    <Layout>
      <div className="page profile-page">
        <div className="profile-head profile-summary">
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <div className="avatar large" style={{ overflow: 'hidden', display: 'grid', placeItems: 'center' }}>
              {user?.profilePicture ? (
                <img
                  src={user.profilePicture}
                  alt={user.fullName || 'Profile'}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                profileInitial
              )}
            </div>

            <Link
              to="/personal-info"
              aria-label="Edit profile picture"
              style={{
                position: 'absolute',
                right: -4,
                bottom: -4,
                width: 28,
                height: 28,
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                background: '#6737e8',
                color: '#fff',
                border: '2px solid #fff',
                boxShadow: '0 8px 18px rgba(103,55,232,0.25)',
                fontSize: 12,
              }}
            >
              📷
            </Link>
          </div>
          <div>
            <h2>{user?.fullName || 'John Doe'}</h2>
            <p>{user?.phone || '+237 6 54 36 78'}</p>
          </div>
        </div>

        {items.map(([label, I, to]) => (
          <Link className="menu-row" to={to} key={label}>
            <I size={19} />
            <span>{label}</span>
            <b>›</b>
          </Link>
        ))}

        <button className="menu-row logout" onClick={logout} type="button">
          <LogOut size={19} />
          <span>Logout</span>
        </button>
      </div>
    </Layout>
  );
}
