import React, { useState } from 'react';
import { Check, ClipboardCopy, Download, Trash2 } from 'lucide-react';
import { ActivityLogItem } from '../types';
import {
  formatHumanDuration,
  formatTimeHHMMSS,
  getCallLabel,
} from '../utils/formatters';

interface ActivityLogTableProps {
  logs: ActivityLogItem[];
  onClearLogs: () => void;
}

export const ActivityLogTable: React.FC<ActivityLogTableProps> = ({
  logs,
  onClearLogs,
}) => {
  const [copied, setCopied] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleCopySummary = async () => {
    if (logs.length === 0) return;
    const header = 'RINGKASAN LOG AKTIVITAS NURSE STATION — MEDICALL ID\n';
    const lines = logs.map((item) => {
      const time = formatTimeHHMMSS(item.timestamp);
      const jenis = getCallLabel(item.callType);
      const dur = formatHumanDuration(item.responseSeconds);
      return `[${time}] Bangsal ${item.ward} · ${item.room} · ${item.bed} (${item.patientName}) | ${jenis} | Respons: ${dur} | ${item.statusText} | Catatan: ${item.note}`;
    });
    const text = header + lines.join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleExportCsv = () => {
    if (logs.length === 0) return;
    const rows = [
      [
        'Waktu Kejadian',
        'Bangsal',
        'Kamar',
        'Bed',
        'Pasien',
        'Jenis Panggilan',
        'Waktu Respons (Detik)',
        'Status',
        'Catatan Penanganan',
      ],
      ...logs.map((item) => [
        formatTimeHHMMSS(item.timestamp),
        item.ward,
        item.room,
        item.bed,
        item.patientName,
        getCallLabel(item.callType),
        String(item.responseSeconds),
        item.statusText,
        item.note,
      ]),
    ];

    const csvContent =
      '\uFEFF' +
      rows
        .map((r) =>
          r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
        )
        .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `medicall-id-log-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getTypeColor = (type: ActivityLogItem['callType']) => {
    switch (type) {
      case 'perawat':
        return 'text-sky-700 font-semibold';
      case 'medis':
        return 'text-amber-700 font-semibold';
      case 'darurat':
        return 'text-rose-700 font-semibold';
      case 'code_blue':
        return 'text-red-700 font-bold';
      case 'pengumuman':
        return 'text-slate-800 font-semibold';
      case 'lagu_nasional':
        return 'text-red-700 font-semibold';
    }
  };

  return (
    <section
      id="log-riwayat"
      className="rounded-xl border border-slate-200 bg-white overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Log Riwayat Aktivitas &amp; Respons
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Catatan kejadian panggilan pasien, waktu respons tim perawat, dan ringkasan Code Blue
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={logs.length === 0}
            onClick={handleCopySummary}
            className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                <span className="text-emerald-700">Ringkasan Tersalin</span>
              </>
            ) : (
              <>
                <ClipboardCopy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Salin Ringkasan</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={logs.length === 0}
            onClick={handleExportCsv}
            className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Ekspor CSV</span>
          </button>

          {confirmClear ? (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onClearLogs();
                  setConfirmClear(false);
                }}
                className="px-3 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 whitespace-nowrap cursor-pointer transition-colors"
              >
                Konfirmasi Hapus
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap cursor-pointer transition-colors"
              >
                Batal
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={logs.length === 0}
              onClick={() => setConfirmClear(true)}
              className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:text-red-700 hover:border-red-200 hover:bg-red-50 disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Bersihkan Log</span>
            </button>
          )}
        </div>
      </div>

      {logs.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-semibold text-slate-800">
            Belum ada catatan riwayat panggilan
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Setiap panggilan yang ditangani atau sesi Code Blue yang diakhiri akan tercatat di sini secara otomatis.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4 whitespace-nowrap">Waktu Kejadian</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Lokasi &amp; Pasien</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Jenis Panggilan</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">Waktu Respons</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                <th className="py-2.5 px-4">Catatan Penanganan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {logs.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/75 transition-colors">
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {formatTimeHHMMSS(item.timestamp)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {item.callType === 'pengumuman' || item.callType === 'lagu_nasional' ? (
                      <>
                        <div className="font-semibold text-slate-900">
                          {item.ward} · {item.room}
                        </div>
                        <div className="text-slate-500">{item.patientName}</div>
                      </>
                    ) : (
                      <>
                        <div className="font-semibold text-slate-900">
                          {item.ward} · {item.room} · {item.bed}
                        </div>
                        <div className="text-slate-500">{item.patientName}</div>
                      </>
                    )}
                  </td>
                  <td className={`py-3 px-4 whitespace-nowrap ${getTypeColor(item.callType)}`}>
                    {getCallLabel(item.callType)}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-right font-semibold text-slate-900 whitespace-nowrap">
                    {item.callType === 'pengumuman' || item.callType === 'lagu_nasional'
                      ? '—'
                      : formatHumanDuration(item.responseSeconds)}
                  </td>
                  <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                    {item.statusText}
                  </td>
                  <td className="py-3 px-4 text-slate-600 min-w-[240px]">
                    {item.note}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
