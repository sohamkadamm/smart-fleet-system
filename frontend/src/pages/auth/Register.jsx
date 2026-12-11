import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { AlertCircle } from 'lucide-react';
import RouteHero from './RouteHero';

const Register = () => {
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const user = await register({
        full_name: formData.full_name,
        email: formData.email,
        phone: formData.phone || null,
        password: formData.password
      });

      // Public registration always creates DRIVER
      navigate('/driver');
    } catch (err) {
      if (err.response?.data?.detail) {
        if (typeof err.response.data.detail === 'string') {
          setError(err.response.data.detail);
        } else if (Array.isArray(err.response.data.detail)) {
          setError(err.response.data.detail.map((d) => d.msg || JSON.stringify(d)).join(', '));
        } else {
          setError(JSON.stringify(err.response.data.detail));
        }
      } else if (err.code === 'ERR_NETWORK' || !err.response) {
        setError('Cannot reach the server. Check that the backend is running, then try again.');
      } else {
        setError(err.message || 'Failed to create account. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const field =
    'w-full bg-transparent border border-slate-700 hover:border-slate-600 focus:border-blue-400 rounded-[3px] px-4 py-3 text-[0.95rem] text-slate-100 placeholder-slate-600 outline-none transition-colors';

  const fields = [
    ['full_name', 'Full name', 'text', 'name', 'Rajesh Kumar', true],
    ['email', 'Email', 'email', 'email', 'name@company.com', true],
    ['phone', 'Phone (optional)', 'tel', 'tel', '+91 98XXX XXXXX', false],
    ['password', 'Password', 'password', 'new-password', 'At least 6 characters', true],
    ['confirmPassword', 'Confirm password', 'password', 'new-password', '', true],
  ];

  return (
    <div className="min-h-screen bg-slate-950 grid lg:grid-cols-[1.3fr_1fr]">
      <RouteHero />

      <main className="flex items-center px-6 sm:px-14 py-12">
        <div className="w-full max-w-sm mx-auto lg:mx-0">
          <span className="lg:hidden block font-display text-lg font-bold tracking-[-0.02em] text-slate-100 mb-10">SmartFleet</span>

          <h1 className="font-display text-[2.6rem] font-semibold leading-[1.05] tracking-[-0.03em] text-slate-100">
            Join as a driver.
          </h1>
          <p className="mt-4 text-slate-400">Your manager assigns your truck and trips once you're in.</p>

          {error && (
            <div role="alert" className="mt-6 p-3.5 border border-red-500/40 flex items-start gap-3 text-red-300 text-sm">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-px" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form className="mt-8 space-y-5" onSubmit={handleRegister}>
            {fields.map(([name, label, type, auto, placeholder, required]) => (
              <div key={name}>
                <label htmlFor={`reg-${name}`} className="block text-sm text-slate-300 mb-2">{label}</label>
                <input id={`reg-${name}`} name={name} type={type} autoComplete={auto} required={required}
                  value={formData[name]} onChange={handleChange} placeholder={placeholder} className={field} />
              </div>
            ))}

            <button
              type="submit"
              disabled={loading}
              className="w-full !mt-8 py-3 rounded-[3px] bg-blue-400 hover:bg-blue-300 text-slate-950 font-semibold transition-colors disabled:opacity-60"
            >
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="mt-8 text-sm text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="text-slate-200 hover:text-blue-400 underline decoration-slate-600 underline-offset-4">
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
};

export default Register;
