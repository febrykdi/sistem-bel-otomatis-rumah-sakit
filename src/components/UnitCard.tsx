import React from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  HeartPulse,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { BedUnit, CallStatus } from '../types';
import { formatDurationMMSS, formatTimeHHMMSS, getCallLabel } from '../utils/formatters';

interface UnitCardProps {
  unit: BedUnit;
  nowMs: number;
  onTriggerCall: (unitId: string, type: Exclude<CallStatus, 'normal' | 'code_blue'>) => void;
  onTriggerCodeBlue: (unitId: string) => void;
  onResolveCall: (unitId: string) => void;
}

export const UnitCard: React.FC<UnitCardProps> = ({
  unit,
  nowMs,
  onTriggerCall,
  onTriggerCodeBlue,
  onResolveCall,
}) => {
  const isNormal = unit.status === 'normal';
  const isCodeBlue = unit.status === 'code_blue';
  const elapsedSeconds =
    unit.calledAt !== null ? Math.max(0, Math.floor((nowMs - unit.calledAt) / 1000)) : 0;

  const surfaceStyles: Record<CallStatus, string> = {
    normal: 'bg-white border-slate-200',
    perawat: 'bg-sky-50/70 border-sky-300',
    medis: 'bg-amber-50/75 border-amber-300',
    darurat: 'bg-rose-50/85 border-rose-300',
    code_blue: 'bg-red-50 border-red-500',
  };

  const statusTextStyles: Record<CallStatus, string> = {
    normal: 'text-emerald-700',
    perawat: 'text-sky-800',
    medis: 'text-amber-800',
    darurat: 'text-rose-800',
    code_blue: 'text-red-700 font-bold',
  };

  const renderStatusIcon = () => {
    switch (unit.status) {
      case 'normal':
        return <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />;
      case 'perawat':
        return <BellRing className="h-4 w-4 text-sky-600 shrink-0" aria-hidden="true" />;
      case 'medis':
        return <Stethoscope className="h-4 w-4 text-amber-600 shrink-0" aria-hidden="true" />;
      case 'darurat':
        return <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" aria-hidden="true" />;
      case 'code_blue':
        return <HeartPulse className="h-4 w-4 text-red-600 shrink-0" aria-hidden="true" />;
    }
  };

  return (
    <article
      className={`rounded-xl border p-4 transition-colors duration-150 flex flex-col justify-between gap-4 ${surfaceStyles[unit.status]}`}
    >
      <div className="space-y-3">
        {/* Baris Identitas Lokasi & Status */}
        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-200/80">
          <div className="text-xs font-medium text-slate-600 flex items-center flex-wrap gap-x-1.5 gap-y-0.5">
            <span className="text-slate-900 font-semibold">{unit.ward}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{unit.room}</span>
            <span aria-hidden="true">·</span>
            <span>{unit.bed}</span>
          </div>
          <div className={`inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 ${statusTextStyles[unit.status]}`}>
            {renderStatusIcon()}
            <span>{getCallLabel(unit.status)}</span>
          </div>
        </div>

        {/* Informasi Pasien */}
        <div>
          <h3 className="text-base font-semibold text-slate-900 leading-snug">
            {unit.patientName}
          </h3>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            {unit.diagnosis}
          </p>
        </div>

        {/* Penanda Waktu Panggilan Aktif */}
        {!isNormal && unit.calledAt !== null && (
          <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200/70">
            <span className="text-slate-600">
              Panggilan masuk{' '}
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {formatTimeHHMMSS(unit.calledAt)}
              </span>
            </span>
            <span className="font-mono tabular-nums font-semibold text-slate-900">
              +{formatDurationMMSS(elapsedSeconds)}
            </span>
          </div>
        )}
      </div>

      {/* Tombol Simulasi & Tindakan Perawat */}
      <div className="pt-2 border-t border-slate-200/80 space-y-2">
        {isNormal ? (
          <>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => onTriggerCall(unit.id, 'perawat')}
                className="px-2 py-2 text-xs font-medium rounded-lg border border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100 transition-colors whitespace-nowrap truncate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 cursor-pointer"
                title="Simulasikan Panggilan Perawat"
              >
                Perawat
              </button>
              <button
                type="button"
                onClick={() => onTriggerCall(unit.id, 'medis')}
                className="px-2 py-2 text-xs font-medium rounded-lg border border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100 transition-colors whitespace-nowrap truncate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 cursor-pointer"
                title="Simulasikan Bantuan Medis"
              >
                Medis
              </button>
              <button
                type="button"
                onClick={() => onTriggerCall(unit.id, 'darurat')}
                className="px-2 py-2 text-xs font-medium rounded-lg border border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100 transition-colors whitespace-nowrap truncate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 cursor-pointer"
                title="Simulasikan Darurat Kamar"
              >
                Darurat
              </button>
            </div>
            <button
              type="button"
              onClick={() => onTriggerCodeBlue(unit.id)}
              className="w-full py-2 px-3 text-xs font-semibold rounded-lg border border-red-200 bg-white text-red-700 hover:bg-red-600 hover:text-white hover:border-red-600 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 cursor-pointer"
            >
              <HeartPulse className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Aktifkan Code Blue</span>
            </button>
          </>
        ) : (
          <div className="space-y-1.5">
            {!isCodeBlue && (
              <button
                type="button"
                onClick={() => onResolveCall(unit.id)}
                className="w-full py-2 px-3 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Tangani / Selesai</span>
              </button>
            )}
            <div className="grid grid-cols-2 gap-1.5">
              {unit.status !== 'darurat' && !isCodeBlue && (
                <button
                  type="button"
                  onClick={() => onTriggerCall(unit.id, 'darurat')}
                  className="py-1.5 px-2.5 text-xs font-medium rounded-lg border border-rose-300 bg-white text-rose-800 hover:bg-rose-100 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 cursor-pointer"
                >
                  Eskalasi Darurat
                </button>
              )}
              <button
                type="button"
                onClick={() => onTriggerCodeBlue(unit.id)}
                className={`py-1.5 px-2.5 text-xs font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 cursor-pointer ${
                  unit.status === 'darurat' || isCodeBlue ? 'col-span-2' : ''
                }`}
              >
                <HeartPulse className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{isCodeBlue ? 'Buka Panel Code Blue' : 'Code Blue'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
};
