import { useState } from 'react';
import api from '../lib/api';

export default function ChangePasswordForm() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');
    if (form.newPassword !== form.confirmPassword) {
      setError('New passwords do not match');
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.patch('/auth/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      setMessage(data.message);
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not change password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="form" style={{ background: '#fff', border: '1px solid #ece7f8', borderRadius: 18, padding: 20, marginTop: 20 }}>
      <h2 style={{ margin: 0 }}>Change password</h2>
      <p className="muted" style={{ margin: 0 }}>Enter your current password before choosing a new one.</p>
      <label>Current password<input type="password" value={form.currentPassword} onChange={(event) => setForm({ ...form, currentPassword: event.target.value })} required autoComplete="current-password" /></label>
      <label>New password<input type="password" minLength={6} value={form.newPassword} onChange={(event) => setForm({ ...form, newPassword: event.target.value })} required autoComplete="new-password" /></label>
      <label>Confirm new password<input type="password" minLength={6} value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} required autoComplete="new-password" /></label>
      {error && <div className="error" role="alert">{error}</div>}
      {message && <div className="status success" role="status">{message}</div>}
      <button type="submit" className="btn primary full" disabled={saving}>{saving ? 'Updating...' : 'Update password'}</button>
    </form>
  );
}