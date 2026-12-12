import React, { useState, useEffect, useMemo } from 'react';
import { utc } from '../../utils/time';
import apiClient from '../../api/client';
import TripModal from '../../components/trips/TripModal';
import { Plus, Search } from 'lucide-react';
import { MapContainer, TileLayer, Polyline, CircleMarker, Tooltip, useMap } from 'react-leaflet';

const STATUS = {
  SCHEDULED: { label: 'Scheduled', cls: 'text-amber-300' },
  IN_TRANSIT: { label: 'On the road', cls: 'text-blue-300' },
  DELIVERED: { label: 'Delivered', cls: 'text-emerald-300' },
  CANCELLED: { label: 'Cancelled', cls: 'text-red-400' },
};

const fmt = (s) => utc(s)?.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) ?? '—';
const city = (s) => s.split(' (')[0];

const parseRoute = (t) => {
  try {
    const g = JSON.parse(t.route_geometry || '[]');
    if (g.length > 1) return g;
  } catch { /* fall through */ }
  return t.origin_lat != null && t.dest_lat != null ? [[t.origin_lat, t.origin_lng], [t.dest_lat, t.dest_lng]] : [];
};

const FitRoute = ({ points }) => {
  const map = useMap();
  useEffect(() => {
    if (points.length > 1) map.fitBounds(points, { padding: [30, 30] });
  }, [points, map]);
  return null;
};

const TripManagement = () => {
  const [trips, setTrips] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [search, setSearch] = useState(() => new URLSearchParams(window.location.search).get('q') || ''); // Overview links here with ?q=<trip code>
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [message, setMessage] = useState(null);

  const fetchData = async () => {
    try {
      const [tRes, vRes, dRes] = await Promise.all([
        apiClient.get('/trips'),
        apiClient.get('/vehicles'),
        apiClient.get('/drivers'),
      ]);
      setTrips(tRes.data);
      setVehicles(vRes.data);
      setDrivers(dRes.data);
      setSelectedId((id) => id ?? tRes.data[0]?.id ?? null);
    } catch {
      setMessage({ ok: false, text: 'Could not load trips. Is the backend running?' });
    }
  };

  useEffect(() => { fetchData(); }, []);

  const changeStatus = async (trip, status) => {
    try {
      const res = await apiClient.patch(`/trips/${trip.id}/status`, { status });
      setTrips((prev) => prev.map((t) => (t.id === trip.id ? res.data : t)));
      setMessage({ ok: true, text: `${trip.trip_code} is now ${STATUS[status].label.toLowerCase()}.` });
    } catch (err) {
      setMessage({ ok: false, text: err.response?.data?.detail || 'Could not update the trip.' });
    }
  };

  const q = search.trim().toLowerCase();
  const shown = trips.filter((t) =>
    (!statusFilter || t.status === statusFilter) &&
    (!q || [t.trip_code, t.origin, t.destination, t.driver_name, t.vehicle_plate].some((f) => f?.toLowerCase().includes(q))));
  const sel = trips.find((t) => t.id === selectedId);
  const route = useMemo(() => (sel ? parseRoute(sel) : []), [sel]); // stable so the map only re-fits on a new trip

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-white">Trips</h1>
        <button onClick={() => setModalOpen(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg">
          <Plus className="w-4 h-4" /> New trip
        </button>
      </div>

      {message && (
        <div role="status" className={`p-3 rounded-lg flex items-center justify-between text-sm border ${message.ok ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-red-500/10 border-red-500/30 text-red-300'}`}>
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)} className="underline">Dismiss</button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search city, driver, truck or trip code"
            aria-label="Search trips" className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm text-white outline-none" />
        </div>
        <div className="flex gap-1 bg-slate-900 border border-slate-800 rounded-lg p-1 text-sm">
          {[['', 'All'], ...Object.entries(STATUS).map(([k, v]) => [k, v.label])].map(([k, label]) => (
            <button key={k} onClick={() => setStatusFilter(k)}
              className={`px-3 py-1 rounded-md ${statusFilter === k ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'}`}>{label}</button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Trip list */}
        <ul className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl divide-y divide-slate-800 max-h-[36rem] overflow-y-auto">
          {shown.length === 0 && <li className="p-4 text-slate-400">No trips match.</li>}
          {shown.map((t) => (
            <li key={t.id}>
              <button onClick={() => setSelectedId(t.id)}
                className={`w-full text-left px-4 py-3 ${t.id === selectedId ? 'bg-slate-800' : 'hover:bg-slate-800/50'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">{city(t.origin)} to {city(t.destination)}</span>
                  <span className={`text-sm ${STATUS[t.status]?.cls}`}>{STATUS[t.status]?.label}</span>
                </div>
                <div className="text-sm text-slate-400 mt-0.5">{t.distance_km.toLocaleString('en-IN')} km · {t.driver_name} · {fmt(t.scheduled_departure)}</div>
              </button>
            </li>
          ))}
        </ul>

        {/* Selected trip */}
        <div className="lg:col-span-3 space-y-3">
          <div className="rounded-xl overflow-hidden border border-slate-800 h-80 relative z-0">
            <MapContainer center={[21, 78]} zoom={5} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
              <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {route.length > 1 && (
                <>
                  <Polyline positions={route} pathOptions={{ color: '#cee49f', weight: 4 }} />
                  <CircleMarker center={route[0]} radius={7} pathOptions={{ color: '#fff', weight: 2, fillColor: '#ecece6', fillOpacity: 1 }}>
                    <Tooltip permanent direction="top">{city(sel.origin)}</Tooltip>
                  </CircleMarker>
                  <CircleMarker center={route[route.length - 1]} radius={7} pathOptions={{ color: '#141414', weight: 2, fillColor: '#cee49f', fillOpacity: 1 }}>
                    <Tooltip permanent direction="top">{city(sel.destination)}</Tooltip>
                  </CircleMarker>
                  <FitRoute points={route} />
                </>
              )}
            </MapContainer>
          </div>

          {sel && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-lg font-semibold text-white">{sel.origin} to {sel.destination}</div>
                  <div className="text-sm text-slate-400">{sel.trip_code} · planned route on real roads, {sel.distance_km.toLocaleString('en-IN')} km, about {sel.estimated_duration_hours} h</div>
                </div>
                {sel.status === 'SCHEDULED' && (
                  <span className="flex gap-2 flex-shrink-0">
                    <button onClick={() => changeStatus(sel, 'CANCELLED')} className="px-3 py-2 rounded-lg text-sm text-slate-300 hover:bg-slate-800">Cancel trip</button>
                    <button onClick={() => changeStatus(sel, 'IN_TRANSIT')} className="px-4 py-2 rounded-lg text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white">Start trip</button>
                  </span>
                )}
                {sel.status === 'IN_TRANSIT' && (
                  <button onClick={() => changeStatus(sel, 'DELIVERED')} className="px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 text-white flex-shrink-0">Mark delivered</button>
                )}
              </div>
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3 text-sm">
                <div><dt className="text-slate-400">Truck</dt><dd className="mt-0.5"><span className="plate text-[11px]">{sel.vehicle_plate}</span></dd></div>
                <div><dt className="text-slate-400">Driver</dt><dd className="text-slate-200">{sel.driver_name}</dd></div>
                <div><dt className="text-slate-400">Status</dt><dd className={STATUS[sel.status]?.cls}>{STATUS[sel.status]?.label}</dd></div>
                <div><dt className="text-slate-400">Cargo</dt><dd className="text-slate-200">{sel.cargo_type}, {sel.cargo_weight_kg.toLocaleString('en-IN')} kg</dd></div>
                <div><dt className="text-slate-400">Departure</dt><dd className="text-slate-200">{fmt(sel.actual_departure || sel.scheduled_departure)}</dd></div>
                <div><dt className="text-slate-400">{sel.actual_arrival ? 'Arrived' : 'Due'}</dt><dd className="text-slate-200">{fmt(sel.actual_arrival || sel.estimated_arrival)}</dd></div>
              </dl>
            </div>
          )}
        </div>
      </div>

      <TripModal isOpen={modalOpen} onClose={() => setModalOpen(false)} onSaved={fetchData} vehicles={vehicles} drivers={drivers} />
    </div>
  );
};

export default TripManagement;
