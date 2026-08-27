import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Layout from '../components/Layout';
import Addresses from './Addresses';
import ChangePasswordForm from '../components/ChangePasswordForm';
import { Bell, Mail, MapPin, Globe, Coins, ShieldCheck, FileText, Info, LogOut, Settings as SettingsIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Settings() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [dark, setDark] = useState(() => localStorage.getItem('rideflow_dark') === '1');
  const [notifications, setNotifications] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [locationAccess, setLocationAccess] = useState('While Using');

  useEffect(() => {
    document.body.classList.toggle('dark', dark);
    localStorage.setItem('rideflow_dark', dark ? '1' : '0');
  }, [dark]);

  if (new URLSearchParams(location.search).get('section') === 'addresses') return <Addresses />;
  if (new URLSearchParams(location.search).get('section') === 'password') return <Layout><div className="page"><h1>Change password</h1><ChangePasswordForm /></div></Layout>;

  const rows = [
    ...(user?.role === 'driver' ? [['Driver Profile', SettingsIcon, '/profile', null, null]] : []),
    ['Change Password', ShieldCheck, '/settings?section=password', null, null],
    ['Notifications', Bell, 'toggle', notifications, setNotifications],
    ['Email Notifications', Mail, 'toggle', emailNotifications, setEmailNotifications],
    ['Location Access', MapPin, 'While Using', null, null],
    ['Language', Globe, 'English', null, null],
    ['Currency', Coins, 'FCFA', null, null],
    ['Saved Addresses', MapPin, '/settings?section=addresses', null, null],
    ['Privacy Policy', ShieldCheck, '/privacy-policy', null, null],
    ['Terms & Conditions', FileText, '/terms', null, null],
    ['About RideFlow', Info, '/about', null, null],
  ];

  return (
    <Layout>
      <div className="page">
        <h1>Settings</h1>

        {rows.map(([label, IconComponent, value, enabled, setter]) => {
          const isLink = typeof value === 'string' && value.startsWith('/');

          return (
            <div className="settings-row" key={label}>
              <IconComponent size={18} />
              <span>{label}</span>

              {value === 'toggle' ? (
                <button
                  type="button"
                  onClick={() => setter((current) => !current)}
                  className={`switch ${enabled ? 'on' : ''}`}
                >
                  <span />
                </button>
              ) : isLink ? (
                <Link to={value} className="settings-link">Open</Link>
              ) : (
                <b>{value || '—'}</b>
              )}
            </div>
          );
        })}

        <div className="settings-row">
          <span>Dark Mode</span>
          <button type="button" onClick={() => setDark((current) => !current)} className={`switch ${dark ? 'on' : ''}`}>
            <span />
          </button>
        </div>

        <button type="button" className="menu-row logout" onClick={logout}>
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </div>
    </Layout>
  );
}
