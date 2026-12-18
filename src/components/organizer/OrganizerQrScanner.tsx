'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CameraOff, ScanLine } from 'lucide-react';
import { ghostButton, primaryButton } from '@/components/workspace/DashboardKit';

type Props = { busy: boolean; onScan: (value: string) => Promise<boolean> };
type CameraState = 'idle' | 'starting' | 'active' | 'error';

// Pemindaian dibatasi ~8 fps agar kamera tetap ringan di perangkat gerbang.
const DECODE_INTERVAL_MS = 120;
// Tiket yang sama baru boleh dikirim ulang setelah jeda ini; hasil sukses menunggu QR menjauh.
const RETRY_MS = 2000;
const FRAME_WIDTH = 640;

function cameraErrorMessage(error: unknown): string {
  const name = error instanceof Error ? error.name : '';
  const message = error instanceof Error ? error.message : '';
  if (message === 'unsupported' || message === 'no-video') return 'Browser ini tidak mendukung kamera. Gunakan kolom token di bawah.';
  if (message === 'no-canvas') return 'Pratinjau kamera tidak tersedia di browser ini. Gunakan kolom token di bawah.';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'Kamera tidak diizinkan. Izinkan akses kamera di browser lalu nyalakan lagi.';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'Kamera tidak ditemukan di perangkat ini. Gunakan kolom token di bawah.';
  if (name === 'NotReadableError' || name === 'AbortError') return 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu lalu coba lagi.';
  return 'Kamera gagal dimulai. Coba lagi atau gunakan kolom token.';
}

export default function OrganizerQrScanner({ busy, onScan }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const surface = useRef<HTMLCanvasElement | null>(null);
  const paint = useRef<CanvasRenderingContext2D | null>(null);
  const frame = useRef<number | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const busyRef = useRef(busy);
  const scanRef = useRef(onScan);
  const lastCode = useRef<string | null>(null);
  const retryAt = useRef(0);
  const decodedAt = useRef(0);
  const [state, setState] = useState<CameraState>('idle');
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => { busyRef.current = busy; }, [busy]);
  useEffect(() => { scanRef.current = onScan; }, [onScan]);

  const halt = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    paint.current = null;
    lastCode.current = null;
    retryAt.current = 0;
    decodedAt.current = 0;
  }, []);

  useEffect(() => halt, [halt]);

  const readFrame = useCallback(() => {
    const el = video.current;
    const ctx = paint.current;
    if (!el || !ctx || el.readyState < 2 || !el.videoWidth) return;
    const now = performance.now();
    if (now - decodedAt.current < DECODE_INTERVAL_MS) return;
    decodedAt.current = now;
    const scale = Math.min(1, FRAME_WIDTH / el.videoWidth);
    const width = Math.max(1, Math.round(el.videoWidth * scale));
    const height = Math.max(1, Math.round(el.videoHeight * scale));
    ctx.drawImage(el, 0, 0, width, height);
    const shot = ctx.getImageData(0, 0, width, height);
    const found = jsQR(shot.data, width, height);
    if (!found?.data) {
      lastCode.current = null;
      retryAt.current = 0;
      return;
    }
    const value = found.data;
    if (value === lastCode.current && now < retryAt.current) return;
    if (busyRef.current) return;
    lastCode.current = value;
    retryAt.current = now + RETRY_MS;
    void scanRef.current(value).then((ok) => {
      if (lastCode.current !== value) return;
      retryAt.current = ok ? Number.POSITIVE_INFINITY : performance.now() + RETRY_MS;
    });
  }, []);

  const tick = useCallback(() => {
    const loop = () => {
      frame.current = requestAnimationFrame(loop);
      readFrame();
    };
    loop();
  }, [readFrame]);

  const start = async () => {
    if (state === 'starting' || state === 'active') return;
    setNotice(null);
    setState('starting');
    try {
      const media = navigator.mediaDevices;
      if (!media?.getUserMedia) throw new Error('unsupported');
      const capture = await media.getUserMedia({ video: { facingMode: { ideal: 'environment' } } });
      stream.current = capture;
      const el = video.current;
      if (!el) throw new Error('no-video');
      el.srcObject = capture;
      await el.play();
      const board = surface.current ?? (surface.current = document.createElement('canvas'));
      const ctx = board.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('no-canvas');
      paint.current = ctx;
      decodedAt.current = 0;
      frame.current = requestAnimationFrame(tick);
      setState('active');
    } catch (error) {
      halt();
      setState('error');
      setNotice(cameraErrorMessage(error));
    }
  };

  const stop = () => {
    halt();
    setState('idle');
    setNotice(null);
  };

  const status = notice ?? (state === 'active' ? 'Arahkan kamera ke QR tiket.' : 'Kamera mati — ketik atau tempel token di bawah.');

  return (
    <div className="space-y-3">
      <div className="relative aspect-video overflow-hidden rounded-xl bg-ink">
        <video
          ref={video}
          aria-label="Pratinjau kamera untuk memindai QR tiket"
          playsInline
          muted
          className={`size-full object-cover ${state === 'active' ? '' : 'invisible'}`}
        />
        {state !== 'active' && (
          <div aria-hidden="true" className="absolute inset-0 grid place-content-center justify-items-center gap-2 text-paper/70">
            <ScanLine className="size-7" strokeWidth={1.5} />
            <p className="text-sm">{state === 'starting' ? 'Menyalakan kamera…' : state === 'error' ? 'Kamera tidak aktif' : 'Kamera mati'}</p>
          </div>
        )}
        {state === 'active' && (
          <span aria-hidden="true" className="absolute inset-x-8 inset-y-10 rounded-lg border-2 border-paper/70" />
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {state === 'active' ? (
          <button type="button" onClick={stop} className={ghostButton}>
            <CameraOff aria-hidden="true" className="size-4" /> Matikan kamera
          </button>
        ) : (
          <button type="button" onClick={() => void start()} disabled={state === 'starting'} className={primaryButton}>
            <Camera aria-hidden="true" className="size-4" /> {state === 'starting' ? 'Menyalakan…' : 'Nyalakan kamera'}
          </button>
        )}
      </div>

      <p role="status" aria-live="polite" className="text-sm text-ink/75">{status}</p>
    </div>
  );
}
