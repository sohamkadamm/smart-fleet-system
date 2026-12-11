import React, { useState, useEffect } from 'react';
import { utc } from '../../utils/time';
import { useAuth } from '../../context/AuthContext';
import apiClient from '../../api/client';
import {
  Navigation,
  CheckCircle2,
  Clock,
  MapPin,
  Calendar,
  Phone,
  Mail,
  ShieldCheck,
  AlertTriangle,
  Play,
  CheckSquare,
  Award,
  Truck,
  TrendingUp,
  Send,
  Loader2,
  X
} from 'lucide-react';

// "Mumbai (JNPT Port ...)" -> "Mumbai"
const city = (hub) => hub.split(' (')[0];

const TripRoute = ({ trip, big }) => (
  <div>
    <div className={`${big ? 'text-2xl font-display font-bold' : 'text-lg'} text-slate-100`}>
      {city(trip.origin)} <span className="text-slate-500">to</span> {city(trip.destination)}
    </div>
    <div className="mt-1 text-sm text-slate-500">
      {Math.round(trip.distance_km).toLocaleString('en-IN')} km, {trip.cargo_type}, {trip.cargo_weight_kg.toLocaleString('en-IN')} kg
    </div>
    <div className="mt-0.5 text-xs text-slate-600">{trip.origin} to {trip.destination}</div>
  </div>
);

const DriverDashboard = () => {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);
  const [scorecard, setScorecard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Issue Report Modal
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [issueForm, setIssueForm] = useState({ title: '', message: '' });
  const [reportSuccess, setReportSuccess] = useState(false);
  const [reportSubmitting, setReportSubmitting] = useState(false);

  const fetchDriverData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [tripsRes, scorecardRes] = await Promise.allSettled([
        apiClient.get('/trips/my'),
        apiClient.get('/performance/my')
      ]);

      if (tripsRes.status === 'fulfilled') {
        setTrips(tripsRes.value.data || []);
      }
      if (scorecardRes.status === 'fulfilled') {
        setScorecard(scorecardRes.value.data || null);
      }
    } catch (err) {
      setError('Unable to load driver data. Please refresh.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDriverData();
  }, []);

  const handleUpdateStatus = async (tripId, newStatus) => {
    try {
      setActionLoading(true);
      await apiClient.patch(`/trips/${tripId}/status`, { status: newStatus });
      await fetchDriverData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update trip status.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReportIssue = async (e) => {
    e.preventDefault();
    if (!issueForm.title.trim() || !issueForm.message.trim()) return;

    try {
      setReportSubmitting(true);
      await apiClient.post('/notifications/report-issue', issueForm);
      setReportSuccess(true);
      setIssueForm({ title: '', message: '' });
      setTimeout(() => {
        setReportSuccess(false);
        setIsReportModalOpen(false);
      }, 1500);
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to submit report.');
    } finally {
      setReportSubmitting(false);
    }
  };

  const activeTrip = trips.find(t => t.status === 'IN_TRANSIT');
  const scheduledTrips = trips.filter(t => t.status === 'SCHEDULED');
  const pastTrips = trips.filter(t => t.status === 'DELIVERED' || t.status === 'CANCELLED');

  return (
    <div className="space-y-10 max-w-4xl">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1>Hello, {(user?.full_name || 'Driver').split(' ')[0]}</h1>
          <p className="mt-3">
            {scorecard?.assigned_vehicle
              ? <>Your truck <span className="plate text-xs ml-1.5 align-middle">{scorecard.assigned_vehicle}</span></>
              : 'Your truck is assigned with each trip.'}
          </p>
        </div>
        <button
          onClick={() => setIsReportModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm text-amber-300 border border-amber-500/40 hover:bg-amber-500/10"
        >
          <AlertTriangle className="w-4 h-4" /> Report a problem
        </button>
      </div>

      {loading ? (
        <div className="flex items-center gap-3 text-slate-400 text-sm py-10">
          <Loader2 className="w-5 h-5 animate-spin" /> Loading your trips…
        </div>
      ) : error ? (
        <div className="p-5 border border-red-500/30 rounded-xl text-red-300 text-sm">{error}</div>
      ) : (
        <>
          <section>
            <h2>On the road</h2>
            {activeTrip ? (
              <div className="mt-4 border border-blue-400/40 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <TripRoute trip={activeTrip} big />
                <button
                  disabled={actionLoading}
                  onClick={() => handleUpdateStatus(activeTrip.id, 'DELIVERED')}
                  className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-blue-400 hover:bg-blue-300 text-slate-950 disabled:opacity-50"
                >
                  <CheckSquare className="w-5 h-5" /> Mark delivered
                </button>
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-500">No trip in progress. Start your next trip below when you leave.</p>
            )}
          </section>

          <section>
            <h2>Next up</h2>
            {scheduledTrips.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">Nothing scheduled. Your manager will assign your next trip.</p>
            ) : (
              <ul className="mt-4 border border-slate-800 rounded-xl divide-y divide-slate-800">
                {scheduledTrips.map((trip) => (
                  <li key={trip.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex gap-6">
                      <div className="w-24 flex-shrink-0">
                        <div className="text-slate-100 tabular-nums">
                          {trip.scheduled_departure ? utc(trip.scheduled_departure).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'Not set'}
                        </div>
                        <div className="text-sm text-slate-500 tabular-nums">
                          {trip.scheduled_departure && utc(trip.scheduled_departure).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                      <TripRoute trip={trip} />
                    </div>
                    <button
                      disabled={actionLoading || Boolean(activeTrip)}
                      title={activeTrip ? 'Finish your current trip first' : undefined}
                      onClick={() => handleUpdateStatus(trip.id, 'IN_TRANSIT')}
                      className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm border border-slate-700 text-slate-200 hover:border-blue-400 hover:text-blue-400 disabled:opacity-40 disabled:hover:border-slate-700 disabled:hover:text-slate-200"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" /> Start trip
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {pastTrips.length > 0 && (
            <section>
              <h2>Delivered</h2>
              <table className="mt-4 w-full text-sm">
                <tbody>
                  {pastTrips.slice(0, 5).map((trip) => (
                    <tr key={trip.id} className="border-b border-slate-800/70 last:border-0">
                      <td className="py-3 pr-4 text-slate-400 tabular-nums whitespace-nowrap">
                        {trip.actual_arrival ? utc(trip.actual_arrival).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '–'}
                      </td>
                      <td className="py-3 pr-4 text-slate-200">{city(trip.origin)} to {city(trip.destination)}</td>
                      <td className="py-3 pr-4 text-right text-slate-400 tabular-nums">{Math.round(trip.distance_km).toLocaleString('en-IN')} km</td>
                      <td className={`py-3 text-right ${trip.status === 'DELIVERED' ? 'text-slate-500' : 'text-red-400'}`}>
                        {trip.status === 'DELIVERED' ? 'Delivered' : 'Cancelled'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </>
      )}

      {/* Report Issue Modal */}
      {isReportModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl relative">
            <button
              onClick={() => setIsReportModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-400" />
                Report Fleet or Route Issue
              </h3>
              <p className="text-xs text-slate-400">
                Notify fleet managers immediately regarding mechanical breakdowns, route delays, or checkpoint problems.
              </p>
            </div>

            {reportSuccess ? (
              <div className="p-4 bg-emerald-950/60 border border-emerald-500/40 rounded-xl text-center space-y-1">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                <p className="text-sm font-bold text-emerald-200">Alert Dispatched to Fleet Managers</p>
              </div>
            ) : (
              <form onSubmit={handleReportIssue} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Issue Subject</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Engine Temperature High, Highway Blockage"
                    value={issueForm.title}
                    onChange={(e) => setIssueForm({ ...issueForm, title: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Details & Location</label>
                  <textarea
                    required
                    rows="3"
                    placeholder="Describe vehicle condition, exact highway km mark, or assistance needed..."
                    value={issueForm.message}
                    onChange={(e) => setIssueForm({ ...issueForm, message: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsReportModalOpen(false)}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={reportSubmitting}
                    className="flex items-center gap-1.5 px-5 py-2 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-all disabled:opacity-50"
                  >
                    {reportSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    <span>Submit Alert</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default DriverDashboard;
