import React, { useRef, useState } from 'react';
import {
  Download,
  FileAudio,
  Music,
  Play,
  RotateCcw,
  Square,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {
  AudioSlotKey,
  DailyScheduleItem,
  UploadedAudioMeta,
  UploadedMediaKind,
} from '../types';
import { audioEngine, NaturalVoiceName } from '../utils/audioEngine';
import { formatFileSize } from '../utils/audioStorage';

type SettingsTab = 'lagu_suara' | 'nada_bel' | 'konfigurasi';

export interface ExportedSettingsPayload {
  version: number;
  exportedAt: string;
  voiceEnabled: boolean;
  voiceName: NaturalVoiceName;
  volume: number;
  autoScheduleEnabled: boolean;
  dailySchedules: DailyScheduleItem[];
}

interface SettingsModalProps {
  isOpen: boolean;
  uploadedAudio: UploadedAudioMeta[];
  voiceEnabled: boolean;
  voiceName: NaturalVoiceName;
  volume: number;
  autoScheduleEnabled: boolean;
  dailySchedules: DailyScheduleItem[];
  onClose: () => void;
  onUploadAudio: (
    file: File,
    slot: AudioSlotKey,
    kind: UploadedMediaKind,
    customName?: string
  ) => Promise<void>;
  onDeleteAudio: (id: string) => Promise<void>;
  onImportSettings: (payload: ExportedSettingsPayload) => void;
  onResetDefaults: () => void;
}

const MAX_AUDIO_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

const CHIME_SLOTS: {
  slot: Exclude<AudioSlotKey, 'indonesia_raya' | 'library'>;
  title: string;
  desc: string;
  testFn: () => void;
}[] = [
  {
    slot: 'chime_perawat',
    title: 'Bel Panggilan Perawat',
    desc: 'Diputar saat pasien menekan bel panggilan perawat standar.',
    testFn: () => audioEngine.playChime('perawat'),
  },
  {
    slot: 'chime_medis',
    title: 'Bel Bantuan Medis',
    desc: 'Diputar saat unit membutuhkan penanganan medis segera.',
    testFn: () => audioEngine.playChime('medis'),
  },
  {
    slot: 'chime_darurat',
    title: 'Bel Darurat Kamar',
    desc: 'Diputar saat terjadi kondisi darurat di dalam kamar.',
    testFn: () => audioEngine.playChime('darurat'),
  },
  {
    slot: 'chime_code_blue',
    title: 'Sirene Code Blue',
    desc: 'Diputar berulang selama mode darurat resusitasi Code Blue aktif.',
    testFn: () => audioEngine.playChime('code_blue'),
  },
  {
    slot: 'chime_schedule',
    title: 'Bel Pembuka Pengumuman Harian',
    desc: 'Nada pembuka sebelum siaran tata tertib, jam besuk, atau Indonesia Raya.',
    testFn: () => audioEngine.playScheduleChime(),
  },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  uploadedAudio,
  voiceEnabled,
  voiceName,
  volume,
  autoScheduleEnabled,
  dailySchedules,
  onClose,
  onUploadAudio,
  onDeleteAudio,
  onImportSettings,
  onResetDefaults,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('lagu_suara');
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [busySlot, setBusySlot] = useState<string | null>(null);

  // Form unggah pustaka suara/lagu
  const [libName, setLibName] = useState('');
  const [libKind, setLibKind] = useState<UploadedMediaKind>('suara');
  const [libFile, setLibFile] = useState<File | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const libFileInputRef = useRef<HTMLInputElement | null>(null);
  const jsonFileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const anthemCustom = uploadedAudio.find((a) => a.slot === 'indonesia_raya');
  const libraryItems = uploadedAudio.filter((a) => a.slot === 'library');

  const validateAudioFile = (file: File): string | null => {
    const isAudioMime = file.type.startsWith('audio/');
    const hasAudioExt = /\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i.test(file.name);
    if (!isAudioMime && !hasAudioExt) {
      return 'Format berkas tidak didukung. Gunakan file audio (.mp3, .wav, .ogg, .m4a, .aac).';
    }
    if (file.size > MAX_AUDIO_SIZE_BYTES) {
      return 'Ukuran berkas melebihi batas maksimal 25 MB.';
    }
    return null;
  };

  const handleSlotFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    slot: AudioSlotKey,
    kind: UploadedMediaKind,
    label: string
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const err = validateAudioFile(file);
    if (err) {
      setStatusMessage({ type: 'err', text: err });
      return;
    }

    setBusySlot(slot);
    setStatusMessage(null);
    try {
      await onUploadAudio(file, slot, kind, label);
      setStatusMessage({
        type: 'ok',
        text: `Berkas "${file.name}" berhasil disimpan untuk ${label}.`,
      });
    } catch (uploadErr: unknown) {
      setStatusMessage({
        type: 'err',
        text:
          uploadErr instanceof Error
            ? uploadErr.message
            : 'Gagal menyimpan berkas audio.',
      });
    } finally {
      setBusySlot(null);
    }
  };

  const handleLibraryUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!libFile) {
      setStatusMessage({
        type: 'err',
        text: 'Pilih berkas audio (suara atau lagu) terlebih dahulu.',
      });
      return;
    }
    const err = validateAudioFile(libFile);
    if (err) {
      setStatusMessage({ type: 'err', text: err });
      return;
    }

    const displayName =
      libName.trim() || libFile.name.replace(/\.[^/.]+$/, '');
    setBusySlot('library');
    setStatusMessage(null);
    try {
      await onUploadAudio(libFile, 'library', libKind, displayName);
      setLibName('');
      setLibFile(null);
      if (libFileInputRef.current) libFileInputRef.current.value = '';
      setStatusMessage({
        type: 'ok',
        text: `"${displayName}" berhasil ditambahkan ke pustaka suara & lagu.`,
      });
    } catch (uploadErr: unknown) {
      setStatusMessage({
        type: 'err',
        text:
          uploadErr instanceof Error
            ? uploadErr.message
            : 'Gagal mengunggah berkas ke pustaka.',
      });
    } finally {
      setBusySlot(null);
    }
  };

  const handleTogglePreview = (item: UploadedAudioMeta) => {
    if (previewingId === item.id) {
      audioEngine.stopPreviewAudio();
      setPreviewingId(null);
      return;
    }
    setPreviewingId(item.id);
    audioEngine.playPreviewAudio(item.objectUrl, () => {
      setPreviewingId((cur) => (cur === item.id ? null : cur));
    });
  };

  const handleExportSettingsJson = () => {
    const payload: ExportedSettingsPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      voiceEnabled,
      voiceName,
      volume,
      autoScheduleEnabled,
      dailySchedules,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `medicall-id-pengaturan-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatusMessage({
      type: 'ok',
      text: 'Berkas pengaturan JSON berhasil diunduh.',
    });
  };

  const handleImportSettingsJson = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<ExportedSettingsPayload>;
      if (!parsed || !Array.isArray(parsed.dailySchedules)) {
        throw new Error(
          'Struktur file JSON tidak sesuai format pengaturan MediCall ID.'
        );
      }

      const validSchedules: DailyScheduleItem[] = parsed.dailySchedules.filter(
        (item): item is DailyScheduleItem =>
          Boolean(
            item &&
              typeof item.id === 'string' &&
              typeof item.time === 'string' &&
              typeof item.title === 'string' &&
              typeof item.message === 'string'
          )
      );

      if (validSchedules.length === 0) {
        throw new Error('Tidak ditemukan jadwal harian yang valid dalam file JSON.');
      }

      onImportSettings({
        version: 1,
        exportedAt: parsed.exportedAt || new Date().toISOString(),
        voiceEnabled:
          typeof parsed.voiceEnabled === 'boolean'
            ? parsed.voiceEnabled
            : voiceEnabled,
        voiceName:
          parsed.voiceName === 'Kore' ||
          parsed.voiceName === 'Zephyr' ||
          parsed.voiceName === 'Charon' ||
          parsed.voiceName === 'Puck'
            ? parsed.voiceName
            : voiceName,
        volume:
          typeof parsed.volume === 'number' &&
          parsed.volume >= 0 &&
          parsed.volume <= 1
            ? parsed.volume
            : volume,
        autoScheduleEnabled:
          typeof parsed.autoScheduleEnabled === 'boolean'
            ? parsed.autoScheduleEnabled
            : autoScheduleEnabled,
        dailySchedules: validSchedules,
      });

      setStatusMessage({
        type: 'ok',
        text: `Pengaturan berhasil diimpor (${validSchedules.length} jadwal harian dimuat).`,
      });
    } catch (importErr: unknown) {
      setStatusMessage({
        type: 'err',
        text:
          importErr instanceof Error
            ? importErr.message
            : 'Gagal membaca berkas pengaturan JSON.',
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full max-w-4xl rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden my-auto">
        {/* Header Modal */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2
              id="settings-modal-title"
              className="text-lg font-bold text-slate-900"
            >
              Pengaturan Suara, Lagu &amp; Konfigurasi
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Unggah rekaman suara pengumuman, file lagu Indonesia Raya, nada bel kustom, atau cadangkan konfigurasi JSON.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              audioEngine.stopPreviewAudio();
              setPreviewingId(null);
              onClose();
            }}
            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            aria-label="Tutup menu pengaturan"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Navigasi Tab */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('lagu_suara')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'lagu_suara'
                ? 'bg-white text-slate-900 border border-slate-200 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Lagu &amp; Rekaman Suara
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('nada_bel')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'nada_bel'
                ? 'bg-white text-slate-900 border border-slate-200 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Nada Bel &amp; Alarm
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('konfigurasi')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'konfigurasi'
                ? 'bg-white text-slate-900 border border-slate-200 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Impor / Ekspor Pengaturan
          </button>
        </div>

        {/* Konten Tab */}
        <div className="p-6 space-y-6 max-h-[68vh] overflow-y-auto">
          {statusMessage && (
            <div
              className={`rounded-xl border px-4 py-3 text-xs flex items-center justify-between gap-3 ${
                statusMessage.type === 'ok'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : 'border-red-300 bg-red-50 text-red-900'
              }`}
            >
              <span>{statusMessage.text}</span>
              <button
                type="button"
                onClick={() => setStatusMessage(null)}
                className="font-semibold underline shrink-0 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          )}

          {activeTab === 'lagu_suara' && (
            <div className="space-y-6">
              {/* Slot Indonesia Raya */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Music className="h-4 w-4 text-red-600 shrink-0" aria-hidden="true" />
                      <h3 className="text-sm font-bold text-slate-900">
                        Lagu Kebangsaan Indonesia Raya (Jadwal 10:00 WIB)
                      </h3>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      {anthemCustom
                        ? `Menggunakan berkas unggahan: ${anthemCustom.fileName} (${formatFileSize(
                            anthemCustom.sizeBytes
                          )})`
                        : 'Saat ini menggunakan melodi instrumental bawaan sistem.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {anthemCustom && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleTogglePreview(anthemCustom)}
                          className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {previewingId === anthemCustom.id ? (
                            <>
                              <Square className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
                              <span>Hentikan</span>
                            </>
                          ) : (
                            <>
                              <Play className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
                              <span>Uji Putar</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteAudio(anthemCustom.id)}
                          className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:text-red-700 hover:bg-red-50 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Pakai Bawaan</span>
                        </button>
                      </>
                    )}

                    <label className="px-3.5 py-2 rounded-lg bg-sky-700 text-white text-xs font-semibold hover:bg-sky-800 inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {busySlot === 'indonesia_raya'
                          ? 'Menyimpan...'
                          : anthemCustom
                          ? 'Ganti Lagu'
                          : 'Unggah MP3 / WAV'}
                      </span>
                      <input
                        type="file"
                        accept="audio/*,.mp3,.wav,.ogg,.m4a"
                        className="sr-only"
                        onChange={(e) =>
                          handleSlotFileChange(
                            e,
                            'indonesia_raya',
                            'lagu',
                            'Lagu Indonesia Raya'
                          )
                        }
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Unggah ke Pustaka Rekaman Suara & Lagu */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-4 py-3.5 bg-slate-50 border-b border-slate-200">
                  <h3 className="text-sm font-bold text-slate-900">
                    Pustaka Rekaman Suara &amp; Lagu Rumah Sakit
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Unggah rekaman suara pengumuman asli (mis. suara petugas/manajemen RS) atau lagu/musik relaksasi untuk dipasang ke jadwal harian.
                  </p>
                </div>

                <form
                  onSubmit={handleLibraryUpload}
                  className="p-4 border-b border-slate-200 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label
                        htmlFor="lib-kind"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Jenis Berkas
                      </label>
                      <select
                        id="lib-kind"
                        value={libKind}
                        onChange={(e) =>
                          setLibKind(e.target.value as UploadedMediaKind)
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
                      >
                        <option value="suara">Rekaman Suara / Pengumuman</option>
                        <option value="lagu">Lagu / Musik Latar</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="lib-name"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Nama Label Audio
                      </label>
                      <input
                        id="lib-name"
                        type="text"
                        value={libName}
                        onChange={(e) => setLibName(e.target.value)}
                        placeholder="Contoh: Pengumuman Jam Besuk Suara Operator RS"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-2">
                      <input
                        ref={libFileInputRef}
                        type="file"
                        accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac"
                        onChange={(e) => setLibFile(e.target.files?.[0] || null)}
                        className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-white file:text-slate-700 hover:file:bg-slate-50 cursor-pointer"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busySlot === 'library'}
                      className="px-4 py-2 rounded-lg bg-sky-700 text-white text-xs font-semibold hover:bg-sky-800 disabled:opacity-50 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {busySlot === 'library'
                          ? 'Mengunggah...'
                          : 'Unggah ke Pustaka'}
                      </span>
                    </button>
                  </div>
                </form>

                {libraryItems.length === 0 ? (
                  <div className="px-4 py-8 text-center text-xs text-slate-500">
                    Belum ada rekaman suara atau lagu yang diunggah ke pustaka.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {libraryItems.map((item) => (
                      <div
                        key={item.id}
                        className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <FileAudio
                            className="h-4 w-4 text-sky-700 mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900 truncate">
                              {item.name}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {item.kind === 'lagu' ? 'Lagu / Musik' : 'Rekaman Suara'} ·{' '}
                              {item.fileName} ·{' '}
                              <span className="font-mono tabular-nums">
                                {formatFileSize(item.sizeBytes)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleTogglePreview(item)}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            {previewingId === item.id ? (
                              <>
                                <Square className="h-3 w-3 text-red-600" aria-hidden="true" />
                                <span>Hentikan</span>
                              </>
                            ) : (
                              <>
                                <Play className="h-3 w-3 text-sky-700" aria-hidden="true" />
                                <span>Putar</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (previewingId === item.id) {
                                audioEngine.stopPreviewAudio();
                                setPreviewingId(null);
                              }
                              void onDeleteAudio(item.id);
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                            aria-label={`Hapus ${item.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'nada_bel' && (
            <div className="rounded-xl border border-slate-200 divide-y divide-slate-200">
              {CHIME_SLOTS.map((cfg) => {
                const custom = uploadedAudio.find((a) => a.slot === cfg.slot);
                return (
                  <div
                    key={cfg.slot}
                    className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <Volume2
                          className="h-4 w-4 text-sky-700 shrink-0"
                          aria-hidden="true"
                        />
                        <h3 className="text-sm font-semibold text-slate-900">
                          {cfg.title}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-600">{cfg.desc}</p>
                      <p className="text-xs text-slate-500">
                        Sumber aktif:{' '}
                        <span className="font-medium text-slate-800">
                          {custom
                            ? `${custom.fileName} (${formatFileSize(custom.sizeBytes)})`
                            : 'Nada Akustik Bawaan'}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={cfg.testFn}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Play className="h-3 w-3 text-sky-700" aria-hidden="true" />
                        <span>Uji Bunyi</span>
                      </button>

                      {custom && (
                        <button
                          type="button"
                          onClick={() => onDeleteAudio(custom.id)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:text-red-700 hover:bg-red-50 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                          <span>Bawaan</span>
                        </button>
                      )}

                      <label className="px-3 py-1.5 rounded-lg bg-sky-700 text-white text-xs font-semibold hover:bg-sky-800 inline-flex items-center gap-1.5 cursor-pointer">
                        <Upload className="h-3 w-3" aria-hidden="true" />
                        <span>
                          {busySlot === cfg.slot ? 'Menyimpan...' : 'Unggah Audio'}
                        </span>
                        <input
                          type="file"
                          accept="audio/*,.mp3,.wav,.ogg,.m4a"
                          className="sr-only"
                          onChange={(e) =>
                            handleSlotFileChange(e, cfg.slot, 'bel', cfg.title)
                          }
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'konfigurasi' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Ekspor Pengaturan ke Berkas JSON
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Simpan daftar jadwal harian, pilihan penyiar, volume, dan preferensi sistem untuk dipindahkan ke perangkat lain.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportSettingsJson}
                  className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
                >
                  <Download className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
                  <span>Unduh Pengaturan (.json)</span>
                </button>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Unggah / Impor Berkas Pengaturan (.json)
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Pulihkan jadwal pengumuman harian dan setelan audio dari berkas cadangan JSON.
                  </p>
                </div>
                <label className="px-4 py-2 rounded-lg bg-sky-700 text-white text-xs font-semibold hover:bg-sky-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Unggah Pengaturan (.json)</span>
                  <input
                    ref={jsonFileInputRef}
                    type="file"
                    accept=".json,application/json"
                    className="sr-only"
                    onChange={handleImportSettingsJson}
                  />
                </label>
              </div>

              <div className="rounded-xl border border-red-200 bg-red-50/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Kembalikan Pengaturan Awal
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Mengembalikan jadwal pengumuman harian dan pilihan penyiar ke konfigurasi bawaan.
                  </p>
                </div>
                {confirmReset ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onResetDefaults();
                        setConfirmReset(false);
                        setStatusMessage({
                          type: 'ok',
                          text: 'Pengaturan jadwal dan suara dikembalikan ke bawaan.',
                        });
                      }}
                      className="px-3.5 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
                    >
                      Ya, Reset Sekarang
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="px-4 py-2 rounded-lg border border-red-300 bg-white text-xs font-semibold text-red-700 hover:bg-red-50 whitespace-nowrap cursor-pointer shrink-0"
                  >
                    Reset ke Bawaan
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Modal */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-4">
          <span className="text-xs text-slate-500">
            Seluruh berkas suara &amp; lagu tersimpan lokal di peramban (IndexedDB) dan siap diputar otomatis.
          </span>
          <button
            type="button"
            onClick={() => {
              audioEngine.stopPreviewAudio();
              setPreviewingId(null);
              onClose();
            }}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap cursor-pointer"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
};
