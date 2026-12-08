import {
  AudioSlotKey,
  CallStatus,
  DailyScheduleItem,
  UploadedAudioMeta,
  WardName,
} from '../types';

export type AlertUrgency = Exclude<CallStatus, 'normal'>;
export type NaturalVoiceName = 'Kore' | 'Zephyr' | 'Charon' | 'Puck';

interface SpeechQueueItem {
  text: string;
  priority: 'normal' | 'high' | 'critical';
  onDone?: () => void;
}

interface MelodyNote {
  freq: number;
  beats: number;
}

const NOTE_FREQ: Record<string, number> = {
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  'F#4': 369.99,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
};

const INDONESIA_RAYA_SCORE: MelodyNote[] = [
  { freq: NOTE_FREQ.B3, beats: 0.5 },
  { freq: NOTE_FREQ.C4, beats: 0.5 },
  { freq: NOTE_FREQ.D4, beats: 1.5 },
  { freq: NOTE_FREQ.B4, beats: 0.5 },
  { freq: NOTE_FREQ.B4, beats: 0.5 },
  { freq: NOTE_FREQ.A4, beats: 0.5 },
  { freq: NOTE_FREQ.A4, beats: 0.5 },
  { freq: NOTE_FREQ.G4, beats: 1.5 },
  { freq: NOTE_FREQ.D4, beats: 0.5 },
  { freq: NOTE_FREQ.D4, beats: 0.5 },
  { freq: NOTE_FREQ.D4, beats: 0.5 },
  { freq: NOTE_FREQ.E4, beats: 1.0 },
  { freq: NOTE_FREQ.D4, beats: 0.5 },
  { freq: NOTE_FREQ.C4, beats: 0.5 },
  { freq: NOTE_FREQ.B3, beats: 0.5 },
  { freq: NOTE_FREQ.A3, beats: 1.5 },

  { freq: NOTE_FREQ.A3, beats: 0.5 },
  { freq: NOTE_FREQ.B3, beats: 0.5 },
  { freq: NOTE_FREQ.C4, beats: 1.5 },
  { freq: NOTE_FREQ.A4, beats: 0.5 },
  { freq: NOTE_FREQ.A4, beats: 0.5 },
  { freq: NOTE_FREQ.G4, beats: 0.5 },
  { freq: NOTE_FREQ.G4, beats: 0.5 },
  { freq: NOTE_FREQ['F#4'], beats: 1.0 },
  { freq: NOTE_FREQ.E4, beats: 0.5 },
  { freq: NOTE_FREQ.D4, beats: 0.5 },
  { freq: NOTE_FREQ.D4, beats: 0.5 },
  { freq: NOTE_FREQ['F#4'], beats: 1.0 },
  { freq: NOTE_FREQ.E4, beats: 0.5 },
  { freq: NOTE_FREQ.D4, beats: 0.5 },
  { freq: NOTE_FREQ.C4, beats: 0.5 },
  { freq: NOTE_FREQ.B3, beats: 1.5 },

  { freq: NOTE_FREQ.B3, beats: 0.5 },
  { freq: NOTE_FREQ.C4, beats: 0.5 },
  { freq: NOTE_FREQ.D4, beats: 1.5 },
  { freq: NOTE_FREQ.B4, beats: 0.5 },
  { freq: NOTE_FREQ.B4, beats: 0.5 },
  { freq: NOTE_FREQ.A4, beats: 0.5 },
  { freq: NOTE_FREQ.A4, beats: 0.5 },
  { freq: NOTE_FREQ.G4, beats: 1.5 },
  { freq: NOTE_FREQ.D4, beats: 0.5 },
  { freq: NOTE_FREQ.D4, beats: 0.5 },
  { freq: NOTE_FREQ.D4, beats: 0.5 },
  { freq: NOTE_FREQ.E4, beats: 1.0 },
  { freq: NOTE_FREQ.D4, beats: 0.5 },
  { freq: NOTE_FREQ.G4, beats: 0.5 },
  { freq: NOTE_FREQ.A4, beats: 0.5 },
  { freq: NOTE_FREQ['F#4'], beats: 0.5 },
  { freq: NOTE_FREQ.E4, beats: 1.5 },

  { freq: NOTE_FREQ.E4, beats: 0.5 },
  { freq: NOTE_FREQ.E4, beats: 0.5 },
  { freq: NOTE_FREQ.C5, beats: 1.5 },
  { freq: NOTE_FREQ.C5, beats: 0.5 },
  { freq: NOTE_FREQ.B4, beats: 0.5 },
  { freq: NOTE_FREQ.A4, beats: 0.5 },
  { freq: NOTE_FREQ.D5, beats: 1.0 },
  { freq: NOTE_FREQ.G4, beats: 0.5 },
  { freq: NOTE_FREQ['F#4'], beats: 0.5 },
  { freq: NOTE_FREQ.E4, beats: 1.0 },
  { freq: NOTE_FREQ.D4, beats: 0.5 },
  { freq: NOTE_FREQ.C5, beats: 0.5 },
  { freq: NOTE_FREQ.B4, beats: 0.5 },
  { freq: NOTE_FREQ.A4, beats: 0.5 },
  { freq: NOTE_FREQ.G4, beats: 2.0 },

  { freq: NOTE_FREQ.G4, beats: 1.5 },
  { freq: NOTE_FREQ.G4, beats: 0.5 },
  { freq: NOTE_FREQ.C5, beats: 1.0 },
  { freq: NOTE_FREQ.E5, beats: 1.5 },
  { freq: NOTE_FREQ.E5, beats: 0.5 },
  { freq: NOTE_FREQ.E5, beats: 0.5 },
  { freq: NOTE_FREQ.E5, beats: 0.5 },
  { freq: NOTE_FREQ.E5, beats: 0.5 },
  { freq: NOTE_FREQ.D5, beats: 1.0 },
  { freq: NOTE_FREQ.B4, beats: 1.5 },
  { freq: NOTE_FREQ.B4, beats: 0.5 },
  { freq: NOTE_FREQ.B4, beats: 0.5 },
  { freq: NOTE_FREQ.D5, beats: 0.5 },
  { freq: NOTE_FREQ.D5, beats: 1.0 },

  { freq: NOTE_FREQ.C5, beats: 1.0 },
  { freq: NOTE_FREQ.A4, beats: 0.5 },
  { freq: NOTE_FREQ.A4, beats: 0.5 },
  { freq: NOTE_FREQ.A4, beats: 0.5 },
  { freq: NOTE_FREQ.D5, beats: 0.5 },
  { freq: NOTE_FREQ.C5, beats: 0.5 },
  { freq: NOTE_FREQ.B4, beats: 0.5 },
  { freq: NOTE_FREQ.G4, beats: 2.0 },

  { freq: NOTE_FREQ.G4, beats: 1.5 },
  { freq: NOTE_FREQ.G4, beats: 0.5 },
  { freq: NOTE_FREQ.C5, beats: 1.0 },
  { freq: NOTE_FREQ.E5, beats: 1.5 },
  { freq: NOTE_FREQ.E5, beats: 0.5 },
  { freq: NOTE_FREQ.E5, beats: 0.5 },
  { freq: NOTE_FREQ.E5, beats: 0.5 },
  { freq: NOTE_FREQ.E5, beats: 0.5 },
  { freq: NOTE_FREQ.D5, beats: 1.0 },
  { freq: NOTE_FREQ.B4, beats: 1.5 },
  { freq: NOTE_FREQ.B4, beats: 0.5 },
  { freq: NOTE_FREQ.B4, beats: 0.5 },
  { freq: NOTE_FREQ.D5, beats: 0.5 },
  { freq: NOTE_FREQ.D5, beats: 1.0 },

  { freq: NOTE_FREQ.D5, beats: 1.0 },
  { freq: NOTE_FREQ.D5, beats: 0.5 },
  { freq: NOTE_FREQ.D5, beats: 0.5 },
  { freq: NOTE_FREQ.C5, beats: 0.5 },
  { freq: NOTE_FREQ.B4, beats: 0.5 },
  { freq: NOTE_FREQ.A4, beats: 1.0 },
  { freq: NOTE_FREQ.B4, beats: 0.5 },
  { freq: NOTE_FREQ.A4, beats: 0.5 },
  { freq: NOTE_FREQ.G4, beats: 3.0 },
];

class NurseAudioEngine {
  private ctx: AudioContext | null = null;
  private masterVolume = 0.8;
  private voiceEnabled = true;
  private voiceName: NaturalVoiceName = 'Kore';
  private speechQueue: SpeechQueueItem[] = [];
  private isSpeaking = false;
  private isPlayingAnthem = false;
  private currentAudioEl: HTMLAudioElement | null = null;
  private customChimeEl: HTMLAudioElement | null = null;
  private customAnthemEl: HTMLAudioElement | null = null;
  private previewAudioEl: HTMLAudioElement | null = null;
  private activeAbortController: AbortController | null = null;
  private clientAudioCache = new Map<string, string>();
  private uploadedBySlot = new Map<AudioSlotKey, UploadedAudioMeta>();
  private uploadedById = new Map<string, UploadedAudioMeta>();
  private anthemNodes: OscillatorNode[] = [];
  private anthemEndTimerId: number | null = null;
  private scheduleDelayTimerId: number | null = null;
  private sirenTimerId: number | null = null;
  private codeBlueSpeechTimerId: number | null = null;
  private onSpeechStateChange: ((speaking: boolean) => void) | null = null;
  private onAnthemStateChange: ((playing: boolean) => void) | null = null;
  private onErrorListener: ((message: string) => void) | null = null;

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setUploadedAudioLibrary(items: UploadedAudioMeta[]): void {
    this.uploadedBySlot.clear();
    this.uploadedById.clear();
    for (const item of items) {
      this.uploadedById.set(item.id, item);
      if (item.slot !== 'library') {
        this.uploadedBySlot.set(item.slot, item);
      }
    }
  }

  public setVolume(vol: number): void {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    if (this.currentAudioEl) this.currentAudioEl.volume = this.masterVolume;
    if (this.customChimeEl) this.customChimeEl.volume = this.masterVolume;
    if (this.customAnthemEl) this.customAnthemEl.volume = this.masterVolume;
    if (this.previewAudioEl) this.previewAudioEl.volume = this.masterVolume;
  }

  public getVolume(): number {
    return this.masterVolume;
  }

  public setVoiceEnabled(enabled: boolean): void {
    this.voiceEnabled = enabled;
    if (!enabled) {
      this.stopSpeech();
    }
  }

  public setVoiceName(name: NaturalVoiceName): void {
    this.voiceName = name;
  }

  public getVoiceName(): NaturalVoiceName {
    return this.voiceName;
  }

  public setSpeechListener(cb: ((speaking: boolean) => void) | null): void {
    this.onSpeechStateChange = cb;
  }

  public setAnthemListener(cb: ((playing: boolean) => void) | null): void {
    this.onAnthemStateChange = cb;
  }

  public setErrorListener(cb: ((message: string) => void) | null): void {
    this.onErrorListener = cb;
  }

  public playPreviewAudio(
    objectUrl: string,
    onEnded?: () => void
  ): void {
    this.stopPreviewAudio();
    const audio = new Audio(objectUrl);
    audio.volume = this.masterVolume;
    this.previewAudioEl = audio;

    audio.onended = () => {
      if (this.previewAudioEl === audio) {
        this.previewAudioEl = null;
      }
      onEnded?.();
    };
    audio.onerror = () => {
      if (this.previewAudioEl === audio) {
        this.previewAudioEl = null;
      }
      this.onErrorListener?.('Berkas audio tidak dapat diputar oleh peramban.');
      onEnded?.();
    };
    void audio.play().catch(() => {
      onEnded?.();
    });
  }

  public stopPreviewAudio(): void {
    if (this.previewAudioEl) {
      this.previewAudioEl.pause();
      this.previewAudioEl.currentTime = 0;
      this.previewAudioEl = null;
    }
  }

  private playCustomSlotAudio(slot: AudioSlotKey): boolean {
    const custom = this.uploadedBySlot.get(slot);
    if (!custom) return false;

    if (this.customChimeEl) {
      this.customChimeEl.pause();
      this.customChimeEl.currentTime = 0;
      this.customChimeEl = null;
    }

    const audio = new Audio(custom.objectUrl);
    audio.volume = this.masterVolume;
    this.customChimeEl = audio;
    audio.onended = () => {
      if (this.customChimeEl === audio) this.customChimeEl = null;
    };
    void audio.play().catch(() => {
      if (this.customChimeEl === audio) this.customChimeEl = null;
    });
    return true;
  }

  private playWarmBell(
    freq: number,
    startOffsetSec: number,
    durationSec: number,
    peakGain = 0.28
  ): void {
    const ctx = this.getAudioContext();
    if (!ctx || this.masterVolume <= 0.01) return;

    const now = ctx.currentTime + startOffsetSec;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1900, now);
    filter.connect(ctx.destination);

    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    const eff = peakGain * this.masterVolume;
    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.exponentialRampToValueAtTime(Math.max(0.001, eff), now + 0.025);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc1.connect(g1);
    g1.connect(filter);
    osc1.start(now);
    osc1.stop(now + durationSec + 0.03);

    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const effHarmonic = eff * 0.18;
    g2.gain.setValueAtTime(0.0001, now);
    g2.gain.exponentialRampToValueAtTime(
      Math.max(0.001, effHarmonic),
      now + 0.02
    );
    g2.gain.exponentialRampToValueAtTime(
      0.0001,
      now + Math.min(durationSec * 0.55, 0.45)
    );

    osc2.connect(g2);
    g2.connect(filter);
    osc2.start(now);
    osc2.stop(now + durationSec + 0.03);
  }

  public playScheduleChime(): void {
    if (this.playCustomSlotAudio('chime_schedule')) return;
    this.playWarmBell(392.0, 0.0, 0.75, 0.24);
    this.playWarmBell(493.88, 0.26, 0.75, 0.24);
    this.playWarmBell(587.33, 0.52, 0.85, 0.25);
    this.playWarmBell(783.99, 0.78, 1.15, 0.27);
  }

  public playChime(urgency: AlertUrgency): void {
    if (urgency === 'perawat') {
      if (this.playCustomSlotAudio('chime_perawat')) return;
      this.playWarmBell(523.25, 0.0, 0.65, 0.25);
      this.playWarmBell(659.25, 0.24, 0.85, 0.27);
      return;
    }

    if (urgency === 'medis') {
      if (this.playCustomSlotAudio('chime_medis')) return;
      this.playWarmBell(659.25, 0.0, 0.45, 0.26);
      this.playWarmBell(783.99, 0.2, 0.45, 0.26);
      this.playWarmBell(987.77, 0.4, 0.75, 0.28);
      return;
    }

    if (urgency === 'darurat') {
      if (this.playCustomSlotAudio('chime_darurat')) return;
      this.playWarmBell(880.0, 0.0, 0.35, 0.26);
      this.playWarmBell(698.46, 0.18, 0.35, 0.24);
      this.playWarmBell(880.0, 0.42, 0.35, 0.26);
      this.playWarmBell(1046.5, 0.6, 0.75, 0.28);
      return;
    }

    if (urgency === 'code_blue') {
      this.playCodeBlueBurst();
    }
  }

  private playCodeBlueBurst(): void {
    if (this.playCustomSlotAudio('chime_code_blue')) return;
    const ctx = this.getAudioContext();
    if (!ctx || this.masterVolume <= 0.01) return;

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.connect(ctx.destination);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.linearRampToValueAtTime(880, now + 0.38);
    osc.frequency.linearRampToValueAtTime(660, now + 0.76);
    osc.frequency.linearRampToValueAtTime(880, now + 1.14);

    const level = 0.24 * this.masterVolume;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, level), now + 0.05);
    gain.gain.setValueAtTime(Math.max(0.001, level), now + 1.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);

    osc.connect(gain);
    gain.connect(filter);
    osc.start(now);
    osc.stop(now + 1.28);
  }

  public playIndonesiaRaya(): void {
    this.stopAnthem();

    // Jika pengguna sudah mengunggah file lagu Indonesia Raya, putar file unggahan tersebut!
    const customAnthem = this.uploadedBySlot.get('indonesia_raya');
    if (customAnthem) {
      const audio = new Audio(customAnthem.objectUrl);
      audio.volume = this.masterVolume;
      this.customAnthemEl = audio;
      this.isPlayingAnthem = true;
      this.onAnthemStateChange?.(true);

      audio.onended = () => {
        if (this.customAnthemEl === audio) this.customAnthemEl = null;
        this.isPlayingAnthem = false;
        this.onAnthemStateChange?.(false);
      };
      audio.onerror = () => {
        if (this.customAnthemEl === audio) this.customAnthemEl = null;
        this.isPlayingAnthem = false;
        this.onAnthemStateChange?.(false);
        this.onErrorListener?.('Gagal memutar lagu unggahan Indonesia Raya.');
      };
      void audio.play().catch(() => {
        this.isPlayingAnthem = false;
        this.onAnthemStateChange?.(false);
      });
      return;
    }

    // Bawaan: sintesis melodi instrumental Indonesia Raya
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const beatSec = 60 / 98;
    let offset = 0.12;

    const masterFilter = ctx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.setValueAtTime(1900, ctx.currentTime);
    masterFilter.connect(ctx.destination);

    this.isPlayingAnthem = true;
    this.onAnthemStateChange?.(true);

    for (const note of INDONESIA_RAYA_SCORE) {
      const dur = note.beats * beatSec;
      if (note.freq > 0 && this.masterVolume > 0.01) {
        const startTime = ctx.currentTime + offset;
        const stopTime = startTime + Math.max(0.09, dur * 0.94);

        const oscMain = ctx.createOscillator();
        const gainMain = ctx.createGain();
        oscMain.type = 'sine';
        oscMain.frequency.setValueAtTime(note.freq, startTime);

        const peak = 0.25 * this.masterVolume;
        gainMain.gain.setValueAtTime(0.0001, startTime);
        gainMain.gain.exponentialRampToValueAtTime(
          Math.max(0.001, peak),
          startTime + 0.035
        );
        gainMain.gain.setValueAtTime(
          Math.max(0.001, peak * 0.85),
          Math.max(startTime + 0.045, stopTime - 0.07)
        );
        gainMain.gain.exponentialRampToValueAtTime(0.0001, stopTime);

        oscMain.connect(gainMain);
        gainMain.connect(masterFilter);
        oscMain.start(startTime);
        oscMain.stop(stopTime + 0.02);
        this.anthemNodes.push(oscMain);

        const oscWarm = ctx.createOscillator();
        const gainWarm = ctx.createGain();
        oscWarm.type = 'triangle';
        oscWarm.frequency.setValueAtTime(note.freq / 2, startTime);

        const warmPeak = 0.11 * this.masterVolume;
        gainWarm.gain.setValueAtTime(0.0001, startTime);
        gainWarm.gain.exponentialRampToValueAtTime(
          Math.max(0.001, warmPeak),
          startTime + 0.04
        );
        gainWarm.gain.exponentialRampToValueAtTime(0.0001, stopTime);

        oscWarm.connect(gainWarm);
        gainWarm.connect(masterFilter);
        oscWarm.start(startTime);
        oscWarm.stop(stopTime + 0.02);
        this.anthemNodes.push(oscWarm);
      }
      offset += dur;
    }

    this.anthemEndTimerId = window.setTimeout(() => {
      this.anthemNodes = [];
      this.isPlayingAnthem = false;
      this.onAnthemStateChange?.(false);
    }, Math.ceil(offset * 1000) + 150);
  }

  public stopAnthem(): void {
    if (this.scheduleDelayTimerId !== null) {
      window.clearTimeout(this.scheduleDelayTimerId);
      this.scheduleDelayTimerId = null;
    }
    if (this.anthemEndTimerId !== null) {
      window.clearTimeout(this.anthemEndTimerId);
      this.anthemEndTimerId = null;
    }
    if (this.customAnthemEl) {
      this.customAnthemEl.pause();
      this.customAnthemEl.currentTime = 0;
      this.customAnthemEl = null;
    }
    for (const node of this.anthemNodes) {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // Abaikan jika node sudah selesai
      }
    }
    this.anthemNodes = [];
    if (this.isPlayingAnthem) {
      this.isPlayingAnthem = false;
      this.onAnthemStateChange?.(false);
    }
  }

  public triggerScheduledBroadcast(item: DailyScheduleItem): void {
    this.stopAnthem();
    this.playScheduleChime();

    this.scheduleDelayTimerId = window.setTimeout(() => {
      // Jika jadwal memilih rekaman suara/lagu unggahan tertentu
      if (item.customAudioId) {
        const customFile = this.uploadedById.get(item.customAudioId);
        if (customFile) {
          this.isSpeaking = true;
          this.onSpeechStateChange?.(true);
          void this.playDataUriAudio(customFile.objectUrl)
            .catch(() => {
              this.onErrorListener?.(
                `Gagal memutar file unggahan "${customFile.name}".`
              );
            })
            .finally(() => {
              this.isSpeaking = false;
              this.onSpeechStateChange?.(false);
              if (item.playAnthem) {
                this.playIndonesiaRaya();
              }
            });
          return;
        }
      }

      if (item.playAnthem) {
        this.enqueueAnnouncement(item.message, 'normal', () => {
          this.playIndonesiaRaya();
        });
      } else {
        this.enqueueAnnouncement(item.message, 'normal');
      }
    }, 1150);
  }

  private getIndonesianFallbackVoice(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return null;
    }
    const voices = window.speechSynthesis.getVoices();
    const exact = voices.find((v) =>
      v.lang.toLowerCase().replace('_', '-').startsWith('id-id')
    );
    if (exact) return exact;
    return voices.find((v) => v.lang.toLowerCase().startsWith('id')) || null;
  }

  public enqueueAnnouncement(
    text: string,
    priority: 'normal' | 'high' | 'critical' = 'normal',
    onDone?: () => void
  ): void {
    if (!this.voiceEnabled) {
      onDone?.();
      return;
    }

    if (priority === 'critical') {
      this.speechQueue = this.speechQueue.filter(
        (item) => item.priority === 'critical'
      );
      this.cancelActiveSpeechPlayback();
    }

    this.speechQueue.push({ text, priority, onDone });
    void this.processQueue();
  }

  private async fetchNaturalTtsWav(
    text: string,
    priority: 'normal' | 'high' | 'critical'
  ): Promise<string> {
    const cacheKey = `${this.voiceName}:${priority}:${text}`;
    const cached = this.clientAudioCache.get(cacheKey);
    if (cached) return cached;

    this.activeAbortController = new AbortController();
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        voiceName: this.voiceName,
        urgency: priority,
      }),
      signal: this.activeAbortController.signal,
    });

    const data = (await res.json()) as {
      audioBase64?: string;
      mimeType?: string;
      error?: string;
    };

    if (!res.ok || !data.audioBase64) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }

    const dataUri = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
    if (this.clientAudioCache.size >= 40) {
      const oldestKey = this.clientAudioCache.keys().next().value;
      if (oldestKey) this.clientAudioCache.delete(oldestKey);
    }
    this.clientAudioCache.set(cacheKey, dataUri);
    return dataUri;
  }

  private playDataUriAudio(dataUri: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const audio = new Audio(dataUri);
      audio.volume = this.masterVolume;
      this.currentAudioEl = audio;

      audio.onended = () => {
        if (this.currentAudioEl === audio) {
          this.currentAudioEl = null;
        }
        resolve();
      };

      audio.onerror = () => {
        if (this.currentAudioEl === audio) {
          this.currentAudioEl = null;
        }
        reject(new Error('Gagal memutar berkas audio.'));
      };

      audio.play().catch((err) => {
        if (this.currentAudioEl === audio) {
          this.currentAudioEl = null;
        }
        reject(err);
      });
    });
  }

  private playBrowserFallbackSpeech(
    text: string,
    priority: 'normal' | 'high' | 'critical'
  ): Promise<void> {
    return new Promise((resolve) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        resolve();
        return;
      }
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'id-ID';
      utterance.volume = this.masterVolume;
      utterance.rate = priority === 'critical' ? 1.0 : 0.94;
      utterance.pitch = 1.0;

      const idVoice = this.getIndonesianFallbackVoice();
      if (idVoice) {
        utterance.voice = idVoice;
      }
      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();
      window.speechSynthesis.speak(utterance);
    });
  }

  private async processQueue(): Promise<void> {
    if (!this.voiceEnabled || this.isSpeaking || this.speechQueue.length === 0) {
      return;
    }

    const next = this.speechQueue.shift();
    if (!next) return;

    this.isSpeaking = true;
    this.onSpeechStateChange?.(true);

    try {
      const wavDataUri = await this.fetchNaturalTtsWav(next.text, next.priority);
      if (!this.voiceEnabled) return;
      await this.playDataUriAudio(wavDataUri);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        // Dibatalkan secara sengaja saat stopSpeech()
      } else {
        const msg =
          err instanceof Error ? err.message : 'Layanan suara natural tidak tersedia.';
        this.onErrorListener?.(
          `Menggunakan suara cadangan sementara (${msg}).`
        );
        if (this.voiceEnabled) {
          await this.playBrowserFallbackSpeech(next.text, next.priority);
        }
      }
    } finally {
      this.activeAbortController = null;
      this.isSpeaking = false;
      this.onSpeechStateChange?.(this.speechQueue.length > 0);
      next.onDone?.();
      if (this.speechQueue.length > 0 && this.voiceEnabled) {
        window.setTimeout(() => {
          void this.processQueue();
        }, 250);
      }
    }
  }

  public announceCall(
    urgency: AlertUrgency,
    ward: WardName,
    room: string,
    bed: string
  ): void {
    this.stopAnthem();
    this.playChime(urgency);

    const spokenRoom = room.replace('-', ' ');
    let message = '';
    let priority: 'normal' | 'high' | 'critical' = 'normal';

    if (urgency === 'perawat') {
      message = `Permisi, ada panggilan perawat dari ${spokenRoom}, ${bed}, Bangsal ${ward}. Mohon ditindaklanjuti.`;
    } else if (urgency === 'medis') {
      message = `Mohon perhatian tim medis, dibutuhkan bantuan medis segera di ${spokenRoom}, ${bed}, Bangsal ${ward}.`;
      priority = 'high';
    } else if (urgency === 'darurat') {
      message = `Perhatian segera, ada panggilan darurat kamar di ${spokenRoom}, ${bed}, Bangsal ${ward}. Mohon petugas segera merapat.`;
      priority = 'high';
    } else {
      message = `Perhatian seluruh tim resusitasi. Code Blue di Bangsal ${ward}, ${spokenRoom}, ${bed}. Tim Code Blue dimohon segera menuju lokasi.`;
      priority = 'critical';
    }

    window.setTimeout(() => {
      this.enqueueAnnouncement(message, priority);
    }, 700);
  }

  public startCodeBlueLoop(
    ward: WardName,
    room: string,
    bed: string,
    isMuted: () => boolean
  ): void {
    this.stopAnthem();
    this.stopCodeBlueLoop();
    const spokenRoom = room.replace('-', ' ');
    const codeBlueMsg = `Perhatian seluruh tim resusitasi. Code Blue di Bangsal ${ward}, ${spokenRoom}, ${bed}. Tim Code Blue dimohon segera menuju lokasi.`;

    if (!isMuted()) {
      this.playCodeBlueBurst();
      window.setTimeout(() => {
        if (!isMuted()) {
          this.enqueueAnnouncement(codeBlueMsg, 'critical');
        }
      }, 950);
    }

    this.sirenTimerId = window.setInterval(() => {
      if (!isMuted()) {
        this.playCodeBlueBurst();
      }
    }, 2600);

    this.codeBlueSpeechTimerId = window.setInterval(() => {
      if (!isMuted()) {
        this.enqueueAnnouncement(codeBlueMsg, 'critical');
      }
    }, 11_000);
  }

  public stopCodeBlueLoop(): void {
    if (this.sirenTimerId !== null) {
      window.clearInterval(this.sirenTimerId);
      this.sirenTimerId = null;
    }
    if (this.codeBlueSpeechTimerId !== null) {
      window.clearInterval(this.codeBlueSpeechTimerId);
      this.codeBlueSpeechTimerId = null;
    }
    this.stopSpeech();
  }

  private cancelActiveSpeechPlayback(): void {
    if (this.activeAbortController) {
      this.activeAbortController.abort();
      this.activeAbortController = null;
    }
    if (this.currentAudioEl) {
      this.currentAudioEl.pause();
      this.currentAudioEl.currentTime = 0;
      this.currentAudioEl = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.isSpeaking = false;
  }

  public stopSpeech(): void {
    this.speechQueue = [];
    this.cancelActiveSpeechPlayback();
    this.onSpeechStateChange?.(false);
  }

  public testAudio(): void {
    this.playChime('perawat');
    window.setTimeout(() => {
      this.enqueueAnnouncement(
        'Selamat bertugas. Ini adalah uji suara penyiar rumah sakit MediCall ID. Seluruh bel panggilan dan siaran otomatis siap digunakan.',
        'normal'
      );
    }, 700);
  }
}

export const audioEngine = new NurseAudioEngine();
