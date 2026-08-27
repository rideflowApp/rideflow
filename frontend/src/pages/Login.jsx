import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventDefault();
    try {
      const { data } = await api.post('/auth/login', form);
      login(data.user, data.token);
      const destination = data.user.role === 'driver'
        ? '/driver'
        : data.user.role === 'admin' ? '/admin' : '/home';
      navigate(destination);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to login');
    }
  };

  return (
    <AuthPage title="Welcome back" sub="Log in to continue">
      <form onSubmit={submit} className="form">
        <Field label="Email or Phone" value={form.email} onChange={(value) => setForm({ ...form, email: value })} />
        <div>
          <label>Password</label>
          <div className="input-wrap">
            <input type={show ? 'text' : 'password'} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
            <button type="button" className="input-icon" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}><Icon name={show ? 'close' : 'search'} size={17} /></button>
          </div>
        </div>
        <div className="form-row"><label className="check"><input type="checkbox" /> Remember me</label><Link to="/forgot-password">Forgot password?</Link></div>
        {error && <div className="error">{error}</div>}
        <button className="btn primary full">Login</button>
        <div className="or">or continue with</div>
        <div className="social-row"><button type="button" aria-label="Continue with Google"><img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" style={{ width: 20, height: 20 }} /></button><button type="button" aria-label="Continue with Apple"><img src="https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/apple.svg" alt="Apple" style={{ width: 20, height: 20 }} /></button></div>
        <p className="center">Don't have an account? <Link to="/register">Sign up</Link></p>
      </form>
    </AuthPage>
  );
}

function Field({ label, value, onChange, type = 'text' }) {
  return <div><label>{label}</label><input type={type} value={value} onChange={(event) => onChange(event.target.value)} /></div>;
}

function AuthPage({ title, sub, children }) {
  return <div className="auth-page"><Link className="brand auth-brand" to="/"><img src="/images/rideflow%20logo.png" alt="RideFlow" style={{ height: 42, width: 'auto', objectFit: 'contain' }} /></Link><div className="auth-card"><div className="auth-illustration"><img src="/images/lexus.jpg" alt="RideFlow vehicle" style={{ width: 180, height: 90, objectFit: 'cover', borderRadius: 14 }} /></div><h1>{title}</h1><p>{sub}</p>{children}</div></div>;
}
