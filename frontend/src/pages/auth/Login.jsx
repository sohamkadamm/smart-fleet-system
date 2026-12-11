import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { AlertCircle } from 'lucide-react';
import RouteHero from './RouteHero';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e, customEmail = null, customPassword = null) => {
    if (e) e.preventDefault();
    setError('');
    setLoading(true);

    const loginEmail = customEmail || email;
    const loginPassword = customPassword || password;

    try {
      const user = await login(loginEmail, loginPassword);
      navigate(user.role === 'DRIVER' ? '/driver' : '/overview');
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (typeof detail === 'string') {
        setError(detail);
      } else if (Array.isArray(detail)) {
        setError(detail.map((d) => d.msg || JSON.stringify(d)).join(', '));
      } else if (detail) {
        setError(JSON.stringify(detail));
      } else if (err.code === 'ERR_NETWORK' || !err.response) {
        setError('Cannot reach the server. Start the backend (start_backend.bat) and try again.');
      } else {
        setError(err.message || 'Wrong email or password.');
      }
    } finally {
      setLoading(false);
    }
  };

  const demoAccounts = [
    { label: 'Admin', email: 'admin@fleet.com', password: 'Admin@123' },
    { label: 'Fleet manager', email: 'manager@fleet.com', password: 'Manager@123' },
    { label: 'Driver', email: 'driver@fleet.com', password: 'Driver@123' },
  ];

  const field =
    'w-full bg-transparent border border-slate-700 hover:border-slate-600 focus:border-blue-400 rounded-[3px] px-4 py-3 text-[0.95rem] text-slate-100 placeholder-slate-600 outline-none transition-colors';

  return (
    <div className="min-h-screen bg-slate-950 grid lg:grid-cols-[1.3fr_1fr]">
      <RouteHero />

      {/* Sign-in */}
      <main className="flex items-center px-6 sm:px-14 py-12">
        <div className="w-full max-w-sm mx-auto lg:mx-0">
          <span className="lg:hidden block font-display text-lg font-bold tracking-[-0.02em] text-slate-100 mb-10">SmartFleet</span>

          <h1 className="font-display text-[2.6rem] font-semibold leading-[1.05] tracking-[-0.03em] text-slate-100">
            Run the whole fleet from one board.
          </h1>
          <p className="mt-4 text-slate-400">Sign in with your work email and password.</p>

          {error && (
            <div role="alert" className="mt-6 p-3.5 border border-red-500/40 flex items-start gap-3 text-red-300 text-sm">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-px" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form className="mt-8 space-y-5" onSubmit={handleLogin}>
            <div>
              <label htmlFor="login-email" className="block text-sm text-slate-300 mb-2">Email</label>
              <input id="login-email" type="email" required autoComplete="username" value={email}
                onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" className={field} />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm text-slate-300 mb-2">Password</label>
              <input id="login-password" type="password" required autoComplete="current-password" value={password}
                onChange={(e) => setPassword(e.target.value)} className={field} />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full !mt-8 py-3 rounded-[3px] bg-blue-400 hover:bg-blue-300 text-slate-950 font-semibold transition-colors disabled:opacity-60"
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <div className="mt-10 pt-6 border-t border-slate-800">
            <p className="text-sm text-slate-500">Try a demo account</p>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
              {demoAccounts.map((a) => (
                <button
                  key={a.label}
                  type="button"
                  disabled={loading}
                  onClick={() => { setEmail(a.email); setPassword(a.password); handleLogin(null, a.email, a.password); }}
                  className="text-slate-200 hover:text-blue-400 underline decoration-slate-600 hover:decoration-blue-400 underline-offset-4 transition-colors"
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-8 text-sm text-slate-500">
            New driver?{' '}
            <Link to="/register" className="text-slate-200 hover:text-blue-400 underline decoration-slate-600 underline-offset-4">
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
};

export default Login;
