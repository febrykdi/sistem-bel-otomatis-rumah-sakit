import React from 'react';
import {
  CheckSquare,
  HeartPulse,
  MapPin,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BedUnit, CodeBlueSession } from '../types';
import { formatDurationMMSS, formatTimeHHMMSS } from '../utils/formatters';

interface CodeBlueModalProps {
  session: CodeBlueSession;
  units: BedUnit[];
  nowMs: number;
  onChangeLocation: (unitId: string) => void;
  onToggleSirenMute: () => void;
  onToggleChecklist: (itemId: string) => void;
  onUpdateNote: (note: string) => void;
  onMinimize: () => void;
  onEndSession: () => void;
}

export const CodeBlueModal: React.FC<CodeBlueModalProps> = ({
  session,
  units,
  nowMs,
  onChangeLocation,
  onToggleSirenMute,
  onToggleChecklist,
  onUpdateNote,
  onMinimize,
  onEndSession,
}) => {
  const elapsedSeconds = Math.max(0, Math.floor((nowMs - session.startedAt) / 1000));
  const completedCount = session.checklist.filter((item) => item.checked).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="code-blue-title"
    >
      <div className="w-full max-w-3xl rounded-2xl bg-white border-2 border-red-600 code-blue-frame overflow-hidden my-auto">
        {/* Header Darurat Merah Mencolok */}
        <div className="bg-red-600 text-white px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-red-700 border border-red-400/50 shrink-0">
              <HeartPulse className="h-7 w-7 text-white" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold tracking-wider text-red-100">
                PERINGATAN RESUSITASI DARURAT
              </p>
              <h2 id="code-blue-title" className="text-2xl font-bold tracking-tight">
                CODE BLUE AKTIF
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-left sm:text-right">
              <div className="text-xs text-red-100">Durasi Respons Tim</div>
              <div className="text-3xl font-bold font-mono tabular-nums tracking-tight">
                {formatDurationMMSS(elapsedSeconds)}
              </div>
            </div>
          </div>
        </div>

        {/* Informasi Lokasi & Pemilih Unit */}
        <div className="px-6 py-4 bg-red-50 border-b border-red-200 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-red-800 mb-1">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Lokasi Kejadian</span>
            </div>
            <div className="text-base font-bold text-slate-900">
              Bangsal {session.ward} · {session.room} · {session.bed}
            </div>
            <div className="text-xs text-slate-700 mt-0.5">
              Pasien: <span className="font-semibold">{session.patientName}</span> · Dipicu pukul{' '}
              <span className="font-mono tabular-nums font-semibold">
                {formatTimeHHMMSS(session.startedAt)}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="code-blue-unit-select"
              className="text-xs font-medium text-slate-700"
            >
              Ubah / Pilih Unit Lokasi Darurat
            </label>
            <select
              id="code-blue-unit-select"
              value={session.unitId}
              onChange={(e) => onChangeLocation(e.target.value)}
              className="w-full rounded-lg border border-red-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-600"
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  Bangsal {u.ward} — {u.room} ({u.bed}) · {u.patientName}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Kontrol Sirene & Checklist Protokol RJP / ACLS */}
        <div className="px-6 py-5 space-y-5 max-h-[60vh] overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Checklist Protokol Cepat RJP / ACLS
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Tandai langkah resusitasi yang telah dilaksanakan ({completedCount} dari{' '}
                {session.checklist.length} langkah selesai)
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleSirenMute}
              className={`px-3 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                session.sirenMuted
                  ? 'border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200'
                  : 'border-red-300 bg-red-50 text-red-800 hover:bg-red-100'
              }`}
            >
              {session.sirenMuted ? (
                <>
                  <VolumeX className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Sirene Dibisukan (Aktifkan Lagi)</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Bisukan Sirene Sementara</span>
                </>
              )}
            </button>
          </div>

          <div className="space-y-2">
            {session.checklist.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onToggleChecklist(item.id)}
                className={`w-full text-left p-3 rounded-xl border transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                  item.checked
                    ? 'bg-emerald-50/70 border-emerald-300 text-slate-900'
                    : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-900'
                }`}
              >
                <div className="flex items-start gap-3">
                  {item.checked ? (
                    <CheckSquare
                      className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <Square
                      className="h-5 w-5 text-slate-400 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  )}
                  <div>
                    <div
                      className={`text-sm font-semibold ${
                        item.checked ? 'text-emerald-950' : 'text-slate-900'
                      }`}
                    >
                      {item.label}
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">{item.detail}</div>
                  </div>
                </div>
                {item.checkedAt && (
                  <span className="font-mono tabular-nums text-xs font-medium text-emerald-700 shrink-0">
                    {item.checkedAt}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Catatan Penanganan Code Blue */}
          <div>
            <label
              htmlFor="code-blue-note"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Catatan Kejadian / Kondisi Akhir Pasien
            </label>
            <input
              id="code-blue-note"
              type="text"
              value={session.note}
              onChange={(e) => onUpdateNote(e.target.value)}
              placeholder="Contoh: ROSC tercapai pada menit ke-4, pasien distabilkan untuk transfer ICU."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-600"
            />
          </div>
        </div>

        {/* Footer Aksi */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={onMinimize}
            className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
          >
            Tutup Sementara (Tetap Aktif)
          </button>
          <button
            type="button"
            onClick={onEndSession}
            className="px-5 py-2.5 rounded-lg bg-red-600 text-white text-sm font-bold hover:bg-red-700 transition-colors whitespace-nowrap cursor-pointer"
          >
            Akhiri Code Blue &amp; Catat Log
          </button>
        </div>
      </div>
    </div>
  );
};
