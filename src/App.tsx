import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bell,
  Download,
  HeartPulse,
  Music,
  Radio,
  Search,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ActivityLogTable } from './components/ActivityLogTable';
import { CodeBlueModal } from './components/CodeBlueModal';
import { DailySchedulePanel } from './components/DailySchedulePanel';
import {
  ExportedSettingsPayload,
  SettingsModal,
} from './components/SettingsModal';
import { UnitCard } from './components/UnitCard';
import {
  INITIAL_DAILY_SCHEDULES,
  INITIAL_LOGS,
  INITIAL_UNITS,
  createInitialChecklist,
} from './data/initialUnits';
import {
  ActivityLogItem,
  AudioSlotKey,
  BedUnit,
  CallStatus,
  CodeBlueSession,
  DailyScheduleItem,
  UploadedAudioMeta,
  UploadedMediaKind,
  WardName,
} from './types';
import { audioEngine, NaturalVoiceName } from './utils/audioEngine';
import {
  deleteAudioRecord,
  listStoredAudio,
  saveAudioRecord,
} from './utils/audioStorage';
import {
  formatDateYYYYMMDD,
  formatDurationMMSS,
  formatHumanDuration,
  formatTimeHHMM,
  formatTimeHHMMSS,
} from './utils/formatters';

type WardFilter = 'Semua' | WardName;
type StatusFilter = 'Semua' | 'Aktif' | 'Normal';

const WARD_OPTIONS: WardFilter[] = ['Semua', 'Melati', 'Mawar', 'ICU', 'IGD'];
const SCHEDULE_STORAGE_KEY = 'medicall_id_daily_schedules_v1';
const AUTO_SCHEDULE_STORAGE_KEY = 'medicall_id_auto_schedule_enabled_v1';
const VOICE_NAME_STORAGE_KEY = 'medicall_id_voice_name_v1';

const NATURAL_VOICE_OPTIONS: { id: NaturalVoiceName; label: string }[] = [
  { id: 'Kore', label: 'Penyiar: Ibu Kore (Hangat)' },
  { id: 'Zephyr', label: 'Penyiar: Ibu Zephyr (Lembut)' },
  { id: 'Charon', label: 'Penyiar: Bapak Charon (Tenang)' },
  { id: 'Puck', label: 'Penyiar: Bapak Puck (Ramah)' },
];

function loadSavedVoiceName(): NaturalVoiceName {
  try {
    const raw = window.localStorage.getItem(VOICE_NAME_STORAGE_KEY);
    if (
      raw === 'Kore' ||
      raw === 'Zephyr' ||
      raw === 'Charon' ||
      raw === 'Puck'
    ) {
      return raw;
    }
  } catch {
    // Abaikan
  }
  return 'Kore';
}

function loadSavedSchedules(): DailyScheduleItem[] {
  try {
    const raw = window.localStorage.getItem(SCHEDULE_STORAGE_KEY);
    if (!raw) return INITIAL_DAILY_SCHEDULES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // Abaikan error penyimpanan lokal
  }
  return INITIAL_DAILY_SCHEDULES;
}

function loadAutoScheduleEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(AUTO_SCHEDULE_STORAGE_KEY);
    if (raw === 'false') return false;
  } catch {
    // Abaikan error penyimpanan lokal
  }
  return true;
}

export default function App() {
  const [units, setUnits] = useState<BedUnit[]>(INITIAL_UNITS);
  const [logs, setLogs] = useState<ActivityLogItem[]>(INITIAL_LOGS);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Jadwal Pengumuman Otomatis Harian
  const [dailySchedules, setDailySchedules] = useState<DailyScheduleItem[]>(
    loadSavedSchedules
  );
  const [autoScheduleEnabled, setAutoScheduleEnabled] = useState<boolean>(
    loadAutoScheduleEnabled
  );
  const [isPlayingAnthem, setIsPlayingAnthem] = useState(false);

  // Filter & Pencarian
  const [wardFilter, setWardFilter] = useState<WardFilter>('Semua');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  // Kontrol Audio Global
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceName, setVoiceName] = useState<NaturalVoiceName>(loadSavedVoiceName);
  const [volume, setVolume] = useState(0.8);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [uploadedAudio, setUploadedAudio] = useState<UploadedAudioMeta[]>([]);

  // Sesi Code Blue
  const [codeBlueSession, setCodeBlueSession] =
    useState<CodeBlueSession | null>(null);
  const [codeBlueModalOpen, setCodeBlueModalOpen] = useState(false);

  const sirenMutedRef = useRef(false);
  const uploadedAudioRef = useRef<UploadedAudioMeta[]>([]);

  // Ticker 1 detik untuk timer real-time
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Muat berkas suara & lagu unggahan dari IndexedDB
  useEffect(() => {
    let active = true;
    listStoredAudio()
      .then((items) => {
        if (!active) {
          items.forEach((i) => URL.revokeObjectURL(i.objectUrl));
          return;
        }
        uploadedAudioRef.current = items;
        setUploadedAudio(items);
        audioEngine.setUploadedAudioLibrary(items);
      })
      .catch(() => {
        // IndexedDB tidak tersedia
      });

    return () => {
      active = false;
      uploadedAudioRef.current.forEach((i) => URL.revokeObjectURL(i.objectUrl));
    };
  }, []);

  useEffect(() => {
    uploadedAudioRef.current = uploadedAudio;
    audioEngine.setUploadedAudioLibrary(uploadedAudio);
  }, [uploadedAudio]);

  useEffect(() => {
    audioEngine.setSpeechListener(setIsSpeaking);
    audioEngine.setAnthemListener(setIsPlayingAnthem);
    audioEngine.setErrorListener((msg) => setTtsNotice(msg));
    return () => {
      audioEngine.setSpeechListener(null);
      audioEngine.setAnthemListener(null);
      audioEngine.setErrorListener(null);
      audioEngine.stopAnthem();
      audioEngine.stopPreviewAudio();
      audioEngine.stopCodeBlueLoop();
    };
  }, []);

  useEffect(() => {
    audioEngine.setVoiceEnabled(voiceEnabled);
  }, [voiceEnabled]);

  useEffect(() => {
    audioEngine.setVoiceName(voiceName);
    try {
      window.localStorage.setItem(VOICE_NAME_STORAGE_KEY, voiceName);
    } catch {
      // Abaikan
    }
  }, [voiceName]);

  useEffect(() => {
    audioEngine.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SCHEDULE_STORAGE_KEY,
        JSON.stringify(dailySchedules)
      );
    } catch {
      // Abaikan jika storage penuh
    }
  }, [dailySchedules]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        AUTO_SCHEDULE_STORAGE_KEY,
        String(autoScheduleEnabled)
      );
    } catch {
      // Abaikan
    }
  }, [autoScheduleEnabled]);

  // Penjadwal Otomatis Harian (mengecek setiap perubahan menit / detik terhadap HH:MM)
  useEffect(() => {
    if (!autoScheduleEnabled || codeBlueSession) return;

    const currentHHMM = formatTimeHHMM(nowMs);
    const todayStr = formatDateYYYYMMDD(nowMs);

    const dueItems = dailySchedules.filter(
      (item) =>
        item.enabled &&
        item.time === currentHHMM &&
        item.lastTriggeredDate !== todayStr
    );

    if (dueItems.length === 0) return;

    const dueIds = new Set(dueItems.map((d) => d.id));
    setDailySchedules((prev) =>
      prev.map((item) =>
        dueIds.has(item.id) ? { ...item, lastTriggeredDate: todayStr } : item
      )
    );

    dueItems.forEach((item) => {
      audioEngine.triggerScheduledBroadcast(item);
      const broadcastLog: ActivityLogItem = {
        id: `log-sch-${Date.now()}-${item.id}`,
        timestamp: Date.now(),
        ward: 'Semua Area',
        room: 'Sentral PA',
        bed: '—',
        patientName: item.title,
        callType: item.playAnthem ? 'lagu_nasional' : 'pengumuman',
        responseSeconds: 0,
        statusText: `Otomatis (${item.time} WIB)`,
        note: item.message,
      };
      setLogs((prev) => [broadcastLog, ...prev]);
    });
  }, [nowMs, autoScheduleEnabled, codeBlueSession, dailySchedules]);

  // Statistik Ringkas & SLA (hanya menghitung respons panggilan pasien/darurat)
  const stats = useMemo(() => {
    const total = units.length;
    const normalCount = units.filter((u) => u.status === 'normal').length;
    const activeUnits = units.filter((u) => u.status !== 'normal');
    const perawatCount = activeUnits.filter((u) => u.status === 'perawat').length;
    const medisCount = activeUnits.filter((u) => u.status === 'medis').length;
    const daruratCount = activeUnits.filter((u) => u.status === 'darurat').length;

    const clinicalLogs = logs.filter(
      (item) =>
        item.callType !== 'pengumuman' && item.callType !== 'lagu_nasional'
    );

    const avgSeconds =
      clinicalLogs.length > 0
        ? Math.round(
            clinicalLogs.reduce((acc, item) => acc + item.responseSeconds, 0) /
              clinicalLogs.length
          )
        : 0;

    return {
      total,
      normalCount,
      activeCount: activeUnits.length,
      perawatCount,
      medisCount,
      daruratCount,
      clinicalCount: clinicalLogs.length,
      avgSeconds,
    };
  }, [units, logs]);

  // Daftar unit terfilter
  const filteredUnits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return units.filter((unit) => {
      if (wardFilter !== 'Semua' && unit.ward !== wardFilter) return false;
      if (statusFilter === 'Aktif' && unit.status === 'normal') return false;
      if (statusFilter === 'Normal' && unit.status !== 'normal') return false;

      if (q.length > 0) {
        const haystack =
          `${unit.patientName} ${unit.room} ${unit.bed} ${unit.ward} ${unit.diagnosis}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [units, wardFilter, statusFilter, searchQuery]);

  const handleTriggerCall = (
    unitId: string,
    callType: Exclude<CallStatus, 'normal' | 'code_blue'>
  ) => {
    const target = units.find((u) => u.id === unitId);
    if (!target) return;

    const triggeredAt = Date.now();
    setUnits((prev) =>
      prev.map((u) =>
        u.id === unitId
          ? {
              ...u,
              status: callType,
              calledAt: triggeredAt,
            }
          : u
      )
    );
    setNowMs(triggeredAt);

    audioEngine.announceCall(callType, target.ward, target.room, target.bed);
  };

  const handleResolveCall = (unitId: string) => {
    const target = units.find((u) => u.id === unitId);
    if (!target || target.status === 'normal') return;

    const resolvedAt = Date.now();
    const responseSeconds = target.calledAt
      ? Math.max(1, Math.round((resolvedAt - target.calledAt) / 1000))
      : 1;

    const callType = target.status as Exclude<CallStatus, 'normal'>;
    const withinSla = responseSeconds <= 180;

    const defaultNoteMap: Record<
      Exclude<CallStatus, 'normal' | 'code_blue'>,
      string
    > = {
      perawat: 'Perawat jaga tiba di kamar pasien dan memenuhi kebutuhan pasien.',
      medis: 'Evaluasi klinis dan tindakan medis awal telah diberikan.',
      darurat:
        'Penanganan darurat kamar diselesaikan, kondisi pasien terpantau stabil.',
    };

    const newLog: ActivityLogItem = {
      id: `log-${resolvedAt}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: resolvedAt,
      ward: target.ward,
      room: target.room,
      bed: target.bed,
      patientName: target.patientName,
      callType,
      responseSeconds,
      statusText: withinSla
        ? 'Ditangani (Sesuai SLA)'
        : 'Ditangani (Melebihi SLA 3 mnt)',
      note:
        callType === 'code_blue'
          ? 'Penanganan Code Blue selesai.'
          : defaultNoteMap[callType],
    };

    setLogs((prev) => [newLog, ...prev]);
    setUnits((prev) =>
      prev.map((u) =>
        u.id === unitId ? { ...u, status: 'normal', calledAt: null } : u
      )
    );
  };

  const handleTriggerCodeBlue = (preferredUnitId?: string) => {
    if (codeBlueSession) {
      if (preferredUnitId && preferredUnitId !== codeBlueSession.unitId) {
        handleChangeCodeBlueLocation(preferredUnitId);
      }
      setCodeBlueModalOpen(true);
      return;
    }

    const fallbackUnit =
      units.find((u) => u.id === preferredUnitId) ||
      units.find((u) => u.status === 'darurat') ||
      units.find((u) => u.ward === 'IGD') ||
      units[0];

    if (!fallbackUnit) return;

    const startedAt = Date.now();
    sirenMutedRef.current = false;

    const newSession: CodeBlueSession = {
      unitId: fallbackUnit.id,
      ward: fallbackUnit.ward,
      room: fallbackUnit.room,
      bed: fallbackUnit.bed,
      patientName: fallbackUnit.patientName,
      startedAt,
      sirenMuted: false,
      note: '',
      checklist: createInitialChecklist(),
    };

    setUnits((prev) =>
      prev.map((u) =>
        u.id === fallbackUnit.id
          ? { ...u, status: 'code_blue', calledAt: startedAt }
          : u
      )
    );
    setCodeBlueSession(newSession);
    setCodeBlueModalOpen(true);
    setNowMs(startedAt);

    audioEngine.startCodeBlueLoop(
      fallbackUnit.ward,
      fallbackUnit.room,
      fallbackUnit.bed,
      () => sirenMutedRef.current
    );
  };

  const handleChangeCodeBlueLocation = (newUnitId: string) => {
    if (!codeBlueSession) return;
    const target = units.find((u) => u.id === newUnitId);
    if (!target) return;

    const oldUnitId = codeBlueSession.unitId;
    setUnits((prev) =>
      prev.map((u) => {
        if (u.id === oldUnitId)
          return { ...u, status: 'normal', calledAt: null };
        if (u.id === newUnitId)
          return {
            ...u,
            status: 'code_blue',
            calledAt: codeBlueSession.startedAt,
          };
        return u;
      })
    );

    setCodeBlueSession((prev) =>
      prev
        ? {
            ...prev,
            unitId: target.id,
            ward: target.ward,
            room: target.room,
            bed: target.bed,
            patientName: target.patientName,
          }
        : null
    );

    audioEngine.startCodeBlueLoop(
      target.ward,
      target.room,
      target.bed,
      () => sirenMutedRef.current
    );
  };

  const handleToggleSirenMute = () => {
    setCodeBlueSession((prev) => {
      if (!prev) return null;
      const nextMuted = !prev.sirenMuted;
      sirenMutedRef.current = nextMuted;
      if (nextMuted) {
        audioEngine.stopSpeech();
      } else {
        audioEngine.startCodeBlueLoop(
          prev.ward,
          prev.room,
          prev.bed,
          () => sirenMutedRef.current
        );
      }
      return { ...prev, sirenMuted: nextMuted };
    });
  };

  const handleToggleChecklist = (itemId: string) => {
    const timeLabel = formatTimeHHMMSS(Date.now());
    setCodeBlueSession((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        checklist: prev.checklist.map((item) =>
          item.id === itemId
            ? {
                ...item,
                checked: !item.checked,
                checkedAt: !item.checked ? timeLabel : null,
              }
            : item
        ),
      };
    });
  };

  const handleEndCodeBlue = () => {
    if (!codeBlueSession) return;
    audioEngine.stopCodeBlueLoop();
    sirenMutedRef.current = false;

    const endedAt = Date.now();
    const durationSec = Math.max(
      1,
      Math.round((endedAt - codeBlueSession.startedAt) / 1000)
    );
    const doneItems = codeBlueSession.checklist.filter((c) => c.checked);
    const checklistSummary =
      doneItems.length > 0
        ? `Protokol selesai (${doneItems.length}/${codeBlueSession.checklist.length}): ${doneItems
            .map((c) => c.label)
            .join('; ')}.`
        : `Belum ada item checklist yang ditandai (${codeBlueSession.checklist.length} langkah tersedia).`;

    const userNote = codeBlueSession.note.trim();
    const combinedNote = userNote
      ? `${userNote} — ${checklistSummary}`
      : checklistSummary;

    const newLog: ActivityLogItem = {
      id: `log-cb-${endedAt}`,
      timestamp: endedAt,
      ward: codeBlueSession.ward,
      room: codeBlueSession.room,
      bed: codeBlueSession.bed,
      patientName: codeBlueSession.patientName,
      callType: 'code_blue',
      responseSeconds: durationSec,
      statusText: `Code Blue Selesai (${doneItems.length}/${codeBlueSession.checklist.length} protokol)`,
      note: combinedNote,
    };

    setLogs((prev) => [newLog, ...prev]);
    setUnits((prev) =>
      prev.map((u) =>
        u.id === codeBlueSession.unitId
          ? { ...u, status: 'normal', calledAt: null }
          : u
      )
    );
    setCodeBlueSession(null);
    setCodeBlueModalOpen(false);
  };

  // Handler Jadwal Harian
  const handleTriggerScheduleNow = (item: DailyScheduleItem) => {
    audioEngine.triggerScheduledBroadcast(item);
    const broadcastLog: ActivityLogItem = {
      id: `log-sch-manual-${Date.now()}`,
      timestamp: Date.now(),
      ward: 'Semua Area',
      room: 'Sentral PA',
      bed: '—',
      patientName: item.title,
      callType: item.playAnthem ? 'lagu_nasional' : 'pengumuman',
      responseSeconds: 0,
      statusText: `Siaran Manual (${item.time} WIB)`,
      note: item.message,
    };
    setLogs((prev) => [broadcastLog, ...prev]);
  };

  const handlePlayAnthemDirect = () => {
    audioEngine.playIndonesiaRaya();
    const broadcastLog: ActivityLogItem = {
      id: `log-anthem-${Date.now()}`,
      timestamp: Date.now(),
      ward: 'Semua Area',
      room: 'Sentral PA',
      bed: '—',
      patientName: 'Pemutaran Lagu Kebangsaan Indonesia Raya',
      callType: 'lagu_nasional',
      responseSeconds: 0,
      statusText: 'Diputar Manual',
      note: 'Instrumental Lagu Kebangsaan Indonesia Raya (W.R. Supratman) diputar ke seluruh area.',
    };
    setLogs((prev) => [broadcastLog, ...prev]);
  };

  const handleAddSchedule = (
    newItem: Omit<DailyScheduleItem, 'id' | 'lastTriggeredDate'>
  ) => {
    const created: DailyScheduleItem = {
      ...newItem,
      id: `sch-${Date.now()}`,
      lastTriggeredDate: null,
    };
    setDailySchedules((prev) => [...prev, created]);
  };

  const handleUploadAudio = async (
    file: File,
    slot: AudioSlotKey,
    kind: UploadedMediaKind,
    customName?: string
  ) => {
    const saved = await saveAudioRecord({
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      slot,
      kind,
      name: customName || file.name.replace(/\.[^/.]+$/, ''),
      fileName: file.name,
      mimeType: file.type || 'audio/mpeg',
      sizeBytes: file.size,
      createdAt: Date.now(),
      blob: file,
    });

    setUploadedAudio((prev) => {
      if (slot !== 'library') {
        prev
          .filter((item) => item.slot === slot)
          .forEach((old) => URL.revokeObjectURL(old.objectUrl));
        return [saved, ...prev.filter((item) => item.slot !== slot)];
      }
      return [saved, ...prev];
    });
  };

  const handleDeleteAudio = async (id: string) => {
    await deleteAudioRecord(id);
    setUploadedAudio((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.objectUrl);
      return prev.filter((item) => item.id !== id);
    });
    setDailySchedules((prev) =>
      prev.map((sch) =>
        sch.customAudioId === id ? { ...sch, customAudioId: null } : sch
      )
    );
  };

  const handleImportSettings = (payload: ExportedSettingsPayload) => {
    setVoiceEnabled(payload.voiceEnabled);
    setVoiceName(payload.voiceName);
    setVolume(payload.volume);
    setAutoScheduleEnabled(payload.autoScheduleEnabled);
    setDailySchedules(payload.dailySchedules);
  };

  const handleResetDefaults = () => {
    setVoiceEnabled(true);
    setVoiceName('Kore');
    setVolume(0.8);
    setAutoScheduleEnabled(true);
    setDailySchedules(INITIAL_DAILY_SCHEDULES);
  };

  const codeBlueElapsed = codeBlueSession
    ? Math.max(0, Math.floor((nowMs - codeBlueSession.startedAt) / 1000))
    : 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Header 3-Zona */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0 shrink-0">
            <a
              href="#top"
              className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            >
              MediCall ID
            </a>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="#ringkasan"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Ringkasan SLA
            </a>
            <a
              href="#monitor-unit"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Monitor Bangsal
            </a>
            <a
              href="#jadwal-harian"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Jadwal Harian
            </a>
            <a
              href="#log-riwayat"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Log Riwayat
            </a>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Pengaturan
            </button>
            <a
              href="/medicall-id.html"
              download="medicall-id.html"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>HTML Tunggal</span>
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleTriggerCodeBlue()}
              className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs sm:text-sm font-bold hover:bg-red-700 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 cursor-pointer"
            >
              <HeartPulse className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {codeBlueSession
                  ? `CODE BLUE (${formatDurationMMSS(codeBlueElapsed)})`
                  : 'CODE BLUE'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Banner Code Blue aktif jika modal ditutup sementara */}
      {codeBlueSession && !codeBlueModalOpen && (
        <div className="bg-red-600 text-white">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs sm:text-sm font-semibold flex items-center gap-2">
              <HeartPulse className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                CODE BLUE AKTIF di Bangsal {codeBlueSession.ward} ·{' '}
                {codeBlueSession.room} · {codeBlueSession.bed} (
                {codeBlueSession.patientName}) — Durasi{' '}
                <span className="font-mono tabular-nums font-bold">
                  {formatDurationMMSS(codeBlueElapsed)}
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setCodeBlueModalOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-white text-red-700 text-xs font-bold hover:bg-red-50 whitespace-nowrap cursor-pointer"
            >
              Buka Panel Code Blue
            </button>
          </div>
        </div>
      )}

      {/* Banner Status saat Lagu Indonesia Raya sedang diputar */}
      {isPlayingAnthem && !codeBlueSession && (
        <div className="bg-slate-900 text-white border-b border-slate-800">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs sm:text-sm font-medium flex items-center gap-2">
              <Music className="h-4 w-4 text-red-400 shrink-0" aria-hidden="true" />
              <span>
                Sedang Memutar: <strong className="font-semibold">Lagu Kebangsaan Indonesia Raya</strong> (Sentral Audio Rumah Sakit)
              </span>
            </div>
            <button
              type="button"
              onClick={() => audioEngine.stopAnthem()}
              className="px-3 py-1.5 rounded-lg bg-white text-slate-900 text-xs font-semibold hover:bg-slate-100 whitespace-nowrap cursor-pointer"
            >
              Hentikan Pemutaran
            </button>
          </div>
        </div>
      )}

      <main
        id="top"
        className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6"
      >
        {/* Subheader Identitas Nurse Station & Kontrol Audio Global */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                <Radio className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Sistem Aktif</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>Ruang Perawat (Nurse Station)</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-slate-800">
                {formatTimeHHMMSS(nowMs)} WIB
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Sistem Bel Panggilan Pasien &amp; Peringatan Darurat Rumah Sakit
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Pemantauan bangsal rawat inap, ICU, IGD, serta siaran pengumuman terjadwal harian berbahasa Indonesia.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-200 shrink-0">
            <button
              type="button"
              onClick={() => setVoiceEnabled((v) => !v)}
              className={`px-3 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                voiceEnabled
                  ? 'border-sky-300 bg-sky-50 text-sky-900 hover:bg-sky-100'
                  : 'border-slate-300 bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {voiceEnabled ? (
                <>
                  <Volume2 className="h-4 w-4 text-sky-700 shrink-0" aria-hidden="true" />
                  <span>Suara Otomatis: Aktif</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
                  <span>Suara Otomatis: Nonaktif</span>
                </>
              )}
            </button>

            <div className="flex items-center gap-2">
              <label htmlFor="voice-persona" className="sr-only">
                Pilihan Suara Penyiar
              </label>
              <select
                id="voice-persona"
                value={voiceName}
                onChange={(e) => {
                  setVoiceName(e.target.value as NaturalVoiceName);
                  setTtsNotice(null);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 cursor-pointer"
              >
                {NATURAL_VOICE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50">
              <label
                htmlFor="master-volume"
                className="text-xs font-medium text-slate-600 whitespace-nowrap"
              >
                Volume
              </label>
              <input
                id="master-volume"
                type="range"
                min={0}
                max={100}
                value={Math.round(volume * 100)}
                onChange={(e) => setVolume(Number(e.target.value) / 100)}
                className="w-20 accent-sky-600 cursor-pointer"
              />
              <span className="font-mono tabular-nums text-xs font-semibold text-slate-800 w-9 text-right">
                {Math.round(volume * 100)}%
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setTtsNotice(null);
                audioEngine.testAudio();
              }}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <Bell className="h-3.5 w-3.5 text-sky-700 shrink-0" aria-hidden="true" />
              <span>Uji Suara &amp; Bel</span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <Settings className="h-3.5 w-3.5 text-slate-600 shrink-0" aria-hidden="true" />
              <span>Pengaturan</span>
            </button>

            {(isSpeaking || isPlayingAnthem) && (
              <button
                type="button"
                onClick={() => {
                  audioEngine.stopSpeech();
                  audioEngine.stopAnthem();
                }}
                className="px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap cursor-pointer transition-colors"
              >
                Hentikan Suara
              </button>
            )}
          </div>
        </section>

        {ttsNotice && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-950">
            <span>{ttsNotice}</span>
            <button
              type="button"
              onClick={() => setTtsNotice(null)}
              className="font-semibold underline hover:text-amber-800 cursor-pointer shrink-0"
            >
              Tutup
            </button>
          </div>
        )}

        {/* Ringkasan Statistik & SLA */}
        <section
          id="ringkasan"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-medium text-slate-500">Unit Normal</div>
            <div className="mt-1.5 flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono tabular-nums text-emerald-700">
                {stats.normalCount}
              </span>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                dari {stats.total} unit
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Kondisi terpantau tenang tanpa panggilan
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-medium text-slate-500">
              Panggilan Aktif
            </div>
            <div className="mt-1.5 flex items-baseline justify-between">
              <span
                className={`text-2xl font-bold font-mono tabular-nums ${
                  stats.activeCount > 0 ? 'text-amber-700' : 'text-slate-900'
                }`}
              >
                {stats.activeCount}
              </span>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {stats.perawatCount}P · {stats.medisCount}M · {stats.daruratCount}D
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Perawat / Bantuan Medis / Darurat Kamar
            </p>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              codeBlueSession
                ? 'border-red-400 bg-red-50'
                : 'border-slate-200 bg-white'
            }`}
          >
            <div className="text-xs font-medium text-slate-500">
              Status Code Blue
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span
                className={`text-xl font-bold tracking-tight ${
                  codeBlueSession ? 'text-red-700' : 'text-slate-900'
                }`}
              >
                {codeBlueSession ? 'AKTIF' : 'Siaga'}
              </span>
              {codeBlueSession && (
                <span className="font-mono tabular-nums text-lg font-bold text-red-700">
                  {formatDurationMMSS(codeBlueElapsed)}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 mt-1 truncate">
              {codeBlueSession
                ? `${codeBlueSession.ward} · ${codeBlueSession.room} · ${codeBlueSession.bed}`
                : 'Tidak ada aktivasi resusitasi darurat'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-medium text-slate-500">
              Rata-rata Respons (SLA)
            </div>
            <div className="mt-1.5 flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono tabular-nums text-sky-700">
                {stats.clinicalCount > 0
                  ? formatHumanDuration(stats.avgSeconds)
                  : '—'}
              </span>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                Target &lt; 3 mnt
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Berdasarkan {stats.clinicalCount} panggilan pasien selesai
            </p>
          </div>
        </section>

        {/* Filter Bangsal, Status & Grid Unit */}
        <section
          id="monitor-unit"
          className="rounded-xl border border-slate-200 bg-white p-4 space-y-4"
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-500 mr-1.5">
                Bangsal:
              </span>
              <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {WARD_OPTIONS.map((ward) => {
                  const count =
                    ward === 'Semua'
                      ? units.length
                      : units.filter((u) => u.ward === ward).length;
                  const active = wardFilter === ward;
                  return (
                    <button
                      key={ward}
                      type="button"
                      onClick={() => setWardFilter(ward)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {ward === 'Semua' ? 'Semua Bangsal' : ward}{' '}
                      <span className="font-mono tabular-nums text-slate-400">
                        ({count})
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
                {(
                  [
                    { id: 'Semua', label: 'Semua' },
                    { id: 'Aktif', label: 'Panggilan Aktif' },
                    { id: 'Normal', label: 'Normal' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStatusFilter(item.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      statusFilter === item.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="relative min-w-[240px]">
                <Search
                  className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama pasien, kamar, bed..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
            </div>
          </div>

          {filteredUnits.length === 0 ? (
            <div className="py-12 text-center border-t border-slate-100">
              <Activity
                className="h-6 w-6 text-slate-400 mx-auto mb-2"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-slate-800">
                Tidak ada unit kamar yang cocok dengan filter
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Ubah kata kunci pencarian atau pilih filter bangsal lainnya.
              </p>
              <button
                type="button"
                onClick={() => {
                  setWardFilter('Semua');
                  setStatusFilter('Semua');
                  setSearchQuery('');
                }}
                className="mt-3 px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pt-1">
              {filteredUnits.map((unit) => (
                <UnitCard
                  key={unit.id}
                  unit={unit}
                  nowMs={nowMs}
                  onTriggerCall={handleTriggerCall}
                  onTriggerCodeBlue={handleTriggerCodeBlue}
                  onResolveCall={handleResolveCall}
                />
              ))}
            </div>
          )}
        </section>

        {/* Jadwal Pengumuman Otomatis Harian */}
        <DailySchedulePanel
          schedules={dailySchedules}
          uploadedLibrary={uploadedAudio.filter((a) => a.slot === 'library')}
          hasCustomAnthem={uploadedAudio.some((a) => a.slot === 'indonesia_raya')}
          autoScheduleEnabled={autoScheduleEnabled}
          isPlayingAnthem={isPlayingAnthem}
          nowMs={nowMs}
          onToggleAutoSchedule={() => setAutoScheduleEnabled((v) => !v)}
          onToggleItemEnabled={(id) =>
            setDailySchedules((prev) =>
              prev.map((item) =>
                item.id === id ? { ...item, enabled: !item.enabled } : item
              )
            )
          }
          onAssignAudio={(scheduleId, customAudioId) =>
            setDailySchedules((prev) =>
              prev.map((item) =>
                item.id === scheduleId ? { ...item, customAudioId } : item
              )
            )
          }
          onTriggerNow={handleTriggerScheduleNow}
          onPlayAnthemOnly={handlePlayAnthemDirect}
          onStopAnthem={() => audioEngine.stopAnthem()}
          onAddSchedule={handleAddSchedule}
          onDeleteSchedule={(id) =>
            setDailySchedules((prev) => prev.filter((item) => item.id !== id))
          }
          onOpenSettings={() => setSettingsOpen(true)}
        />

        {/* Log Riwayat Aktivitas & Respons */}
        <ActivityLogTable logs={logs} onClearLogs={() => setLogs([])} />
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 mt-8">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            MediCall ID — Sistem Nurse Call &amp; Code Blue Rumah Sakit
          </span>
          <a
            href="/medicall-id.html"
            download="medicall-id.html"
            className="font-semibold text-sky-700 hover:text-sky-800 hover:underline inline-flex items-center gap-1.5"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Unduh Versi Satu File HTML (Offline)</span>
          </a>
        </div>
      </footer>

      {codeBlueSession && codeBlueModalOpen && (
        <CodeBlueModal
          session={codeBlueSession}
          units={units}
          nowMs={nowMs}
          onChangeLocation={handleChangeCodeBlueLocation}
          onToggleSirenMute={handleToggleSirenMute}
          onToggleChecklist={handleToggleChecklist}
          onUpdateNote={(note) =>
            setCodeBlueSession((prev) => (prev ? { ...prev, note } : null))
          }
          onMinimize={() => setCodeBlueModalOpen(false)}
          onEndSession={handleEndCodeBlue}
        />
      )}

      <SettingsModal
        isOpen={settingsOpen}
        uploadedAudio={uploadedAudio}
        voiceEnabled={voiceEnabled}
        voiceName={voiceName}
        volume={volume}
        autoScheduleEnabled={autoScheduleEnabled}
        dailySchedules={dailySchedules}
        onClose={() => setSettingsOpen(false)}
        onUploadAudio={handleUploadAudio}
        onDeleteAudio={handleDeleteAudio}
        onImportSettings={handleImportSettings}
        onResetDefaults={handleResetDefaults}
      />
    </div>
  );
}
