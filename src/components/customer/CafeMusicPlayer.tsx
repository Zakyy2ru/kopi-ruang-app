'use client';

import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Music, SkipForward } from 'lucide-react';

interface VibeTrack {
  id: string;
  label: string;
  mp3Src: string;
  tempoMs: number;
  hasRain?: boolean;
  chords: number[][];
}

const CAFE_PLAYLIST: VibeTrack[] = [
  {
    id: 'warm-jazz',
    label: 'Warm Jazz',
    mp3Src: '/audio/warm-jazz.mp3',
    tempoMs: 3200,
    chords: [
      [261.63, 329.63, 392.0, 493.88],  // Cmaj7
      [220.0, 261.63, 329.63, 392.0],   // Am7
      [293.66, 349.23, 440.0, 523.25],  // Dm7
      [196.0, 246.94, 349.23, 440.0],   // G13
    ],
  },
  {
    id: 'lofi-rain',
    label: 'Lo-Fi Rain',
    mp3Src: '/audio/lofi-rain.mp3',
    tempoMs: 3800,
    hasRain: true,
    chords: [
      [174.61, 220.0, 261.63, 329.63],  // Fmaj7
      [164.81, 196.0, 246.94, 293.66],  // Em7
      [146.83, 174.61, 220.0, 261.63],  // Dm7
      [130.81, 196.0, 246.94, 329.63],  // Cmaj7
    ],
  },
  {
    id: 'bossa-cafe',
    label: 'Bossa Café',
    mp3Src: '/audio/bossa-cafe.mp3',
    tempoMs: 2600,
    chords: [
      [293.66, 369.99, 440.0, 523.25],  // D9
      [196.0, 246.94, 329.63, 392.0],   // G6/9
      [164.81, 207.65, 293.66, 369.99], // E7#9
      [220.0, 261.63, 329.63, 493.88],  // Am9
    ],
  },
];

export function CafeMusicPlayer() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [hasInteracted, setHasInteracted] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const synthIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rainNodeRef = useRef<AudioNode | null>(null);

  const currentTrack = CAFE_PLAYLIST[trackIndex];

  const stopSynthAndRain = () => {
    if (synthIntervalRef.current) {
      clearInterval(synthIntervalRef.current);
      synthIntervalRef.current = null;
    }
    if (rainNodeRef.current) {
      try {
        (rainNodeRef.current as AudioBufferSourceNode).stop();
      } catch {}
      rainNodeRef.current.disconnect();
      rainNodeRef.current = null;
    }
  };

  const startSynthTrack = (track: VibeTrack) => {
    stopSynthAndRain();

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') ctx.resume();

    // Tambah efek rintik hujan halus jika memilih vibe "Lo-Fi Rain"
    if (track.hasRain) {
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 650;

      const rainGain = ctx.createGain();
      rainGain.gain.value = 0.012;

      whiteNoise.connect(filter);
      filter.connect(rainGain);
      rainGain.connect(ctx.destination);

      whiteNoise.start();
      rainNodeRef.current = whiteNoise;
    }

    let step = 0;
    const playChord = () => {
      if (!audioCtxRef.current) return;
      const now = ctx.currentTime;
      const notes = track.chords[step % track.chords.length];
      step++;

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = track.id === 'bossa-cafe' ? 'triangle' : 'sine';
        const stagger = track.id === 'bossa-cafe' ? idx * 0.12 : idx * 0.08;
        osc.frequency.setValueAtTime(freq, now + stagger);

        const durationSec = track.tempoMs / 1000;
        gain.gain.setValueAtTime(0.0001, now + stagger);
        gain.gain.exponentialRampToValueAtTime(0.022, now + stagger + 0.35);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + stagger);
        osc.stop(now + durationSec + 0.1);
      });
    };

    playChord();
    synthIntervalRef.current = setInterval(playChord, track.tempoMs);
  };

  const playTrack = async (track: VibeTrack) => {
    try {
      if (audioRef.current) {
        audioRef.current.src = track.mp3Src;
        audioRef.current.volume = 0.25;
        await audioRef.current.play();
        stopSynthAndRain();
        setIsPlaying(true);
        return;
      }
    } catch {
      // Fallback otomatis ke Web Audio Synth jika file MP3 belum ditaruh di public/audio/
      startSynthTrack(track);
      setIsPlaying(true);
    }
  };

  const pauseAll = () => {
    if (audioRef.current) audioRef.current.pause();
    stopSynthAndRain();
    setIsPlaying(false);
  };

  const handleTogglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    setHasInteracted(true);
    if (isPlaying) {
      pauseAll();
    } else {
      playTrack(currentTrack);
    }
  };

  const handleNextTrack = (e: React.MouseEvent) => {
    e.stopPropagation();
    setHasInteracted(true);
    const nextIdx = (trackIndex + 1) % CAFE_PLAYLIST.length;
    setTrackIndex(nextIdx);
    playTrack(CAFE_PLAYLIST[nextIdx]);
  };

  useEffect(() => {
    const handleFirstTouch = () => {
      if (!hasInteracted) {
        setHasInteracted(true);
        playTrack(CAFE_PLAYLIST[0]);
      }
    };

    window.addEventListener('pointerdown', handleFirstTouch, { once: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstTouch);
      stopSynthAndRain();
      if (audioRef.current) audioRef.current.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="inline-flex items-center bg-white border border-neutral-200 rounded-full p-0.5 shadow-2xs">
      <audio ref={audioRef} loop preload="none" />

      {/* Tombol Play / Mute + Nama Vibe */}
      <button
        type="button"
        onClick={handleTogglePlay}
        title={isPlaying ? 'Matikan musik' : 'Putar musik kafe'}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all ${
          isPlaying
            ? 'bg-[#2D5A4C] text-white'
            : 'text-neutral-600 hover:text-[#1E1E1E]'
        }`}
      >
        {isPlaying ? (
          <>
            <Volume2 className="w-3.5 h-3.5 animate-pulse" />
            <span>{currentTrack.label}</span>
          </>
        ) : (
          <>
            <VolumeX className="w-3.5 h-3.5 text-neutral-400" />
            <Music className="w-3 h-3 text-neutral-400" />
          </>
        )}
      </button>

      {/* Tombol Next Track untuk ganti suasana lagu */}
      <button
        type="button"
        onClick={handleNextTrack}
        title="Ganti suasana musik (Warm Jazz / Lo-Fi Rain / Bossa Café)"
        className="p-1.5 text-neutral-500 hover:text-[#2D5A4C] rounded-full transition-colors"
      >
        <SkipForward className="w-3 h-3" />
      </button>
    </div>
  );
}