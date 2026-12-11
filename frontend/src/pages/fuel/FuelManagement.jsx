import React, { useState, useEffect } from 'react';
import { utc } from '../../utils/time';
import { useAuth } from '../../context/AuthContext';
import apiClient from '../../api/client';
import FuelModal from '../../components/fuel/FuelModal';
import { Fuel, Plus, Zap } from 'lucide-react';

const FuelManagement = () => {
  const { user } = useAuth();
  const [fuelLogs, setFuelLogs] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const canLog = user?.role === 'ADMIN' || user?.role === 'FLEET_MANAGER' || user?.role === 'DRIVER';

  const fetchData = async () => {
    setLoading(true);
    try {
      const [fRes, sRes, vRes, dRes] = await Promise.all([
        apiClient.get('/fuel'),
        apiClient.get('/fuel/stats/summary'),
        apiClient.get('/vehicles'),
        // Drivers get 403 on /drivers; don't let that block the whole page
        apiClient.get('/drivers').catch(() => ({ data: [] })),
      ]);
      setFuelLogs(fRes.data);
      setStats(sRes.data);
      setVehicles(vRes.data);
      setDrivers(dRes.data);
    } catch (err) {
      console.error('Failed to load fuel data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Fuel</h1>
          <p className="text-slate-400 mt-1">
            {fuelLogs.length} refills, ₹{stats ? Math.round(stats.total_fuel_spent_inr ?? 0).toLocaleString('en-IN') : '…'} spent in total.
          </p>
        </div>
        {canLog && (
          <button onClick={() => setModalOpen(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg">
            <Plus className="w-4 h-4" /> Log refill
          </button>
        )}
      </div>

      {/* Fuel Logs Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
          <h2 className="font-semibold text-white">Refill history</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950/60 text-sm font-semibold text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-6 py-4">Vehicle</th>
                <th className="px-6 py-4">Fuel</th>
                <th className="px-6 py-4">Quantity</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Odometer</th>
                <th className="px-6 py-4">Station</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-10 text-center text-slate-400">Loading fuel logs...</td>
                </tr>
              ) : fuelLogs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-10 text-center text-slate-400">No fuel records logged yet.</td>
                </tr>
              ) : (
                fuelLogs.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-6 py-4">
                      <span className="plate text-xs mb-1">{f.vehicle_plate}</span>
                      <span className="text-xs text-slate-400">Driver: {f.driver_name || '—'}</span>
                    </td>

                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-200">
                        {f.fuel_type === 'ELECTRIC' ? <Zap className="w-3 h-3 text-cyan-400" /> : <Fuel className="w-3 h-3 text-amber-400" />}
                        {f.fuel_type}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-xs space-y-0.5">
                      <div className="font-semibold text-slate-200">
                        {f.fuel_quantity} {f.fuel_type === 'ELECTRIC' ? 'kWh' : f.fuel_type === 'CNG' ? 'kg' : 'L'}
                      </div>
                      <div className="text-slate-500">₹{f.unit_cost} / unit</div>
                    </td>

                    <td className="px-6 py-4">
                      <span className="text-sm font-bold text-emerald-400">₹{f.total_cost.toFixed(2)}</span>
                    </td>

                    <td className="px-6 py-4 text-xs space-y-0.5">
                      <div className="font-mono text-slate-300">{f.odometer_km.toLocaleString()} km</div>
                      {f.efficiency_km_per_unit && (
                        <div className="text-emerald-400 font-semibold text-[11px]">
                          {f.efficiency_km_per_unit} km/{f.fuel_type === 'ELECTRIC' ? 'kWh' : 'L'}
                        </div>
                      )}
                    </td>

                    <td className="px-6 py-4 text-xs space-y-0.5">
                      <div className="text-slate-300">{f.station_name}</div>
                      <div className="text-slate-500">{utc(f.refill_date).toLocaleDateString('en-IN')}</div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <FuelModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={fetchData}
        vehicles={vehicles}
        drivers={drivers}
      />
    </div>
  );
};

export default FuelManagement;
