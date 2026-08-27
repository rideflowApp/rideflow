import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import api from '../lib/api';
import { Pencil } from 'lucide-react';
import PhoneInput from '../components/PhoneInput';

const emptyForm = {
  fullName: '',
  phone: '',
  profilePicture: '',
  licenseNumber: '',
  licenseExpiry: '',
  vehicle: { plate: '', make: '', model: '', year: '', color: '', type: 'basic', seats: 4 },
  pricing: { economyPerKm: '', vipPerKm: '' },
  documents: { licensePhoto: '', vehiclePhoto: '', insuranceDocument: '' },
};

export default function DriverProfile() {
  const [form, setForm] = useState(emptyForm);
  const [status, setStatus] = useState('');
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    api.get('/drivers/profile')
      .then(({ data }) => {
        const driver = data.driver;
        const source = driver.pendingProfile || driver;
        setForm({
          fullName: source.user?.fullName || driver.userId?.fullName || '',
          phone: source.user?.phone || driver.userId?.phone || '',
          profilePicture: source.user?.profilePicture || driver.userId?.profilePicture || '',
          licenseNumber: source.licenseNumber || '',
          licenseExpiry: source.licenseExpiry ? source.licenseExpiry.slice(0, 10) : '',
          vehicle: { ...emptyForm.vehicle, ...(source.vehicle || {}) },
          pricing: { ...emptyForm.pricing, ...(source.pricing || {}) },
          documents: { ...emptyForm.documents, ...(source.documents || {}) },
        });
        if (driver.profileChangeStatus === 'pending') setStatus('Your latest changes are waiting for admin approval.');
        if (driver.profileChangeStatus === 'rejected') setStatus('Your previous changes were rejected. You can update and resubmit them.');
      })
      .catch(() => setError('Could not load your driver profile.'))
      .finally(() => setLoading(false));
  }, []);

  const update = (section, field, value) => {
    if (!section) setForm((current) => ({ ...current, [field]: value }));
    else setForm((current) => ({ ...current, [section]: { ...current[section], [field]: value } }));
  };

  const readImage = (section, field, file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Each image must be smaller than 5MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => update(section, field, reader.result);
    reader.readAsDataURL(file);
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setStatus('');
    try {
      await api.patch('/drivers/profile', form);
      setShowConfirmation(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit changes.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Layout><div className="page"><p className="muted">Loading driver profile...</p></div></Layout>;

  return (
    <Layout>
      <div className="page" style={{ maxWidth: 820 }}>
        <div style={{ marginBottom: 22 }}>
          <small style={{ color: '#6737e8', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700 }}>Driver profile</small>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 14 }}>
            <div className="avatar large" style={{ width: 88, height: 88, overflow: 'hidden', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
              {form.profilePicture ? <img src={form.profilePicture} alt={`${form.fullName || 'Driver'} profile`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (form.fullName || 'D').charAt(0).toUpperCase()}
            </div>
            <div style={{ minWidth: 0 }}>
              <h1 style={{ margin: 0 }}>{form.fullName || 'Driver profile'}</h1>
              <p className="muted" style={{ margin: '4px 0 0' }}>{form.phone || 'Driver account'}</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
            <h2 style={{ margin: '22px 0 6px' }}>Your driver details</h2>
            {!editing && <button type="button" className="btn primary" onClick={() => setEditing(true)}><Pencil size={16} /> Edit profile</button>}
          </div>
          <p className="muted">Review your driver information and vehicle details.</p>
        </div>

        {status && <div style={{ background: '#fff7e8', color: '#94621a', border: '1px solid #f5dfb5', borderRadius: 12, padding: 12, marginBottom: 16 }}>{status}</div>}
        {error && <div className="error" style={{ marginBottom: 16 }}>{error}</div>}

        {!editing ? (
          <div style={{ background: '#fff', border: '1px solid #ece7f8', borderRadius: 18, padding: 22 }}>
            <ProfileSection title="Personal information">
              <Summary label="Full name" value={form.fullName} />
              <Summary label="Phone" value={form.phone} />
            </ProfileSection>
            <ProfileSection title="License">
              <Summary label="License number" value={form.licenseNumber} />
              <Summary label="License expiry" value={form.licenseExpiry || 'Not provided'} />
            </ProfileSection>
            <ProfileSection title="Vehicle">
              <Summary label="Vehicle" value={[form.vehicle.make, form.vehicle.model].filter(Boolean).join(' ') || 'Not provided'} />
              <Summary label="Plate" value={form.vehicle.plate} />
              <Summary label="Color" value={form.vehicle.color} />
              <Summary label="Seats" value={form.vehicle.seats} />
            </ProfileSection>
            <ProfileSection title="Pricing">
              <Summary label="Economy price per km" value={form.pricing.economyPerKm || 'Not provided'} />
              <Summary label="VIP price per km" value={form.pricing.vipPerKm || 'Not provided'} />
            </ProfileSection>
          </div>
        ) : (
        <form onSubmit={submit} className="form" style={{ background: '#fff', border: '1px solid #ece7f8', borderRadius: 18, padding: 22 }}>
          <h2>Personal information</h2>
          <Field label="Full name" value={form.fullName} onChange={(value) => update(null, 'fullName', value)} />
          <label>Phone<PhoneInput value={form.phone} onChange={(phone) => update(null, 'phone', phone)} /></label>
          <ImageField label="Profile picture" value={form.profilePicture} onChange={(file) => readImage(null, 'profilePicture', file)} />

          <h2>License</h2>
          <Field label="License number" value={form.licenseNumber} onChange={(value) => update(null, 'licenseNumber', value)} />
          <Field label="License expiry" type="date" value={form.licenseExpiry} onChange={(value) => update(null, 'licenseExpiry', value)} />
          <ImageField label="License photo" value={form.documents.licensePhoto} onChange={(file) => readImage('documents', 'licensePhoto', file)} />

          <h2>Vehicle</h2>
          <Field label="Plate" value={form.vehicle.plate} onChange={(value) => update('vehicle', 'plate', value)} />
          <Field label="Make" value={form.vehicle.make} onChange={(value) => update('vehicle', 'make', value)} />
          <Field label="Model" value={form.vehicle.model} onChange={(value) => update('vehicle', 'model', value)} />
          <Field label="Year" type="number" value={form.vehicle.year} onChange={(value) => update('vehicle', 'year', value)} />
          <Field label="Color" value={form.vehicle.color} onChange={(value) => update('vehicle', 'color', value)} />
          <Field label="Seats" type="number" value={form.vehicle.seats} onChange={(value) => update('vehicle', 'seats', value)} />
          <label>Vehicle type<select value={form.vehicle.type} onChange={(event) => update('vehicle', 'type', event.target.value)}><option value="basic">Basic</option><option value="lux">Lux</option></select></label>
          <ImageField label="Vehicle photo" value={form.documents.vehiclePhoto} onChange={(file) => readImage('documents', 'vehiclePhoto', file)} />
          <ImageField label="Insurance document" value={form.documents.insuranceDocument} onChange={(file) => readImage('documents', 'insuranceDocument', file)} />

          <h2>Pricing</h2>
          <Field label="Economy price per km" type="number" value={form.pricing.economyPerKm} onChange={(value) => update('pricing', 'economyPerKm', value)} />
          <Field label="VIP price per km" type="number" value={form.pricing.vipPerKm} onChange={(value) => update('pricing', 'vipPerKm', value)} />

          <div style={{ display: 'flex', gap: 12 }}>
            <button type="button" className="btn full" onClick={() => setEditing(false)} disabled={saving}>Cancel</button>
            <button className="btn primary full" disabled={saving}>{saving ? 'Submitting...' : 'Submit changes for approval'}</button>
          </div>
        </form>
        )}
      </div>
      {showConfirmation && (
        <div role="dialog" aria-modal="true" aria-label="Changes submitted" onClick={() => setShowConfirmation(false)} style={{ position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(20, 12, 36, 0.58)', display: 'grid', placeItems: 'center', padding: 20 }}>
          <section onClick={(event) => event.stopPropagation()} style={{ width: 'min(430px, 100%)', background: '#fff', borderRadius: 20, padding: 28, textAlign: 'center', boxShadow: '0 24px 80px rgba(20, 12, 36, 0.28)' }}>
            <div style={{ width: 52, height: 52, margin: '0 auto 16px', borderRadius: '50%', background: '#eafaf1', color: '#167a47', display: 'grid', placeItems: 'center', fontSize: 26 }}>✓</div>
            <h2 style={{ margin: '0 0 10px' }}>Changes submitted</h2>
            <p className="muted" style={{ margin: '0 0 22px', lineHeight: 1.6 }}>Customers will see them after admin approval.</p>
            <button type="button" className="btn primary full" onClick={() => setShowConfirmation(false)}>OK</button>
          </section>
        </div>
      )}
    </Layout>
  );
}

function ProfileSection({ title, children }) {
  return <section style={{ padding: '4px 0 20px', marginBottom: 18, borderBottom: '1px solid #f0edf7' }}><h2 style={{ margin: '0 0 14px' }}>{title}</h2><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>{children}</div></section>;
}

function Summary({ label, value }) {
  return <div><small className="muted">{label}</small><div style={{ marginTop: 4, fontWeight: 700 }}>{value || 'Not provided'}</div></div>;
}

function Field({ label, value, onChange, type = 'text' }) {
  return <label>{label}<input required={label === 'Full name' || label === 'Phone' || label === 'License number' || label === 'Plate'} type={type} value={value ?? ''} onChange={(event) => onChange(event.target.value)} /></label>;
}

function ImageField({ label, value, onChange }) {
  return <label>{label}<input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(event) => onChange(event.target.files?.[0])} />{value && <small className="muted">Current document uploaded</small>}</label>;
}
