import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Lock, Mail, AlertCircle, ShieldCheck, ShieldAlert, Navigation } from 'lucide-react';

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
      if (user.role === 'ADMIN') {
        navigate('/overview');
      } else if (user.role === 'FLEET_MANAGER') {
        navigate('/overview');
      } else {
        navigate('/driver');
      }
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
        setError('Cannot connect to backend server. Please make sure "python run.py" is running at http://localhost:8000.');
      } else {
        setError(err.message || 'Invalid email or password. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    handleLogin(null, demoEmail, demoPassword);
  };

  const destinations = [
    { arrow: 'M12 4l6 7h-4v9h-4v-9H6z', name: 'Pune', hub: 'Chakan', km: 150 },
    { arrow: 'M6 5h11v11l-4-4-6.5 6.5-2.5-2.5L10.5 9.5z', name: 'Ahmedabad', hub: 'Sanand', km: 530 },
    { arrow: 'M20 12l-7 6v-4H4v-4h9V6z', name: 'Bengaluru', hub: 'Peenya', km: 985 },
  ];

  const demoAccounts = [
    { label: 'Admin', email: 'admin@fleet.com', password: 'Admin@123', Icon: ShieldAlert },
    { label: 'Manager', email: 'manager@fleet.com', password: 'Manager@123', Icon: ShieldCheck },
    { label: 'Driver', email: 'driver@fleet.com', password: 'Driver@123', Icon: Navigation },
  ];

  return (
    <div className="min-h-screen bg-slate-950 grid lg:grid-cols-[1.15fr_1fr]">
      {/* Hero: the gantry sign out of the JNPT depot */}
      <section className="relative flex flex-col justify-center px-6 sm:px-12 lg:px-16 pt-12 pb-24 lg:py-0 bg-slate-900 overflow-hidden">
        <div className="relative z-10 max-w-xl w-full mx-auto lg:mx-0">
          <div className="signboard rounded-lg px-7 sm:px-9 pt-6 pb-7 shadow-[0_24px_60px_-20px_rgb(0_0_0/0.8)] login-sign">
            <div className="flex items-center justify-between gap-4 pb-4 mb-4 border-b border-white/80">
              <span className="text-2xl sm:text-[1.7rem] font-extrabold tracking-tight">SmartFleet</span>
              <span className="rounded-sm bg-white text-slate-950 px-2 pt-1 pb-0.5 text-sm font-extrabold tracking-wide">NH 48</span>
            </div>
            <ul className="space-y-3">
              {destinations.map((d) => (
                <li key={d.name} className="flex items-center gap-4">
                  <svg viewBox="0 0 24 24" className="w-7 h-7 flex-shrink-0" fill="currentColor" aria-hidden="true">
                    <path d={d.arrow} />
                  </svg>
                  <span className="text-xl sm:text-2xl font-bold leading-none">
                    {d.name}
                    <span className="ml-2 text-base sm:text-lg font-semibold text-white/75">{d.hub}</span>
                  </span>
                  <span className="ml-auto text-xl sm:text-2xl font-bold tabular-nums leading-none">{d.km}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-3 text-xs text-slate-500">Road distances from Mumbai JNPT depot, km</p>

          <h1 className="mt-12 text-4xl sm:text-5xl font-extrabold leading-[1.05] tracking-tight text-white">
            Run the whole fleet from one board.
          </h1>
          <p className="mt-4 max-w-md text-[1.05rem] leading-relaxed text-slate-300">
            Dispatch trips, follow every truck on the map, and catch maintenance risk before it turns into a roadside breakdown.
          </p>
        </div>

        {/* Lane marking along the bottom edge */}
        <div className="lane-line absolute left-0 right-0 bottom-10 h-1.5" aria-hidden="true"></div>
      </section>

      {/* Sign-in */}
      <main className="flex items-center justify-center px-6 sm:px-12 py-12">
        <div className="w-full max-w-sm">
          <h2 className="text-2xl font-bold text-white tracking-tight">Sign in</h2>
          <p className="mt-1 text-sm text-slate-400">Use your work email and password.</p>

          {error && (
            <div role="alert" className="mt-6 p-3.5 rounded-md bg-red-500/10 border border-red-500/30 flex items-start gap-3 text-red-300 text-sm">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-px" />
              <span>{error}</span>
            </div>
          )}

          <form className="mt-6 space-y-4" onSubmit={handleLogin}>
            <div>
              <label htmlFor="login-email" className="block text-sm font-semibold text-slate-200 mb-1.5">
                Email
              </label>
              <div className="relative">
                <Mail className="w-[18px] h-[18px] text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full bg-slate-900 border border-slate-700 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-md pl-11 pr-4 py-2.5 text-[0.95rem] text-white placeholder-slate-500 outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-semibold text-slate-200 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-[18px] h-[18px] text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-md pl-11 pr-4 py-2.5 text-[0.95rem] text-white placeholder-slate-500 outline-none transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full !mt-6 flex items-center justify-center gap-2 py-3 px-4 rounded-md bg-blue-600 hover:bg-blue-500 text-white font-bold transition-colors text-[0.95rem] disabled:opacity-60"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" aria-label="Signing in"></div>
              ) : (
                'Sign in'
              )}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-800">
            <p className="text-sm text-slate-400 mb-3">Or try a demo account</p>
            <div className="grid grid-cols-3 gap-2">
              {demoAccounts.map(({ label, email: demoEmail, password: demoPassword, Icon }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => handleQuickDemo(demoEmail, demoPassword)}
                  className="flex flex-col items-center gap-1.5 py-3 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-200 text-sm font-semibold transition-colors"
                >
                  <Icon className="w-4 h-4 text-slate-400" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-8 text-sm text-slate-400">
            New driver?{' '}
            <Link to="/register" className="text-blue-400 hover:text-blue-300 font-semibold underline underline-offset-4">
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
};

export default Login;
