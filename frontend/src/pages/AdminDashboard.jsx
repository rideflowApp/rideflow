import { useEffect, useMemo, useState } from 'react';
import Layout from '../components/Layout';
import api from '../lib/api';
import {
  Users,
  UserCog,
  WalletCards,
  Star,
  Route,
  ShieldCheck,
  LayoutGrid,
  CheckCircle,
  Ban,
  ClipboardList,
  LogOut,
  Eye,
  X,
  KeyRound,
} from 'lucide-react';

const currency = (value) => `FCFA ${Number(value || 0).toLocaleString()}`;

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalDrivers: 0,
    totalTrips: 0,
    activeTrips: 0,
    totalRevenue: 0,
    averageRating: 0,
  });
  const [users, setUsers] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [trips, setTrips] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [passwordUser, setPasswordUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const [statsRes, usersRes, driversRes, tripsRes, withdrawalsRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users'),
        api.get('/admin/drivers'),
        api.get('/admin/trips'),
        api.get('/admin/withdrawals'),
      ]);

      setStats(statsRes.data.stats || {});
      setUsers(usersRes.data.users || []);
      setDrivers(driversRes.data.drivers || []);
      setTrips(tripsRes.data.trips || []);
      setWithdrawals(withdrawalsRes.data.withdrawals || []);
    } catch (error) {
      console.error('Failed to load admin dashboard', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const cards = useMemo(
    () => [
      ['Total Users', String(stats.totalUsers), Users],
      ['Total Drivers', String(stats.totalDrivers), UserCog],
      ['Active Trips', String(stats.activeTrips), Route],
      ['Revenue', currency(stats.totalRevenue), WalletCards],
      ['Average Rating', String(stats.averageRating || 0), Star],
    ],
    [stats]
  );

  const handleVerifyDriver = async (driverId) => {
    try {
      await api.patch(`/admin/drivers/${driverId}/verify`);
      setSelectedDriver(null);
      await loadDashboard();
    } catch (error) {
      console.error('Failed to verify driver', error);
    }
  };

  const handleApproveDriverChanges = async (driverId) => {
    try {
      await api.patch(`/admin/drivers/${driverId}/approve-changes`);
      setSelectedDriver(null);
      await loadDashboard();
    } catch (error) {
      console.error('Failed to approve driver changes', error);
    }
  };

  const handleRejectDriverChanges = async (driverId) => {
    try {
      await api.patch(`/admin/drivers/${driverId}/reject-changes`);
      setSelectedDriver(null);
      await loadDashboard();
    } catch (error) {
      console.error('Failed to reject driver changes', error);
    }
  };

  const handleDeactivateUser = async (userId) => {
    try {
      await api.patch(`/admin/users/${userId}/deactivate`);
      await loadDashboard();
    } catch (error) {
      console.error('Failed to deactivate user', error);
    }
  };

  const handleActivateUser = async (userId) => {
    try {
      await api.patch(`/admin/users/${userId}/activate`);
      await loadDashboard();
    } catch (error) {
      console.error('Failed to activate user', error);
    }
  };

  const handleDeleteUser = async (userId) => {
    try {
      await api.delete(`/admin/users/${userId}`);
      await loadDashboard();
    } catch (error) {
      console.error('Failed to delete user', error);
    }
  };

  const handleReviewWithdrawal = async (withdrawalId, status) => {
    try {
      await api.patch(`/admin/withdrawals/${withdrawalId}`, { status });
      await loadDashboard();
    } catch (error) {
      console.error(`Failed to ${status} withdrawal`, error);
    }
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();
    setPasswordError('');
    setPasswordMessage('');
    try {
      const { data } = await api.patch(`/admin/users/${passwordUser._id}/password`, { password: newPassword });
      setPasswordMessage(data.message);
      setNewPassword('');
    } catch (error) {
      setPasswordError(error.response?.data?.message || 'Could not change password');
    }
  };

  const sidebarItems = [
    { key: 'overview', label: 'Overview', icon: LayoutGrid },
    { key: 'users', label: 'Users', icon: Users },
    { key: 'drivers', label: 'Drivers', icon: UserCog },
    { key: 'trips', label: 'Trips', icon: ClipboardList },
    { key: 'withdrawals', label: 'Withdrawals', icon: WalletCards },
  ];

  return (
    <Layout>
      <div className="page admin-dashboard" style={{ maxWidth: 1400, display: 'grid', gap: 20, gridTemplateColumns: '260px minmax(0, 1fr)', alignItems: 'start' }}>
        <aside style={{ background: '#1e1532', color: '#fff', borderRadius: 24, padding: 18, minHeight: 720, boxShadow: '0 18px 40px rgba(24, 12, 48, 0.12)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
            <div style={{ width: 38, height: 38, borderRadius: 12, background: 'linear-gradient(135deg, #7c4dff, #6737e8)', display: 'grid', placeItems: 'center', fontWeight: 700 }}>R</div>
            <div>
              <div style={{ fontWeight: 700 }}>RideFlow</div>
              <small style={{ color: '#d8d0f5' }}>Admin</small>
            </div>
          </div>

          <nav style={{ display: 'grid', gap: 8 }}>
            {sidebarItems.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  border: 'none',
                  borderRadius: 12,
                  background: activeTab === key ? 'rgba(124, 77, 255, 0.18)' : 'transparent',
                  color: '#fff',
                  padding: '12px 14px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                <Icon size={18} />
                {label}
              </button>
            ))}
          </nav>

          <div style={{ marginTop: 36, paddingTop: 24, borderTop: '1px solid rgba(255,255,255,0.12)' }}>
            <button type="button" style={{ display: 'flex', alignItems: 'center', gap: 10, border: 'none', background: 'transparent', color: '#fff', padding: 0, cursor: 'pointer' }}>
              <LogOut size={17} />
              Logout
            </button>
          </div>
        </aside>

        <main style={{ display: 'grid', gap: 20 }}>
          <div style={{ background: '#fff', border: '1px solid #ece7f8', borderRadius: 24, padding: 24 }}>
            <div className="admin-heading" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 20 }}>
              <div>
                <small style={{ color: '#6737e8', textTransform: 'uppercase', letterSpacing: '0.12em', fontWeight: 700 }}>Operations overview</small>
                <h1 style={{ margin: '8px 0 0' }}>Admin Dashboard</h1>
              </div>
              <span style={{ background: '#eafaf1', color: '#167a47', fontWeight: 700, borderRadius: 999, padding: '8px 14px' }}>Live</span>
            </div>

            {loading ? (
              <p className="muted">Loading dashboard...</p>
            ) : (
              <>
                {activeTab === 'overview' && (
                  <>
                    <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 16 }}>
                      {cards.map(([label, value, Icon]) => (
                        <div className="stat-card" key={label} style={{ background: '#faf8ff', border: '1px solid #ece7f8', borderRadius: 18, padding: 18 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                            <small style={{ color: '#7d7c88' }}>{label}</small>
                            <Icon size={18} color="#6737e8" />
                          </div>
                          <h2 style={{ margin: 0 }}>{value}</h2>
                        </div>
                      ))}
                    </div>

                    <div style={{ display: 'grid', gap: 18, marginTop: 20 }}>
                      <section className="activity-panel" style={{ background: '#fff', border: '1px solid #ece7f8', borderRadius: 18, padding: 20 }}>
                        <div className="section-heading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                          <h3 style={{ margin: 0 }}>Recent Trips</h3>
                          <span className="muted">{trips.length} total</span>
                        </div>

                        {trips.slice(0, 5).map((trip) => (
                          <div key={trip._id} style={{ display: 'flex', justifyContent: 'space-between', gap: 14, padding: '12px 0', borderBottom: '1px solid #f0edf7' }}>
                            <div>
                              <strong>{trip.passengerId?.fullName || 'Passenger'}</strong>
                              <div className="muted" style={{ fontSize: 12 }}>{trip.driverId?.fullName || 'Driver'} • {trip.status}</div>
                            </div>
                            <strong>{currency(trip.fareAmount || 0)}</strong>
                          </div>
                        ))}
                      </section>
                    </div>
                  </>
                )}

                {activeTab === 'users' && (
                  <section style={{ background: '#fff', border: '1px solid #ece7f8', borderRadius: 18, padding: 20 }}>
                    <div className="section-heading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <h3 style={{ margin: 0 }}>User Information</h3>
                      <span className="muted">{users.length} users</span>
                    </div>

                    <div className="admin-table-scroll" style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                          <tr style={{ textAlign: 'left', color: '#7d7c88' }}>
                            <th style={{ padding: '10px 8px' }}>Name</th>
                            <th style={{ padding: '10px 8px' }}>Email</th>
                            <th style={{ padding: '10px 8px' }}>Role</th>
                            <th style={{ padding: '10px 8px' }}>Status</th>
                            <th style={{ padding: '10px 8px' }}>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {users.map((user) => (
                            <tr key={user._id} style={{ borderTop: '1px solid #f0edf7' }}>
                              <td style={{ padding: '12px 8px' }}>{user.fullName}</td>
                              <td style={{ padding: '12px 8px' }}>{user.email}</td>
                              <td style={{ padding: '12px 8px' }}>{user.role}</td>
                              <td style={{ padding: '12px 8px' }}>
                                <span style={{ background: user.isActive ? '#eafaf1' : '#fff1f1', color: user.isActive ? '#167a47' : '#c63838', borderRadius: 999, padding: '6px 10px', fontSize: 12, fontWeight: 700 }}>
                                  {user.isActive ? 'Active' : 'Inactive'}
                                </span>
                              </td>
                              <td style={{ padding: '12px 8px' }}>
                                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                  {user.isActive ? (
                                    <button type="button" onClick={() => handleDeactivateUser(user._id)} style={{ border: '1px solid #f3d5d5', background: '#fff4f4', color: '#d94b4b', borderRadius: 10, padding: '8px 10px', cursor: 'pointer' }}>
                                      <Ban size={14} />
                                    </button>
                                  ) : (
                                    <button type="button" onClick={() => handleActivateUser(user._id)} style={{ border: '1px solid #dfeee8', background: '#edfdf5', color: '#167a47', borderRadius: 10, padding: '8px 10px', cursor: 'pointer' }}>
                                      <CheckCircle size={14} />
                                    </button>
                                  )}
                                  <button type="button" onClick={() => handleDeleteUser(user._id)} style={{ border: '1px solid #ebe7f8', background: '#f8f5ff', color: '#6737e8', borderRadius: 10, padding: '8px 10px', cursor: 'pointer' }}>
                                    Delete
                                  </button>
                                  <button type="button" onClick={() => { setPasswordUser(user); setNewPassword(''); setPasswordError(''); setPasswordMessage(''); }} style={{ border: '1px solid #e5eee9', background: '#f2fbf6', color: '#167a47', borderRadius: 10, padding: '8px 10px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                    <KeyRound size={14} />
                                    Change password
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}

                {activeTab === 'drivers' && (
                  <section style={{ background: '#fff', border: '1px solid #ece7f8', borderRadius: 18, padding: 20 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <h3 style={{ margin: 0 }}>Driver Management</h3>
                      <span className="muted">{drivers.length} drivers</span>
                    </div>

                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                          <tr style={{ textAlign: 'left', color: '#7d7c88' }}>
                            <th style={{ padding: '10px 8px' }}>Driver</th>
                            <th style={{ padding: '10px 8px' }}>Vehicle</th>
                            <th style={{ padding: '10px 8px' }}>Pricing</th>
                            <th style={{ padding: '10px 8px' }}>Verification</th>
                            <th style={{ padding: '10px 8px' }}>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {drivers.map((driver) => (
                            <tr key={driver._id} style={{ borderTop: '1px solid #f0edf7' }}>
                              <td style={{ padding: '12px 8px' }}>
                                <div style={{ fontWeight: 700 }}>{driver.userId?.fullName || 'Driver'}</div>
                                <small style={{ color: '#7d7c88' }}>{driver.userId?.email || 'No email'}</small>
                              </td>
                              <td style={{ padding: '12px 8px' }}>
                                {driver.vehicle?.make || 'Unknown'} {driver.vehicle?.model || ''}
                                <div style={{ color: '#7d7c88', fontSize: 12 }}>{driver.vehicle?.plate || 'No plate'}</div>
                              </td>
                              <td style={{ padding: '12px 8px' }}>
                                {currency(driver.pricing?.economyPerKm || 0)}/km
                                <div style={{ color: '#7d7c88', fontSize: 12 }}>{currency(driver.pricing?.vipPerKm || 0)}/km VIP</div>
                              </td>
                              <td style={{ padding: '12px 8px' }}>
                                <span style={{ background: driver.profileChangeStatus === 'pending' ? '#f4edff' : driver.isVerified ? '#eafaf1' : '#fff5e9', color: driver.profileChangeStatus === 'pending' ? '#6737e8' : driver.isVerified ? '#167a47' : '#a76513', borderRadius: 999, padding: '6px 10px', fontSize: 12, fontWeight: 700 }}>
                                  {driver.profileChangeStatus === 'pending' ? 'Changes pending' : driver.isVerified ? 'Approved' : 'Pending approval'}
                                </span>
                              </td>
                              <td style={{ padding: '12px 8px' }}>
                                <button type="button" onClick={() => setSelectedDriver(driver)} style={{ border: '1px solid #e5def8', background: '#faf8ff', color: '#6737e8', borderRadius: 10, padding: '8px 10px', cursor: 'pointer', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                  <Eye size={14} />
                                  {driver.profileChangeStatus === 'pending' ? 'Review changes' : 'View details'}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}

                {activeTab === 'withdrawals' && (
                  <section style={{ background: '#fff', border: '1px solid #ece7f8', borderRadius: 18, padding: 20 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <h3 style={{ margin: 0 }}>Withdrawal Requests</h3>
                      <span className="muted">{withdrawals.filter((withdrawal) => withdrawal.status === 'pending').length} pending</span>
                    </div>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead><tr style={{ textAlign: 'left', color: '#7d7c88' }}><th style={{ padding: '10px 8px' }}>Driver</th><th style={{ padding: '10px 8px' }}>Amount</th><th style={{ padding: '10px 8px' }}>Requested</th><th style={{ padding: '10px 8px' }}>Status</th><th style={{ padding: '10px 8px' }}>Action</th></tr></thead>
                        <tbody>{withdrawals.map((withdrawal) => <tr key={withdrawal._id} style={{ borderTop: '1px solid #f0edf7' }}><td style={{ padding: '12px 8px' }}>{withdrawal.driverId?.fullName || 'Driver'}<div className="muted">{withdrawal.driverId?.email || ''}</div></td><td style={{ padding: '12px 8px', fontWeight: 700 }}>{currency(withdrawal.amount)}</td><td style={{ padding: '12px 8px' }}>{new Date(withdrawal.createdAt).toLocaleString()}</td><td style={{ padding: '12px 8px' }}><span className={`status ${withdrawal.status === 'approved' ? 'success' : withdrawal.status === 'rejected' ? 'danger' : ''}`}>{withdrawal.status}</span></td><td style={{ padding: '12px 8px' }}>{withdrawal.status === 'pending' && <div style={{ display: 'flex', gap: 8 }}><button type="button" className="btn secondary" onClick={() => handleReviewWithdrawal(withdrawal._id, 'rejected')}>Reject</button><button type="button" className="btn primary" onClick={() => handleReviewWithdrawal(withdrawal._id, 'approved')}>Approve</button></div>}</td></tr>)}</tbody>
                      </table>
                    </div>
                  </section>
                )}

                {activeTab === 'trips' && (
                  <section style={{ background: '#fff', border: '1px solid #ece7f8', borderRadius: 18, padding: 20 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <h3 style={{ margin: 0 }}>Trip Records</h3>
                      <span className="muted">{trips.length} trips</span>
                    </div>

                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                          <tr style={{ textAlign: 'left', color: '#7d7c88' }}>
                            <th style={{ padding: '10px 8px' }}>Passenger</th>
                            <th style={{ padding: '10px 8px' }}>Driver</th>
                            <th style={{ padding: '10px 8px' }}>Status</th>
                            <th style={{ padding: '10px 8px' }}>Fare</th>
                          </tr>
                        </thead>
                        <tbody>
                          {trips.map((trip) => (
                            <tr key={trip._id} style={{ borderTop: '1px solid #f0edf7' }}>
                              <td style={{ padding: '12px 8px' }}>{trip.passengerId?.fullName || 'Passenger'}</td>
                              <td style={{ padding: '12px 8px' }}>{trip.driverId?.fullName || 'Driver'}</td>
                              <td style={{ padding: '12px 8px' }}>{trip.status}</td>
                              <td style={{ padding: '12px 8px' }}>{currency(trip.fareAmount || 0)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}
              </>
            )}
          </div>
        </main>
      </div>
      {selectedDriver && (
        <div role="dialog" aria-modal="true" aria-label="Driver details" onClick={() => setSelectedDriver(null)} style={{ position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(20, 12, 36, 0.58)', display: 'grid', placeItems: 'center', padding: 20 }}>
          <section onClick={(event) => event.stopPropagation()} style={{ width: 'min(760px, 100%)', maxHeight: '90vh', overflowY: 'auto', background: '#fff', borderRadius: 22, padding: 24, boxShadow: '0 24px 80px rgba(20, 12, 36, 0.28)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: 20 }}>
              <div>
                <small style={{ color: '#6737e8', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700 }}>Driver review</small>
                <h2 style={{ margin: '6px 0 4px' }}>{selectedDriver.userId?.fullName || 'Driver details'}</h2>
                <span className="muted">Review all submitted information before approval.</span>
              </div>
              <button type="button" onClick={() => setSelectedDriver(null)} aria-label="Close driver details" style={{ border: '1px solid #ece7f8', background: '#fff', color: '#5f596c', borderRadius: 10, padding: 8, cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            {selectedDriver.profileChangeStatus === 'pending' && selectedDriver.pendingProfile && (
              <div style={{ background: '#fff8e8', border: '1px solid #f2dfb7', borderRadius: 14, padding: 16, marginBottom: 20 }}>
                <h3 style={{ margin: '0 0 6px', color: '#8b5c16' }}>Pending changes</h3>
                <p style={{ margin: '0 0 14px', color: '#94621a' }}>These submitted values are not visible to customers until you approve them.</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                  <div><strong>Name</strong><div>{selectedDriver.pendingProfile.user?.fullName || 'Not provided'}</div></div>
                  <div><strong>Phone</strong><div>{selectedDriver.pendingProfile.user?.phone || 'Not provided'}</div></div>
                  <div><strong>License</strong><div>{selectedDriver.pendingProfile.licenseNumber || 'Not provided'}</div></div>
                  <div><strong>License expiry</strong><div>{selectedDriver.pendingProfile.licenseExpiry ? new Date(selectedDriver.pendingProfile.licenseExpiry).toLocaleDateString() : 'Not provided'}</div></div>
                  <div><strong>Vehicle</strong><div>{selectedDriver.pendingProfile.vehicle?.make || 'Not provided'} {selectedDriver.pendingProfile.vehicle?.model || ''}</div></div>
                  <div><strong>Plate</strong><div>{selectedDriver.pendingProfile.vehicle?.plate || 'Not provided'}</div></div>
                  <div><strong>Year / color</strong><div>{selectedDriver.pendingProfile.vehicle?.year || 'Not provided'} / {selectedDriver.pendingProfile.vehicle?.color || 'Not provided'}</div></div>
                  <div><strong>Type / seats</strong><div>{selectedDriver.pendingProfile.vehicle?.type || 'Not provided'} / {selectedDriver.pendingProfile.vehicle?.seats || 'Not provided'}</div></div>
                  <div><strong>Pricing</strong><div>{currency(selectedDriver.pendingProfile.pricing?.economyPerKm)}/km economy, {currency(selectedDriver.pendingProfile.pricing?.vipPerKm)}/km VIP</div></div>
                  <div><strong>Documents</strong><div>{['licensePhoto', 'vehiclePhoto', 'insuranceDocument'].filter((key) => selectedDriver.pendingProfile.documents?.[key]).length}/3 uploaded</div></div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginTop: 16 }}>
                  {[
                    ['Profile picture', selectedDriver.pendingProfile.user?.profilePicture],
                    ['License photo', selectedDriver.pendingProfile.documents?.licensePhoto],
                    ['Vehicle photo', selectedDriver.pendingProfile.documents?.vehiclePhoto],
                    ['Insurance document', selectedDriver.pendingProfile.documents?.insuranceDocument]
                  ].map(([label, source]) => <div key={label} style={{ border: '1px solid #f2dfb7', borderRadius: 12, padding: 10, background: '#fff' }}><strong>{label}</strong>{source ? <img src={source} alt={label} style={{ display: 'block', width: '100%', height: 150, objectFit: 'contain', borderRadius: 8, marginTop: 8, background: '#f8f6fb' }} /> : <div className="muted" style={{ marginTop: 8 }}>Not provided</div>}</div>)}
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gap: 18 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                <div><strong>Full name</strong><div className="muted">{selectedDriver.userId?.fullName || 'Not provided'}</div></div>
                <div><strong>Email</strong><div className="muted">{selectedDriver.userId?.email || 'Not provided'}</div></div>
                <div><strong>Phone</strong><div className="muted">{selectedDriver.userId?.phone || 'Not provided'}</div></div>
                <div><strong>Average rating</strong><div className="muted">{selectedDriver.userId?.averageRating || 0}</div></div>
              </div>

              <div style={{ borderTop: '1px solid #f0edf7', paddingTop: 16 }}>
                <h3 style={{ margin: '0 0 12px' }}>License</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                  <div><strong>License number</strong><div className="muted">{selectedDriver.licenseNumber || 'Not provided'}</div></div>
                  <div><strong>License expiry</strong><div className="muted">{selectedDriver.licenseExpiry ? new Date(selectedDriver.licenseExpiry).toLocaleDateString() : 'Not provided'}</div></div>
                </div>
              </div>

              <div style={{ borderTop: '1px solid #f0edf7', paddingTop: 16 }}>
                <h3 style={{ margin: '0 0 12px' }}>Vehicle and pricing</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
                  <div><strong>Make / model</strong><div className="muted">{selectedDriver.vehicle?.make || 'Not provided'} {selectedDriver.vehicle?.model || ''}</div></div>
                  <div><strong>Plate</strong><div className="muted">{selectedDriver.vehicle?.plate || 'Not provided'}</div></div>
                  <div><strong>Year / color</strong><div className="muted">{selectedDriver.vehicle?.year || 'Not provided'} / {selectedDriver.vehicle?.color || 'Not provided'}</div></div>
                  <div><strong>Type / seats</strong><div className="muted">{selectedDriver.vehicle?.type || 'Not provided'} / {selectedDriver.vehicle?.seats || 'Not provided'}</div></div>
                  <div><strong>Economy price per km</strong><div className="muted">{currency(selectedDriver.pricing?.economyPerKm)}/km</div></div>
                  <div><strong>VIP price per km</strong><div className="muted">{currency(selectedDriver.pricing?.vipPerKm)}/km</div></div>
                </div>
              </div>

              <div style={{ borderTop: '1px solid #f0edf7', paddingTop: 16 }}>
                <h3 style={{ margin: '0 0 12px' }}>Documents and activity</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
                  <div><strong>License photo</strong><div className="muted">{selectedDriver.documents?.licensePhoto ? 'Uploaded' : 'Not provided'}</div></div>
                  <div><strong>Vehicle photo</strong><div className="muted">{selectedDriver.documents?.vehiclePhoto ? 'Uploaded' : 'Not provided'}</div></div>
                  <div><strong>Insurance document</strong><div className="muted">{selectedDriver.documents?.insuranceDocument ? 'Uploaded' : 'Not provided'}</div></div>
                  <div><strong>Online status</strong><div className="muted">{selectedDriver.isOnline ? 'Online' : 'Offline'}</div></div>
                  <div><strong>Total trips</strong><div className="muted">{selectedDriver.totalTrips || 0}</div></div>
                  <div><strong>Acceptance / cancellation</strong><div className="muted">{selectedDriver.acceptanceRate ?? 0}% / {selectedDriver.cancellationRate ?? 0}%</div></div>
                </div>
              </div>

              <div style={{ borderTop: '1px solid #f0edf7', paddingTop: 16 }}>
                <h3 style={{ margin: '0 0 12px' }}>Submitted images</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
                  {[['License', selectedDriver.documents?.licensePhoto], ['Vehicle', selectedDriver.documents?.vehiclePhoto], ['Insurance', selectedDriver.documents?.insuranceDocument]].map(([label, source]) => (
                    <div key={label} style={{ border: '1px solid #ece7f8', borderRadius: 14, padding: 10 }}>
                      <strong>{label}</strong>
                      {source ? <img src={source} alt={`${label} document`} style={{ display: 'block', width: '100%', height: 130, objectFit: 'cover', borderRadius: 10, marginTop: 8 }} /> : <div className="muted" style={{ marginTop: 8 }}>Not provided</div>}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 24 }}>
              <button type="button" onClick={() => setSelectedDriver(null)} style={{ border: '1px solid #e5def8', background: '#fff', color: '#6737e8', borderRadius: 10, padding: '10px 14px', cursor: 'pointer', fontWeight: 700 }}>Close</button>
              {selectedDriver.profileChangeStatus === 'pending' ? (
                <>
                  <button type="button" onClick={() => handleRejectDriverChanges(selectedDriver._id)} style={{ border: '1px solid #f3d5d5', background: '#fff4f4', color: '#c63838', borderRadius: 10, padding: '10px 14px', cursor: 'pointer', fontWeight: 700 }}>Reject changes</button>
                  <button type="button" onClick={() => handleApproveDriverChanges(selectedDriver._id)} style={{ border: 'none', background: '#eafaf1', color: '#167a47', borderRadius: 10, padding: '10px 14px', cursor: 'pointer', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 7 }}><CheckCircle size={15} /> Approve changes</button>
                </>
              ) : !selectedDriver.isVerified && <button type="button" onClick={() => handleVerifyDriver(selectedDriver._id)} style={{ border: 'none', background: '#eafaf1', color: '#167a47', borderRadius: 10, padding: '10px 14px', cursor: 'pointer', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 7 }}><CheckCircle size={15} /> Approve driver</button>}
            </div>
          </section>
        </div>
      )}
      {passwordUser && (
        <div role="dialog" aria-modal="true" aria-label="Change user password" onClick={() => setPasswordUser(null)} style={{ position: 'fixed', inset: 0, zIndex: 3100, background: 'rgba(20, 12, 36, 0.58)', display: 'grid', placeItems: 'center', padding: 20 }}>
          <form onSubmit={handleChangePassword} onClick={(event) => event.stopPropagation()} style={{ width: 'min(430px, 100%)', background: '#fff', borderRadius: 18, padding: 24, boxShadow: '0 24px 80px rgba(20, 12, 36, 0.28)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
              <div>
                <small style={{ color: '#6737e8', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700 }}>Admin action</small>
                <h2 style={{ margin: '6px 0 4px' }}>Change password</h2>
                <p className="muted" style={{ margin: 0 }}>{passwordUser.fullName} · {passwordUser.email}</p>
              </div>
              <button type="button" onClick={() => setPasswordUser(null)} aria-label="Close change password dialog" style={{ border: '1px solid #ece7f8', background: '#fff', color: '#5f596c', borderRadius: 10, padding: 8, cursor: 'pointer' }}><X size={18} /></button>
            </div>
            <label htmlFor="new-password" style={{ marginTop: 20 }}>New password</label>
            <input id="new-password" type="password" minLength={6} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="At least 6 characters" required autoFocus />
            {passwordError && <p className="error" role="alert">{passwordError}</p>}
            {passwordMessage && <p className="status success" role="status">{passwordMessage}</p>}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
              <button type="button" className="btn secondary" onClick={() => setPasswordUser(null)}>Cancel</button>
              <button type="submit" className="btn primary">Update password</button>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}
