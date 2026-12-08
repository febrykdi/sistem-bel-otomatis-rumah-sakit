import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  Music,
  Play,
  Plus,
  Square,
  Trash2,
} from 'lucide-react';
import { DailyScheduleItem, ScheduleCategory } from '../types';
import { formatTimeHHMM, getScheduleCategoryLabel } from '../utils/formatters';

interface DailySchedulePanelProps {
  schedules: DailyScheduleItem[];
  autoScheduleEnabled: boolean;
  isPlayingAnthem: boolean;
  nowMs: number;
  onToggleAutoSchedule: () => void;
  onToggleItemEnabled: (id: string) => void;
  onTriggerNow: (item: DailyScheduleItem) => void;
  onPlayAnthemOnly: () => void;
  onStopAnthem: () => void;
  onAddSchedule: (item: Omit<DailyScheduleItem, 'id' | 'lastTriggeredDate'>) => void;
  onDeleteSchedule: (id: string) => void;
}

export const DailySchedulePanel: React.FC<DailySchedulePanelProps> = ({
  schedules,
  autoScheduleEnabled,
  isPlayingAnthem,
  nowMs,
  onToggleAutoSchedule,
  onToggleItemEnabled,
  onTriggerNow,
  onPlayAnthemOnly,
  onStopAnthem,
  onAddSchedule,
  onDeleteSchedule,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTime, setNewTime] = useState('08:30');
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<ScheduleCategory>('umum');
  const [newMessage, setNewMessage] = useState('');
  const [formError, setFormError] = useState('');

  const sortedSchedules = useMemo(
    () => [...schedules].sort((a, b) => a.time.localeCompare(b.time)),
    [schedules]
  );

  const nextSchedule = useMemo(() => {
    const curHHMM = formatTimeHHMM(nowMs);
    const activeOnes = sortedSchedules.filter((s) => s.enabled);
    if (activeOnes.length === 0) return null;
    return activeOnes.find((s) => s.time > curHHMM) || activeOnes[0];
  }, [sortedSchedules, nowMs]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    const message = newMessage.trim();
    if (!newTime || !title || !message) {
      setFormError('Lengkapi jam, judul, dan teks pengumuman terlebih dahulu.');
      return;
    }
    onAddSchedule({
      time: newTime,
      title,
      category: newCategory,
      message,
      playAnthem: newCategory === 'indonesia_raya',
      enabled: true,
    });
    setNewTitle('');
    setNewMessage('');
    setFormError('');
    setShowAddForm(false);
  };

  return (
    <section
      id="jadwal-harian"
      className="rounded-xl border border-slate-200 bg-white overflow-hidden"
    >
      {/* Header Jadwal Harian */}
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h2 className="text-base font-bold text-slate-900">
              Jadwal Pengumuman Otomatis Harian
            </h2>
            {nextSchedule && autoScheduleEnabled && (
              <>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs text-slate-600">
                  Berikutnya:{' '}
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {nextSchedule.time} WIB
                  </span>{' '}
                  ({nextSchedule.title})
                </span>
              </>
            )}
          </div>
          <p className="text-xs text-slate-600">
            Siaran otomatis harian tata tertib rumah sakit, jadwal besuk, dan lagu kebangsaan Indonesia Raya (dijeda otomatis jika Code Blue aktif).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleAutoSchedule}
            className={`px-3 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              autoScheduleEnabled
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                : 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              Jadwal Otomatis: {autoScheduleEnabled ? 'Aktif' : 'Nonaktif'}
            </span>
          </button>

          {isPlayingAnthem ? (
            <button
              type="button"
              onClick={onStopAnthem}
              className="px-3 py-2 rounded-lg border border-red-300 bg-red-50 text-xs font-semibold text-red-800 hover:bg-red-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <Square className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Hentikan Indonesia Raya</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onPlayAnthemOnly}
              className="px-3 py-2 rounded-lg border border-sky-300 bg-sky-50 text-xs font-semibold text-sky-900 hover:bg-sky-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <Music className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Putar Indonesia Raya</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setShowAddForm((v) => !v);
              setFormError('');
            }}
            className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{showAddForm ? 'Tutup Form' : 'Tambah Jadwal'}</span>
          </button>
        </div>
      </div>

      {/* Form Tambah Jadwal Baru */}
      {showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="px-5 py-4 bg-slate-50 border-b border-slate-200 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label
                htmlFor="sch-time"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Jam (WIB)
              </label>
              <input
                id="sch-time"
                type="time"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <div>
              <label
                htmlFor="sch-category"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Kategori
              </label>
              <select
                id="sch-category"
                value={newCategory}
                onChange={(e) =>
                  setNewCategory(e.target.value as ScheduleCategory)
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
              >
                <option value="peraturan">Peraturan RS</option>
                <option value="besuk">Jam Besuk</option>
                <option value="indonesia_raya">Lagu Indonesia Raya</option>
                <option value="umum">Pengumuman Umum</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="sch-title"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Judul Pengumuman
              </label>
              <input
                id="sch-title"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Contoh: Pengingat Protokol Masker Ruang Rawat"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="sch-message"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Teks Pengumuman Suara (Bahasa Indonesia)
            </label>
            <textarea
              id="sch-message"
              rows={2}
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Tulis kalimat pengumuman yang akan dibacakan otomatis oleh sistem suara..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
          </div>

          {formError && (
            <p className="text-xs font-medium text-red-700">{formError}</p>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-sky-700 text-white text-xs font-semibold hover:bg-sky-800 cursor-pointer"
            >
              Simpan Jadwal Harian
            </button>
          </div>
        </form>
      )}

      {/* Daftar Jadwal Harian */}
      {sortedSchedules.length === 0 ? (
        <div className="px-6 py-10 text-center text-xs text-slate-500">
          Belum ada jadwal pengumuman harian. Klik &ldquo;Tambah Jadwal&rdquo; untuk membuat jadwal baru.
        </div>
      ) : (
        <div className="divide-y divide-slate-200">
          {sortedSchedules.map((item) => (
            <div
              key={item.id}
              className={`px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 transition-colors ${
                item.enabled ? 'bg-white' : 'bg-slate-50/75 opacity-75'
              }`}
            >
              <div className="flex items-start gap-4 min-w-0">
                <div className="font-mono tabular-nums text-sm font-bold text-slate-900 pt-0.5 shrink-0 w-14">
                  {item.time}
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                    <span className="font-semibold text-slate-900">
                      {item.title}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span
                      className={
                        item.category === 'indonesia_raya'
                          ? 'text-red-700 font-semibold'
                          : item.category === 'besuk'
                          ? 'text-sky-700 font-semibold'
                          : 'text-slate-600 font-medium'
                      }
                    >
                      {getScheduleCategoryLabel(item.category)}
                    </span>
                    {item.playAnthem && (
                      <>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-600">
                          Audio Instrumental + Pengumuman
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {item.message}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                <button
                  type="button"
                  onClick={() => onToggleItemEnabled(item.id)}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    item.enabled
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {item.enabled ? 'Aktif' : 'Nonaktif'}
                </button>

                <button
                  type="button"
                  onClick={() => onTriggerNow(item)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  title="Uji dan putar pengumuman ini sekarang"
                >
                  <Play className="h-3 w-3 text-sky-700 shrink-0" aria-hidden="true" />
                  <span>Putar Sekarang</span>
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteSchedule(item.id)}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-red-700 hover:border-red-200 hover:bg-red-50 cursor-pointer transition-colors"
                  aria-label={`Hapus jadwal ${item.title}`}
                  title="Hapus jadwal"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
