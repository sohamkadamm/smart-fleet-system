import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import apiClient from '../../api/client';
import DriverModal from '../../components/drivers/DriverModal';
import {
  UserCheck,
  Plus,
  Search,
  RefreshCw,
  Award,
  Shield,
  Phone,
  Mail,
  Truck,
  Star,
  AlertTriangle,
  Edit2,
  Trash2,
  CheckCircle2
} from 'lucide-react';

const STATUS = {
  AVAILABLE: ['Available', 'text-emerald-400'],
  ON_DUTY: ['On duty', 'text-blue-400'],
  OFF_DUTY: ['Off duty', 'text-slate-500'],
  SUSPENDED: ['Suspended', 'text-red-400'],
};

const DriverManagement = () => {
  const { user } = useAuth();
  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState(null);
  const [notification, setNotification] = useState(null);

  const canManage = user?.role === 'ADMIN' || user?.role === 'FLEET_MANAGER';

  const fetchData = async () => {
    setLoading(true);
    try {
      const [dRes, sRes, vRes] = await Promise.all([
        apiClient.get('/drivers', {
          params: {
            search: search || undefined,
            status: statusFilter || undefined,
          },
        }),
        apiClient.get('/drivers/stats/summary'),
        apiClient.get('/vehicles'),
      ]);
      setDrivers(dRes.data);
      setStats(sRes.data);
      setVehicles(vRes.data);
    } catch (err) {
      console.error('Failed to load drivers', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchData();
  };

  const handleDeleteDriver = async (driverId, name) => {
    if (!window.confirm(`Are you sure you want to remove driver ${name}?`)) return;
    try {
      await apiClient.delete(`/drivers/${driverId}`);
      setDrivers((prev) => prev.filter((d) => d.id !== driverId));
      setNotification({ type: 'success', text: `Driver ${name} removed.` });
      const sRes = await apiClient.get('/drivers/stats/summary');
      setStats(sRes.data);
    } catch (err) {
      setNotification({ type: 'error', text: err.response?.data?.detail || 'Failed to delete driver.' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Drivers</h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchData}
            disabled={loading}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium rounded-xl border border-slate-700 transition-all"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>

          {canManage && (
            <button
              onClick={() => {
                setEditingDriver(null);
                setModalOpen(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-blue-600/30 transition-all"
            >
              <Plus className="w-4 h-4" /> Onboard Driver
            </button>
          )}
        </div>
      </div>

      {notification && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between text-sm ${
            notification.type === 'success'
              ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
              : 'bg-red-500/10 border border-red-500/30 text-red-300'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5" />
            <span>{notification.text}</span>
          </div>
          <button onClick={() => setNotification(null)} className="text-xs underline">Dismiss</button>
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search driver name, license, email..."
            className="w-full bg-slate-950 border border-slate-700 focus:border-blue-500 rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-slate-500 outline-none"
          />
        </form>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-slate-950 border border-slate-700 text-slate-200 text-sm rounded-xl px-3 py-2 outline-none focus:border-blue-500 cursor-pointer w-full sm:w-auto"
        >
          <option value="">All drivers</option>
          <option value="AVAILABLE">Available</option>
          <option value="ON_DUTY">On duty</option>
          <option value="OFF_DUTY">Off duty</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
      </div>

      <div className="border border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-500 border-b border-slate-800">
              <th className="px-4 py-3 font-medium">Driver</th>
              <th className="px-4 py-3 font-medium">Phone</th>
              <th className="px-4 py-3 font-medium">Licence</th>
              <th className="px-4 py-3 font-medium">Truck</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">On time</th>
              {canManage && <th className="px-4 py-3"><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody>
            {drivers.map((d) => (
              <tr key={d.id} className="border-b border-slate-800/70 last:border-0">
                <td className="px-4 py-3">
                  <div className="text-slate-100">{d.full_name}</div>
                  <div className="text-xs text-slate-500">{d.experience_years} yrs, {d.license_type.split(' ')[0]}</div>
                </td>
                <td className="px-4 py-3 text-slate-400 tabular-nums whitespace-nowrap">{d.phone}</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {d.is_license_expired ? (
                    <span className="text-red-400">Expired {d.license_expiry}</span>
                  ) : d.is_license_expiring_soon ? (
                    <span className="text-amber-300">Expires {d.license_expiry}</span>
                  ) : (
                    <span className="text-slate-500">Valid to {d.license_expiry}</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {d.assigned_vehicle_plate ? <span className="plate text-xs">{d.assigned_vehicle_plate}</span> : <span className="text-slate-600">None</span>}
                </td>
                <td className={`px-4 py-3 ${STATUS[d.status]?.[1]}`}>{STATUS[d.status]?.[0]}</td>
                <td className="px-4 py-3 text-right tabular-nums text-slate-300 whitespace-nowrap">
                  {d.total_trips ? `${d.on_time_trips} of ${d.total_trips}` : <span className="text-slate-600">No trips yet</span>}
                </td>
                {canManage && (
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button onClick={() => { setEditingDriver(d); setModalOpen(true); }} className="p-1.5 rounded-lg text-slate-400 hover:text-blue-400" aria-label={`Edit ${d.full_name}`}>
                      <Edit2 className="w-4 h-4" />
                    </button>
                    {user?.role === 'ADMIN' && (
                      <button onClick={() => handleDeleteDriver(d.id, d.full_name)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-400" aria-label={`Delete ${d.full_name}`}>
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
            {!loading && drivers.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-6 text-slate-500">No drivers match this search.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <DriverModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={fetchData}
        editingDriver={editingDriver}
        availableVehicles={vehicles}
      />
    </div>
  );
};

export default DriverManagement;
