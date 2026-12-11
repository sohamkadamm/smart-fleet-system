import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../../api/client';
import { AlertTriangle, Clock, Wrench, UserCheck, ShieldAlert } from 'lucide-react';

// Backend stores naive UTC datetimes; without the Z the browser would read them as local time.
const utc = (s) => new Date(/[zZ]|[+-]\d\d:\d\d$/.test(s) ? s : `${s}Z`);
const days = (d) => Math.ceil((new Date(d) - new Date()) / 86400000);
const fmt = (d) => d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const Overview = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all(['/vehicles', '/trips', '/drivers', '/maintenance'].map((u) => apiClient.get(u)))
      .then(([v, t, d, m]) => setData({ vehicles: v.data, trips: t.data, drivers: d.data, maintenance: m.data }))
      .catch(() => setError('Could not load fleet data. Is the backend running?'));
  }, []);

  if (error) return <p className="text-red-400" role="alert">{error}</p>;
  if (!data) return <p className="text-slate-400">Loading…</p>;

  const now = new Date();
  const { vehicles, trips, drivers, maintenance } = data;
  const items = [];

  trips.filter((t) => t.status === 'IN_TRANSIT' && utc(t.estimated_arrival) < now).forEach((t) =>
    items.push({ icon: Clock, tone: 'text-red-400', to: '/trips', text: `${t.trip_code} to ${t.destination.split(' (')[0]} is overdue. It was due ${fmt(utc(t.estimated_arrival))}.` }));

  vehicles.forEach((v) => {
    [['Insurance', v.insurance_expiry], ['PUC certificate', v.puc_expiry]].forEach(([what, date]) => {
      if (!date) return;
      const n = days(date);
      if (n <= 30) items.push({ icon: ShieldAlert, tone: n < 0 ? 'text-red-400' : 'text-amber-400', to: '/vehicles',
        text: `${what} for ${v.license_plate} ${n < 0 ? `expired ${-n} days ago` : `expires in ${n} days`}.` });
    });
  });

  drivers.forEach((d) => {
    const n = days(d.license_expiry);
    if (n <= 60) items.push({ icon: UserCheck, tone: n < 0 ? 'text-red-400' : 'text-amber-400', to: '/drivers',
      text: `${d.full_name}'s driving licence ${n < 0 ? `expired ${-n} days ago` : `expires in ${n} days`}.` });
  });

  maintenance.filter((m) => m.status === 'IN_PROGRESS' || m.status === 'SCHEDULED').forEach((m) =>
    items.push({ icon: Wrench, tone: 'text-slate-300', to: '/maintenance', text: `${m.vehicle_plate} is in the workshop: ${m.description}` }));

  const departing = trips
    .filter((t) => t.status === 'SCHEDULED' && utc(t.scheduled_departure) - now < 86400000)
    .sort((a, b) => utc(a.scheduled_departure) - utc(b.scheduled_departure));

  const count = (s) => vehicles.filter((v) => v.status === s).length;
  const numbers = [
    ['On the road', count('ON_TRIP')],
    ['Ready to dispatch', count('AVAILABLE')],
    ['In the workshop', count('IN_MAINTENANCE')],
  ];

  return (
    <div className="space-y-8 max-w-5xl">
      <h1 className="text-2xl font-bold text-white">Overview</h1>

      <div className="grid grid-cols-3 gap-4">
        {numbers.map(([label, n]) => (
          <div key={label} className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <div className="text-3xl font-bold text-white">{n}</div>
            <div className="text-slate-400 mt-1">{label}</div>
          </div>
        ))}
      </div>

      <section>
        <h2 className="text-lg font-semibold text-white mb-3">Needs attention ({items.length})</h2>
        {items.length === 0 ? (
          <p className="text-slate-400">Nothing needs attention. All documents are valid and no trip is overdue.</p>
        ) : (
          <ul className="bg-slate-900 border border-slate-800 rounded-xl divide-y divide-slate-800">
            {items.map((it, i) => (
              <li key={i}>
                <Link to={it.to} className="flex items-start gap-3 px-4 py-3 hover:bg-slate-800/60">
                  <it.icon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${it.tone}`} aria-hidden="true" />
                  <span className="text-slate-200">{it.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold text-white mb-3">Departing in the next 24 hours ({departing.length})</h2>
        {departing.length === 0 ? (
          <p className="text-slate-400">No departures scheduled. <Link to="/trips" className="text-blue-400 underline">Create a trip</Link></p>
        ) : (
          <ul className="bg-slate-900 border border-slate-800 rounded-xl divide-y divide-slate-800">
            {departing.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <span className="text-slate-200">
                  {t.origin.split(' (')[0]} to {t.destination.split(' (')[0]}
                  <span className="text-slate-400"> · {t.driver_name}</span>
                </span>
                <span className="flex items-center gap-3 text-slate-400">
                  <span className="plate text-[11px]">{t.vehicle_plate}</span>
                  {fmt(utc(t.scheduled_departure))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      {items.some((i) => i.tone === 'text-red-400') && (
        <p className="flex items-center gap-2 text-sm text-slate-400"><AlertTriangle className="w-4 h-4 text-red-400" aria-hidden="true" /> Red items are already overdue or expired.</p>
      )}
    </div>
  );
};

export default Overview;
