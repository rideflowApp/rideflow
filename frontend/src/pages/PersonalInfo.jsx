import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';

export default function PersonalInfo() {
  const { user, login } = useAuth();
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    city: user?.city || 'Yaoundé',
    language: user?.language || 'English',
    profilePicture: user?.profilePicture || '',
  });

  useEffect(() => {
    if (!user) return;
    setForm({
      fullName: user.fullName || '',
      email: user.email || '',
      phone: user.phone || '',
      city: user.city || 'Yaoundé',
      language: user.language || 'English',
      profilePicture: user.profilePicture || '',
    });
  }, [user]);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const readImage = (file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert('Image must be smaller than 5MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => updateField('profilePicture', reader.result);
    reader.readAsDataURL(file);
  };

  const save = async (event) => {
    event.preventDefault();
    try {
      const { data } = await api.put('/auth/profile', form);
      const token = localStorage.getItem('rideflow_token');
      login(data.user, token);
      alert('Your profile was updated.');
    } catch (error) {
      alert(error.response?.data?.message || 'Could not update your profile.');
    }
  };

  return (
    <Layout>
      <div className="page">
        <Navbar title="Personal Info" />

        <form className="form" onSubmit={save}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8 }}>
            <div className="avatar large" style={{ overflow: 'hidden', display: 'grid', placeItems: 'center', width: 64, height: 64 }}>
              {form.profilePicture ? (
                <img
                  src={form.profilePicture}
                  alt="Profile preview"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                (form.fullName || 'J').charAt(0).toUpperCase()
              )}
            </div>

            <label style={{ flex: 1, cursor: 'pointer' }}>
              <span style={{ display: 'block', marginBottom: 6 }}>Profile picture</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => readImage(event.target.files?.[0])}
              />
            </label>
          </div>

          <div>
            <label>Full name</label>
            <input
              value={form.fullName}
              onChange={(event) => updateField('fullName', event.target.value)}
            />
          </div>

          <div>
            <label>Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(event) => updateField('email', event.target.value)}
            />
          </div>

          <div>
            <label>Phone</label>
            <input
              value={form.phone}
              onChange={(event) => updateField('phone', event.target.value)}
            />
          </div>

          <div>
            <label>City</label>
            <input
              value={form.city}
              onChange={(event) => updateField('city', event.target.value)}
            />
          </div>

          <div>
            <label>Preferred language</label>
            <select
              value={form.language}
              onChange={(event) => updateField('language', event.target.value)}
            >
              <option value="English">English</option>
              <option value="French">French</option>
              <option value="Pidgin">Pidgin</option>
            </select>
          </div>

          <button className="btn primary full" type="submit">
            Save changes
          </button>
        </form>
      </div>
    </Layout>
  );
}
