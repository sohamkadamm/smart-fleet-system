import React, { useState, useEffect } from 'react';
import apiClient from '../../api/client';
import {
  Download,
  FileText,
  Truck,
  UserCheck,
  MapPin,
  Fuel,
  Wrench,
  TrendingUp
} from 'lucide-react';

const ReportsExport = () => {
  const [reports, setReports] = useState([]);
  const [downloadingId, setDownloadingId] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const reportIcons = {
    vehicles: Truck,
    drivers: UserCheck,
    trips: MapPin,
    fuel: Fuel,
    maintenance: Wrench,
    executive_monthly: TrendingUp,
  };

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const res = await apiClient.get('/reports/summary');
        setReports(res.data.available_reports);
      } catch (err) {
        console.error(err);
      }
    };
    fetchSummary();
  }, []);

  const handleDownloadCSV = async (reportId, title) => {
    setDownloadingId(reportId);
    setSuccessMsg(null);
    try {
      const response = await apiClient.get(`/reports/export/csv`, {
        params: { report_type: reportId },
        responseType: 'blob',
      });

      // Trigger browser file download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `smart_fleet_${reportId}_report.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      setSuccessMsg(`Downloaded ${title}.`);
    } catch (err) {
      console.error('Failed to download report', err);
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1>Reports</h1>
        <p className="mt-3 max-w-2xl">Download any part of the fleet's data as a spreadsheet (CSV). Amounts are in rupees.</p>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl border border-emerald-500/30 flex items-center justify-between text-emerald-300 text-sm">
          <span>{successMsg}</span>
          <button onClick={() => setSuccessMsg(null)} className="text-xs underline">Dismiss</button>
        </div>
      )}

      <ul className="border border-slate-800 rounded-xl divide-y divide-slate-800 max-w-3xl">
        {reports.map((r) => {
          const Icon = reportIcons[r.id] || FileText;
          const isDownloading = downloadingId === r.id;
          return (
            <li key={r.id} className="flex items-center gap-4 px-5 py-4">
              <Icon className="w-5 h-5 text-slate-500 flex-shrink-0" aria-hidden="true" />
              <div className="flex-1 min-w-0">
                <div className="text-slate-100 font-medium">{r.title}</div>
                <div className="text-sm text-slate-500">{r.description}</div>
              </div>
              <button
                onClick={() => handleDownloadCSV(r.id, r.title)}
                disabled={isDownloading}
                className="flex items-center gap-1.5 text-sm text-blue-400 hover:text-blue-300 disabled:opacity-50 whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                {isDownloading ? 'Preparing…' : 'Download CSV'}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default ReportsExport;
