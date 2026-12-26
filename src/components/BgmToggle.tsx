import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

// Bright, joyful C-Major spring wedding piano/celesta arrangement
interface BeatStep {
  melody?: number;
  chord?: number[];
  bass?: number;
}

const NOTE: Record<string, number> = {
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
  B5: 987.77,
  C6: 1046.5,
};

// Sunny, cheerful 8-bar wedding melody in C Major (32 lively steps)
const WEDDING_SONG: BeatStep[] = [
  // Bar 1: Cmaj7
  { bass: NOTE.C3, chord: [NOTE.E4, NOTE.G4, NOTE.B4], melody: NOTE.E5 },
  { melody: NOTE.G5 },
  { chord: [NOTE.G4, NOTE.C5], melody: NOTE.A5 },
  { melody: NOTE.G5 },

  // Bar 2: G/B
  { bass: NOTE.B3, chord: [NOTE.D4, NOTE.G4, NOTE.B4], melody: NOTE.D5 },
  { melody: NOTE.G5 },
  { chord: [NOTE.D4, NOTE.G4], melody: NOTE.B5 },
  { melody: NOTE.A5 },

  // Bar 3: Fmaj7
  { bass: NOTE.F3, chord: [NOTE.C4, NOTE.E4, NOTE.A4], melody: NOTE.A5 },
  { melody: NOTE.G5 },
  { chord: [NOTE.C4, NOTE.F4], melody: NOTE.E5 },
  { melody: NOTE.C5 },

  // Bar 4: Cadd9
  { bass: NOTE.C3, chord: [NOTE.E4, NOTE.G4, NOTE.D5], melody: NOTE.D5 },
  { melody: NOTE.E5 },
  { chord: [NOTE.E4, NOTE.G4], melody: NOTE.G5 },
  { melody: NOTE.E5 },

  // Bar 5: Fmaj7 (bright lift)
  { bass: NOTE.F3, chord: [NOTE.C4, NOTE.F4, NOTE.A4], melody: NOTE.F5 },
  { melody: NOTE.A5 },
  { chord: [NOTE.C4, NOTE.E4, NOTE.A4], melody: NOTE.C6 },
  { melody: NOTE.A5 },

  // Bar 6: C/E (smiling bounce)
  { bass: NOTE.E3, chord: [NOTE.C4, NOTE.E4, NOTE.G4], melody: NOTE.G5 },
  { melody: NOTE.E5 },
  { chord: [NOTE.C4, NOTE.G4], melody: NOTE.G5 },
  { melody: NOTE.A5 },

  // Bar 7: Dm7 -> G7 (cheerful turnaround)
  { bass: NOTE.D3, chord: [NOTE.F4, NOTE.A4, NOTE.C5], melody: NOTE.F5 },
  { melody: NOTE.E5 },
  { bass: NOTE.G3, chord: [NOTE.F4, NOTE.B4, NOTE.D5], melody: NOTE.D5 },
  { melody: NOTE.G5 },

  // Bar 8: Cmaj9 (warm sunny resolve)
  { bass: NOTE.C3, chord: [NOTE.E4, NOTE.G4, NOTE.B4, NOTE.D5], melody: NOTE.C5 },
  { chord: [NOTE.E4, NOTE.G4], melody: NOTE.E5 },
  { chord: [NOTE.G4, NOTE.C5], melody: NOTE.G5 },
  { melody: NOTE.C6 },
];

export const BgmToggle: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const filterRef = useRef<BiquadFilterNode | null>(null);
  const timerRef = useRef<number | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const stepRef = useRef(0);

  const stopMusic = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
      audioElRef.current = null;
    }
    if (ctxRef.current) {
      ctxRef.current.close().catch(() => {});
      ctxRef.current = null;
      filterRef.current = null;
    }
    setIsPlaying(false);
  };

  const triggerVoice = (
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    volume: number,
    duration: number,
    delay = 0,
    bright = false
  ) => {
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const overtoneGain = ctx.createGain();

    osc.type = bright ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, start);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, start);
    overtoneGain.gain.setValueAtTime(bright ? 0.18 : 0.08, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(dest);

    osc.start(start);
    overtone.start(start);
    osc.stop(start + duration + 0.05);
    overtone.stop(start + duration + 0.05);
  };

  const startSynthMusic = () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2600, ctx.currentTime);
      filter.Q.setValueAtTime(0.7, ctx.currentTime);
      filter.connect(ctx.destination);

      ctxRef.current = ctx;
      filterRef.current = filter;

      const playStep = () => {
        if (!ctxRef.current || !filterRef.current) return;
        const step = WEDDING_SONG[stepRef.current % WEDDING_SONG.length];

        if (step.bass) {
          triggerVoice(ctxRef.current, filterRef.current, step.bass, 0.036, 1.35, 0, false);
        }
        if (step.chord) {
          step.chord.forEach((freq, idx) => {
            triggerVoice(
              ctxRef.current!,
              filterRef.current!,
              freq,
              0.02,
              1.1,
              idx * 0.03,
              false
            );
          });
        }
        if (step.melody) {
          triggerVoice(ctxRef.current, filterRef.current, step.melody, 0.048, 0.85, 0, true);
        }

        stepRef.current += 1;
      };

      playStep();
      timerRef.current = window.setInterval(playStep, 350);
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  const startMusic = async () => {
    // If a custom wedding MP3 exists at public/audio/bgm.mp3, play it automatically
    try {
      const res = await fetch('./audio/bgm.mp3', { method: 'HEAD' });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('audio')) {
        const audio = new Audio('./audio/bgm.mp3');
        audio.loop = true;
        audio.volume = 0.55;
        await audio.play();
        audioElRef.current = audio;
        setIsPlaying(true);
        return;
      }
    } catch {
      // Fallback to bright synthesized spring wedding melody
    }

    startSynthMusic();
  };

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      if (audioElRef.current) audioElRef.current.pause();
      if (ctxRef.current) ctxRef.current.close().catch(() => {});
    };
  }, []);

  const toggle = () => {
    if (isPlaying) {
      stopMusic();
    } else {
      void startMusic();
    }
  };

  return (
    <button
      type="button"
      className={`bgm-toggle ${isPlaying ? 'is-playing' : ''}`}
      onClick={toggle}
      aria-label={isPlaying ? '배경음악 끄기' : '배경음악 켜기'}
      title={isPlaying ? '배경음악 끄기' : '배경음악 켜기'}
    >
      {isPlaying ? <Volume2 size={15} /> : <VolumeX size={15} />}
      <span>{isPlaying ? 'BGM ON' : 'BGM'}</span>
    </button>
  );
};
