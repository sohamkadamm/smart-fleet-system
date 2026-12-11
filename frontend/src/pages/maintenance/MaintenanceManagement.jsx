import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import apiClient from '../../api/client';
import MaintenanceModal from '../../components/maintenance/MaintenanceModal';
import { Plus, RefreshCw } from 'lucide-react';

const STATUS = {
  SCHEDULED: ['Scheduled', 'text-amber-300'],
  IN_PROGRESS: ['In workshop', 'text-blue-400'],
  COMPLETED: ['Completed', 'text-slate-500'],
};
const RISK_COLOUR = { CRITICAL: 'text-red-400', HIGH: 'text-amber-300', MODERATE: 'text-slate-200', HEALTHY: 'text-slate-500' };
const pretty = (s) => s.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time, comparable with API dates
const rupees = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;

const MaintenanceManagement = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [risk, setRisk] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [notification, setNotification] = useState(null);

  const canManage = user?.role === 'ADMIN' || user?.role === 'FLEET_MANAGER';

  const fetchData = async () => {
    setLoading(true);
    try {
      const [mRes, vRes, rRes] = await Promise.all([
        apiClient.get('/maintenance', { params: { status: statusFilter || undefined } }),
        apiClient.get('/vehicles'),
        canManage ? apiClient.get('/ai/maintenance-risk') : Promise.resolve({ data: [] }),
      ]);
      setRecords(mRes.data);
      setVehicles(vRes.data);
      setRisk(rRes.data);
    } catch (err) {
      console.error('Failed to load maintenance data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [statusFilter]);

  const handleStatusChange = async (recordId, newStatus) => {
    try {
      const res = await apiClient.patch(`/maintenance/${recordId}/status`, { status: newStatus });
      setRecords((prev) => prev.map((r) => (r.id === recordId ? res.data : r)));
      setNotification({ type: 'success', text: `Service marked ${STATUS[newStatus][0].toLowerCase()}.` });
    } catch (err) {
      setNotification({ type: 'error', text: err.response?.data?.detail || 'Could not update the service.' });
    }
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1>Maintenance</h1>
          <p className="mt-3 max-w-2xl">Which truck to service next, and every service on record.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchData}
            disabled={loading}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium rounded-xl border border-slate-700"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          {canManage && (
            <button
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-sm font-semibold rounded-xl"
            >
              <Plus className="w-4 h-4" /> Schedule service
            </button>
          )}
        </div>
      </div>

      {notification && (
        <div className={`p-4 rounded-xl flex items-center justify-between text-sm border ${
          notification.type === 'success' ? 'border-emerald-500/30 text-emerald-300' : 'border-red-500/30 text-red-300'
        }`}>
          <span>{notification.text}</span>
          <button onClick={() => setNotification(null)} className="text-xs underline">Dismiss</button>
        </div>
      )}

      {canManage && (
        <section>
          <h2>Service next</h2>
          <p className="mt-2 text-sm text-slate-500 max-w-2xl">
            Breakdown risk from the prediction model, using each truck's distance and days since its last service,
            age and repair history. A prototype trained on synthetic data: use it to order the queue, not as a verdict.
          </p>
          <div className="mt-4 border border-slate-800 rounded-xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500 border-b border-slate-800">
                  <th className="px-4 py-3 font-medium">Truck</th>
                  <th className="px-4 py-3 font-medium text-right">Risk</th>
                  <th className="px-4 py-3 font-medium">Main reason</th>
                  <th className="px-4 py-3 font-medium text-right">Since last service</th>
                </tr>
              </thead>
              <tbody>
                {risk.slice(0, 6).map((r) => (
                  <tr key={r.vehicle_id} className="border-b border-slate-800/70 last:border-0">
                    <td className="px-4 py-3">
                      <span className="plate text-xs">{r.license_plate}</span>
                      <span className="ml-3 text-slate-400">{r.make_model}</span>
                    </td>
                    <td className={`px-4 py-3 text-right font-mono tabular-nums ${RISK_COLOUR[r.risk_level]}`}>
                      {Math.round(r.failure_probability_pct)}%
                    </td>
                    <td className="px-4 py-3 text-slate-300">{r.top_factor.replace(/ \(.*\)$/, '')}</td>
                    <td className="px-4 py-3 text-right text-slate-400 tabular-nums">
                      {r.km_since_last_service != null
                        ? `${r.km_since_last_service.toLocaleString('en-IN')} km, ${r.days_since_last_service} days`
                        : 'No service on record'}
                    </td>
                  </tr>
                ))}
                {!loading && risk.length === 0 && (
                  <tr><td colSpan={4} className="px-4 py-6 text-slate-500">No active vehicles to rank.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section>
        <div className="flex items-end justify-between gap-4">
          <h2>Service records</h2>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="bg-slate-950 border border-slate-700 text-slate-200 text-sm rounded-xl px-3 py-2 outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="">All services</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="IN_PROGRESS">In workshop</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>
        <div className="mt-4 border border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-800">
                <th className="px-4 py-3 font-medium">Truck</th>
                <th className="px-4 py-3 font-medium">Service</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium text-right">Odometer</th>
                <th className="px-4 py-3 font-medium text-right">Cost</th>
                <th className="px-4 py-3 font-medium">Next due</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id} className="border-b border-slate-800/70 last:border-0">
                  <td className="px-4 py-3"><span className="plate text-xs">{r.vehicle_plate}</span></td>
                  <td className="px-4 py-3 text-slate-200">{pretty(r.service_type)}</td>
                  <td className="px-4 py-3 text-slate-400 tabular-nums">{r.service_date}</td>
                  <td className="px-4 py-3 text-right text-slate-400 tabular-nums">{Math.round(r.odometer_at_service).toLocaleString('en-IN')} km</td>
                  <td className="px-4 py-3 text-right text-slate-200 tabular-nums">{rupees(r.cost)}</td>
                  <td className={`px-4 py-3 tabular-nums ${r.status === 'COMPLETED' && r.next_service_due_date < today ? 'text-red-400' : 'text-slate-400'}`}>
                    {r.next_service_due_date || '–'}{r.status === 'COMPLETED' && r.next_service_due_date < today && ' (overdue)'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className={STATUS[r.status]?.[1]}>{STATUS[r.status]?.[0]}</span>
                      {canManage && r.status === 'SCHEDULED' && (
                        <button onClick={() => handleStatusChange(r.id, 'IN_PROGRESS')} className="text-xs text-blue-400 underline underline-offset-4">
                          Start
                        </button>
                      )}
                      {canManage && r.status === 'IN_PROGRESS' && (
                        <button onClick={() => handleStatusChange(r.id, 'COMPLETED')} className="text-xs text-blue-400 underline underline-offset-4">
                          Mark done
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && records.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-6 text-slate-500">No services match this filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <MaintenanceModal isOpen={modalOpen} onClose={() => setModalOpen(false)} onSaved={fetchData} vehicles={vehicles} />
    </div>
  );
};

export default MaintenanceManagement;
