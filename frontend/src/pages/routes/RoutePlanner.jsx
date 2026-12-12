import React, { useState, useEffect } from 'react';
import apiClient from '../../api/client';
import { Plus, Trash2, Loader2 } from 'lucide-react';
import { MapContainer, TileLayer, CircleMarker, Polyline, Tooltip } from 'react-leaflet';

const ROUTE_COLORS = ['#cee49f', '#7cc4ff', '#f2b84b', '#ff8fab', '#b9a3ff'];

const RoutePlanner = () => {
  const [hubs, setHubs] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [depot, setDepot] = useState('');
  const [stops, setStops] = useState([]);
  const [newStop, setNewStop] = useState('');
  const [newWeight, setNewWeight] = useState(1500);
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    Promise.all([apiClient.get('/trips/hubs'), apiClient.get('/vehicles')])
      .then(([h, v]) => {
        setHubs(h.data);
        setDepot(h.data[0]?.name || '');
        // Example plan: four deliveries from the first hub
        setStops(h.data.slice(1, 5).map((x, i) => ({ name: x.name, cargo_weight_kg: [2500, 3800, 3200, 2400][i] })));
        const usable = v.data.filter((x) => x.status === 'AVAILABLE');
        setVehicles(usable);
        setSelected(usable.slice(0, 3).map((x) => x.id));
      })
      .catch(() => setError('Could not load hubs and vehicles. Is the backend running?'));
  }, []);

  const hubPos = (name) => {
    const h = hubs.find((x) => x.name === name);
    return h ? [h.latitude, h.longitude] : null;
  };

  const plan = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.post('/ai/optimize-vrp', { depot_name: depot, stops, vehicle_ids: selected });
      setResult(res.data);
    } catch (err) {
      setResult(null);
      setError(err.response?.data?.detail || 'Route planning failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const addStop = () => {
    if (!newStop) return;
    setStops([...stops, { name: newStop, cargo_weight_kg: parseFloat(newWeight) || 1000 }]);
    setNewStop('');
  };

  const toggle = (id) => setSelected(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);

  const cmp = result?.academic_comparison;
  const routes = result?.vehicle_routes || [];
  const city = (n) => n.split(' (')[0];
  const deliveries = (r) => r.stops.filter((x) => !x.is_depot);
  const depotPos = hubPos(depot);
  const field = 'w-full bg-slate-950 border border-slate-700 text-slate-200 text-sm rounded-lg p-2 outline-none';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Route planner</h1>
        <p className="text-slate-400 mt-3">Pick the deliveries and the trucks. The planner splits the stops between the trucks to cover the fewest kilometres.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Inputs */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
          <div>
            <label className="block text-sm font-semibold text-slate-300 mb-1.5">Start from</label>
            <select value={depot} onChange={(e) => setDepot(e.target.value)} className={field}>
              {hubs.map((h) => <option key={h.id} value={h.name}>{h.name}</option>)}
            </select>
          </div>

          <div>
            <div className="text-sm font-semibold text-slate-300 mb-1.5">Deliveries ({stops.length})</div>
            <ul className="space-y-1.5">
              {stops.map((s, i) => (
                <li key={i} className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm">
                  <span className="text-slate-200">{s.name}</span>
                  <span className="flex items-center gap-3 text-slate-400">
                    {s.cargo_weight_kg.toLocaleString('en-IN')} kg
                    <button onClick={() => setStops(stops.filter((_, j) => j !== i))} aria-label={`Remove ${s.name}`} className="hover:text-red-400">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
            <div className="grid grid-cols-[1fr_6rem] gap-2 mt-2">
              <select value={newStop} onChange={(e) => setNewStop(e.target.value)} className={field} aria-label="Delivery hub">
                <option value="">Add a delivery…</option>
                {hubs.map((h) => <option key={h.id} value={h.name}>{h.name}</option>)}
              </select>
              <input type="number" min="1" value={newWeight} onChange={(e) => setNewWeight(e.target.value)} className={field} aria-label="Weight in kg" />
            </div>
            <button onClick={addStop} disabled={!newStop} className="mt-2 w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold rounded-lg flex items-center justify-center gap-1.5 disabled:opacity-40">
              <Plus className="w-4 h-4" /> Add delivery
            </button>
          </div>

          <div>
            <div className="text-sm font-semibold text-slate-300 mb-1.5">Trucks ({selected.length} selected)</div>
            <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
              {vehicles.map((v) => (
                <label key={v.id} className="flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-slate-800 text-sm cursor-pointer">
                  <span className="flex items-center gap-2">
                    <input type="checkbox" checked={selected.includes(v.id)} onChange={() => toggle(v.id)} />
                    <span className="plate text-[11px]">{v.license_plate}</span>
                  </span>
                  <span className="text-slate-400">{v.max_payload_kg.toLocaleString('en-IN')} kg</span>
                </label>
              ))}
            </div>
          </div>

          <button onClick={plan} disabled={loading || stops.length === 0 || selected.length === 0}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg flex items-center justify-center gap-2 disabled:opacity-50">
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? 'Planning… (first run fetches road data)' : 'Plan routes'}
          </button>
          {error && <p className="text-sm text-red-400" role="alert">{error}</p>}
        </div>

        {/* Result */}
        <div className="lg:col-span-2 space-y-4">
          {cmp && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <p className="text-lg text-white font-semibold">{cmp.summary}</p>
              <p className="text-sm text-slate-400 mt-1">
                Optimised plan: {cmp.or_tools_total_distance_km.toLocaleString('en-IN')} km. Nearest-stop-first plan: {cmp.baseline_total_distance_km.toLocaleString('en-IN')} km.
              </p>
              <dl className="mt-5 grid grid-cols-3 gap-4 border-t border-slate-800 pt-4">
                {[
                  [`${cmp.or_tools_total_distance_km.toLocaleString('en-IN')} km`, 'road distance'],
                  [`${Math.round(cmp.plan_diesel_liters).toLocaleString('en-IN')} L`, 'diesel, estimated'],
                  [`${Math.round(cmp.plan_co2_kg).toLocaleString('en-IN')} kg`, 'CO₂ emitted, estimated'],
                ].map(([v, label]) => (
                  <div key={label}>
                    <dd className="font-display text-2xl font-bold text-slate-100 tabular-nums">{v}</dd>
                    <dt className="text-sm text-slate-500">{label}</dt>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-sm text-emerald-400">
                {cmp.carbon_emissions_prevented_kg > 0
                  ? `${Math.round(cmp.carbon_emissions_prevented_kg).toLocaleString('en-IN')} kg of CO₂ avoided compared with the nearest-stop-first plan.`
                  : 'The nearest-stop-first plan is already the shortest here, so no CO₂ is avoided on this run.'}
              </p>
              <p className="mt-1 text-xs text-slate-500">Estimate: a loaded truck burns about 27 L of diesel per 100 km; each litre emits about 2.68 kg of CO₂.</p>
            </div>
          )}

          {routes.length > 0 && (
            <p className="text-sm text-slate-400">
              Each colour is one truck, and the labels show the order it delivers in. Every truck starts at {city(depot)} and drives back there at the end.
              {' '}This plan uses {routes.length} of the {selected.length} trucks you picked: the planner leaves a truck out when the others can carry its load on a shorter total route.
            </p>
          )}
          <div className="rounded-xl overflow-hidden border border-slate-800 h-[26rem] relative z-0">
            <MapContainer center={[20.5, 77]} zoom={5} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
              <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {result?.vehicle_routes?.map((r, i) => r.route_geometry?.length > 0 && (
                <Polyline key={i} positions={r.route_geometry} pathOptions={{ color: ROUTE_COLORS[i % ROUTE_COLORS.length], weight: 5, opacity: 0.9 }}>
                  <Tooltip sticky>{r.license_plate}: {r.total_distance_km} km</Tooltip>
                </Polyline>
              ))}
              {!result && stops.map((s, i) => hubPos(s.name) && (
                <CircleMarker key={i} center={hubPos(s.name)} radius={7} pathOptions={{ color: '#fff', weight: 2, fillColor: '#7aa7d6', fillOpacity: 1 }}>
                  <Tooltip>{s.name}: {s.cargo_weight_kg} kg</Tooltip>
                </CircleMarker>
              ))}
              {routes.map((r, i) => deliveries(r).map((st, j) => hubPos(st.location_name) && (
                <CircleMarker key={`${i}-${j}`} center={hubPos(st.location_name)} radius={9}
                  pathOptions={{ color: '#141414', weight: 2, fillColor: ROUTE_COLORS[i % ROUTE_COLORS.length], fillOpacity: 1 }}>
                  <Tooltip permanent direction="right">Truck {i + 1} · stop {j + 1}: {city(st.location_name)}</Tooltip>
                </CircleMarker>
              )))}
              {depotPos && (
                <CircleMarker center={depotPos} radius={10} pathOptions={{ color: '#141414', weight: 3, fillColor: '#cee49f', fillOpacity: 1 }}>
                  <Tooltip permanent direction="top">Start: {depot}</Tooltip>
                </CircleMarker>
              )}
            </MapContainer>
          </div>

          {result?.vehicle_routes && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {result.vehicle_routes.map((r, i) => (
                <div key={i} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full" style={{ background: ROUTE_COLORS[i % ROUTE_COLORS.length] }} aria-hidden="true"></span>
                      <span className="font-semibold text-slate-100">Truck {i + 1}</span>
                      <span className="plate text-[11px]">{r.license_plate}</span>
                    </span>
                    <span className="text-sm text-slate-300">{r.total_distance_km.toLocaleString('en-IN')} km · {r.total_duration_hours} h</span>
                  </div>
                  <p className="text-sm text-slate-300">
                    {[city(depot), ...deliveries(r).map((x) => city(x.location_name))].join(' → ')} → back to {city(depot)}
                  </p>
                  <div className="text-xs text-slate-400">Load {r.payload_utilized_kg.toLocaleString('en-IN')} of {r.max_payload_kg.toLocaleString('en-IN')} kg</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RoutePlanner;
