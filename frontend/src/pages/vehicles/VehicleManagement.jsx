import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import apiClient from '../../api/client';
import VehicleModal from '../../components/vehicles/VehicleModal';
import { Plus, Search, RefreshCw, AlertTriangle, Edit2, Trash2, CheckCircle2 } from 'lucide-react';

const STATUS = {
  AVAILABLE: ['Available', 'text-emerald-400'],
  ON_TRIP: ['On trip', 'text-blue-400'],
  IN_MAINTENANCE: ['In workshop', 'text-amber-300'],
  DECOMMISSIONED: ['Retired', 'text-slate-500'],
};
const FUEL = { ELECTRIC: 'EV', CNG: 'CNG' };
const pretty = (s) => s.charAt(0) + s.slice(1).toLowerCase();

const VehicleManagement = () => {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [fuelFilter, setFuelFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [notification, setNotification] = useState(null);

  const canManage = user?.role === 'ADMIN' || user?.role === 'FLEET_MANAGER';
  const canDelete = user?.role === 'ADMIN';

  const fetchData = async () => {
    setLoading(true);
    try {
      const [vehiclesRes, statsRes] = await Promise.all([
        apiClient.get('/vehicles', {
          params: {
            search: search || undefined,
            status: statusFilter || undefined,
            fuel_type: fuelFilter || undefined,
            vehicle_type: typeFilter || undefined,
          },
        }),
        apiClient.get('/vehicles/stats/summary'),
      ]);
      setVehicles(vehiclesRes.data);
      setStats(statsRes.data);
    } catch (err) {
      console.error('Failed to fetch vehicle data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [statusFilter, fuelFilter, typeFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchData();
  };

  const handleOpenAddModal = () => {
    setEditingVehicle(null);
    setModalOpen(true);
  };

  const handleOpenEditModal = (vehicle) => {
    setEditingVehicle(vehicle);
    setModalOpen(true);
  };

  const handleQuickStatusChange = async (vehicleId, newStatus) => {
    try {
      const res = await apiClient.patch(`/vehicles/${vehicleId}/status`, { status: newStatus });
      setVehicles((prev) => prev.map((v) => (v.id === vehicleId ? res.data : v)));
      setNotification({ type: 'success', text: `Vehicle status updated to ${newStatus}` });
      // Refresh summary stats
      const statsRes = await apiClient.get('/vehicles/stats/summary');
      setStats(statsRes.data);
    } catch (err) {
      setNotification({ type: 'error', text: err.response?.data?.detail || 'Failed to update status.' });
    }
  };

  const handleDeleteVehicle = async (vehicleId, plate) => {
    if (!window.confirm(`Are you sure you want to permanently delete vehicle ${plate} from the fleet?`)) {
      return;
    }
    try {
      await apiClient.delete(`/vehicles/${vehicleId}`);
      setVehicles((prev) => prev.filter((v) => v.id !== vehicleId));
      setNotification({ type: 'success', text: `Vehicle ${plate} removed from fleet.` });
      const statsRes = await apiClient.get('/vehicles/stats/summary');
      setStats(statsRes.data);
    } catch (err) {
      setNotification({ type: 'error', text: err.response?.data?.detail || 'Failed to delete vehicle.' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1>Vehicles</h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchData}
            disabled={loading}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium rounded-xl border border-slate-700 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          {canManage && (
            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-blue-600/30 transition-all"
            >
              <Plus className="w-4 h-4" />
              Add Vehicle
            </button>
          )}
        </div>
      </div>

      {/* Notification Toast */}
      {notification && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between text-sm ${
            notification.type === 'success'
              ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
              : 'bg-red-500/10 border border-red-500/30 text-red-300'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 flex-shrink-0" />
            )}
            <span>{notification.text}</span>
          </div>
          <button onClick={() => setNotification(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search plate, VIN, make or model..."
            className="w-full bg-slate-950 border border-slate-700 focus:border-blue-500 rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-slate-500 outline-none"
          />
        </form>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-950 border border-slate-700 text-slate-200 text-sm rounded-xl px-3 py-2 outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="">All Statuses</option>
            <option value="AVAILABLE">Available</option>
            <option value="ON_TRIP">On Trip</option>
            <option value="IN_MAINTENANCE">In workshop</option>
            <option value="DECOMMISSIONED">Retired</option>
          </select>

          {/* Fuel Filter */}
          <select
            value={fuelFilter}
            onChange={(e) => setFuelFilter(e.target.value)}
            className="bg-slate-950 border border-slate-700 text-slate-200 text-sm rounded-xl px-3 py-2 outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="">All Fuels</option>
            <option value="DIESEL">Diesel</option>
            <option value="ELECTRIC">Electric (EV)</option>
            <option value="PETROL">Petrol</option>
            <option value="CNG">CNG</option>
            <option value="HYBRID">Hybrid</option>
          </select>

          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-slate-950 border border-slate-700 text-slate-200 text-sm rounded-xl px-3 py-2 outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="">All Categories</option>
            <option value="TRUCK">Trucks</option>
            <option value="VAN">Delivery Vans</option>
            <option value="TRAILER">Trailers</option>
            <option value="PICKUP">Pickups</option>
            <option value="CONTAINER">Containers</option>
          </select>
        </div>
      </div>

      <div className="border border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-500 border-b border-slate-800">
              <th className="px-4 py-3 font-medium">Truck</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium text-right">Payload</th>
              <th className="px-4 py-3 font-medium text-right">Odometer</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Papers</th>
              {canManage && <th className="px-4 py-3"><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody>
            {vehicles.map((v) => (
              <tr key={v.id} className="border-b border-slate-800/70 last:border-0">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="plate text-xs">{v.license_plate}</span>
                    <span className="text-slate-200">{v.make} {v.model}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-400 whitespace-nowrap">{pretty(v.vehicle_type)}, {FUEL[v.fuel_type] || pretty(v.fuel_type)}</td>
                <td className="px-4 py-3 text-right text-slate-300 tabular-nums whitespace-nowrap">{v.max_payload_kg.toLocaleString('en-IN')} kg</td>
                <td className="px-4 py-3 text-right text-slate-400 tabular-nums whitespace-nowrap">{Math.round(v.odometer_km).toLocaleString('en-IN')} km</td>
                <td className="px-4 py-3">
                  {canManage && v.status !== 'ON_TRIP' ? (
                    <select
                      value={v.status}
                      onChange={(e) => handleQuickStatusChange(v.id, e.target.value)}
                      aria-label={`Status of ${v.license_plate}`}
                      className={`bg-transparent border border-slate-800 hover:border-slate-600 rounded-lg px-2 py-1 outline-none cursor-pointer ${STATUS[v.status][1]}`}
                    >
                      <option value="AVAILABLE">Available</option>
                      <option value="IN_MAINTENANCE">In workshop</option>
                      <option value="DECOMMISSIONED">Retired</option>
                    </select>
                  ) : (
                    <span className={`px-2 ${STATUS[v.status][1]}`}>{STATUS[v.status][0]}</span>
                  )}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {v.is_insurance_expired || v.is_puc_expired ? (
                    <span className="text-red-400">{v.is_insurance_expired ? 'Insurance' : 'PUC'} expired</span>
                  ) : v.is_compliance_warning ? (
                    <span className="text-amber-300">Renew by {[v.insurance_expiry, v.puc_expiry].filter(Boolean).sort()[0]}</span>
                  ) : (
                    <span className="text-slate-500">Valid</span>
                  )}
                </td>
                {canManage && (
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button onClick={() => handleOpenEditModal(v)} className="p-1.5 rounded-lg text-slate-400 hover:text-blue-400" aria-label={`Edit ${v.license_plate}`}>
                      <Edit2 className="w-4 h-4" />
                    </button>
                    {canDelete && (
                      <button onClick={() => handleDeleteVehicle(v.id, v.license_plate)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-400" aria-label={`Delete ${v.license_plate}`}>
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
            {!loading && vehicles.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-6 text-slate-500">No vehicles match these filters.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Dialog */}
      <VehicleModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={fetchData}
        editingVehicle={editingVehicle}
      />
    </div>
  );
};

export default VehicleManagement;
