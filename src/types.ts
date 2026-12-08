export type WardName = 'Melati' | 'Mawar' | 'ICU' | 'IGD';

export type CallStatus =
  | 'normal'
  | 'perawat'
  | 'medis'
  | 'darurat'
  | 'code_blue';

export type LogEventType =
  | Exclude<CallStatus, 'normal'>
  | 'pengumuman'
  | 'lagu_nasional';

export type ScheduleCategory =
  | 'peraturan'
  | 'besuk'
  | 'indonesia_raya'
  | 'umum';

export type AudioSlotKey =
  | 'indonesia_raya'
  | 'chime_schedule'
  | 'chime_perawat'
  | 'chime_medis'
  | 'chime_darurat'
  | 'chime_code_blue'
  | 'library';

export type UploadedMediaKind = 'suara' | 'lagu' | 'bel';

export interface StoredAudioRecord {
  id: string;
  slot: AudioSlotKey;
  kind: UploadedMediaKind;
  name: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: number;
  blob: Blob;
}

export interface UploadedAudioMeta {
  id: string;
  slot: AudioSlotKey;
  kind: UploadedMediaKind;
  name: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: number;
  objectUrl: string;
}

export interface DailyScheduleItem {
  id: string;
  time: string; // Format "HH:MM"
  title: string;
  category: ScheduleCategory;
  message: string;
  playAnthem?: boolean;
  customAudioId?: string | null;
  enabled: boolean;
  lastTriggeredDate?: string | null; // Format "YYYY-MM-DD"
}

export interface BedUnit {
  id: string;
  ward: WardName;
  room: string;
  bed: string;
  patientName: string;
  diagnosis: string;
  status: CallStatus;
  calledAt: number | null;
}

export interface ActivityLogItem {
  id: string;
  timestamp: number;
  ward: WardName | 'Semua Area';
  room: string;
  bed: string;
  patientName: string;
  callType: LogEventType;
  responseSeconds: number;
  statusText: string;
  note: string;
}

export interface ResusChecklistItem {
  id: string;
  label: string;
  detail: string;
  checked: boolean;
  checkedAt: string | null;
}

export interface CodeBlueSession {
  unitId: string;
  ward: WardName;
  room: string;
  bed: string;
  patientName: string;
  startedAt: number;
  sirenMuted: boolean;
  note: string;
  checklist: ResusChecklistItem[];
}
