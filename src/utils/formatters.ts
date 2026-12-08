import { LogEventType, ScheduleCategory } from '../types';

export function formatDurationMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatTimeHHMMSS(timestamp: number): string {
  const d = new Date(timestamp);
  return d.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function formatTimeHHMM(timestamp: number): string {
  const d = new Date(timestamp);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatDateYYYYMMDD(timestamp: number): string {
  const d = new Date(timestamp);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatHumanDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs} dtk`;
  return `${mins} mnt ${secs} dtk`;
}

export function getCallLabel(status: LogEventType | 'normal'): string {
  switch (status) {
    case 'normal':
      return 'Normal';
    case 'perawat':
      return 'Panggilan Perawat';
    case 'medis':
      return 'Bantuan Medis';
    case 'darurat':
      return 'Darurat Kamar';
    case 'code_blue':
      return 'CODE BLUE';
    case 'pengumuman':
      return 'Pengumuman Terjadwal';
    case 'lagu_nasional':
      return 'Lagu Indonesia Raya';
  }
}

export function getScheduleCategoryLabel(category: ScheduleCategory): string {
  switch (category) {
    case 'peraturan':
      return 'Peraturan RS';
    case 'besuk':
      return 'Jam Besuk';
    case 'indonesia_raya':
      return 'Lagu Kebangsaan';
    case 'umum':
      return 'Pengumuman Umum';
  }
}
