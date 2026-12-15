import { Music, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const YOUTUBE_VIDEO_ID = "D4MQZ-C2xZE";

interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  getPlayerState: () => number;
  destroy: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement | string,
        opts: {
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (e: { target: YTPlayer }) => void;
            onStateChange?: (e: { data: number }) => void;
          };
        }
      ) => YTPlayer;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export function BackgroundMusic() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const userPausedRef = useRef(false);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    function createPlayer() {
      if (!mounted || !hostRef.current || !window.YT?.Player || playerRef.current) {
        return;
      }
      playerRef.current = new window.YT.Player(hostRef.current, {
        videoId: YOUTUBE_VIDEO_ID,
        playerVars: {
          autoplay: 1,
          loop: 1,
          playlist: YOUTUBE_VIDEO_ID,
          controls: 0,
          playsinline: 1,
        },
        events: {
          onReady: (e) => {
            if (!mounted) return;
            setReady(true);
            try {
              e.target.unMute();
              e.target.playVideo();
            } catch {
              // Browser may block unmuted autoplay until first user interaction
            }
          },
          onStateChange: (e) => {
            if (!mounted) return;
            // 1 = playing, 2 = paused, 0 = ended
            setPlaying(e.data === 1);
          },
        },
      });
    }

    if (window.YT?.Player) {
      createPlayer();
    } else {
      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevCallback?.();
        createPlayer();
      };
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        document.head.appendChild(tag);
      }
    }

    function unlockAudio() {
      const p = playerRef.current;
      if (!p || userPausedRef.current) return;
      try {
        if (p.isMuted()) {
          p.unMute();
          setMuted(false);
        }
        if (p.getPlayerState() !== 1) {
          p.playVideo();
        }
      } catch {
        // ignore
      }
    }

    window.addEventListener("pointerdown", unlockAudio);
    window.addEventListener("keydown", unlockAudio);

    return () => {
      mounted = false;
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
      try {
        playerRef.current?.destroy();
      } catch {
        // ignore
      }
      playerRef.current = null;
    };
  }, []);

  function togglePlay() {
    const p = playerRef.current;
    if (!p) return;
    if (playing) {
      userPausedRef.current = true;
      p.pauseVideo();
      setPlaying(false);
    } else {
      userPausedRef.current = false;
      if (muted) {
        p.unMute();
        setMuted(false);
      }
      p.playVideo();
      setPlaying(true);
    }
  }

  function toggleMute() {
    const p = playerRef.current;
    if (!p) return;
    if (muted) {
      p.unMute();
      setMuted(false);
    } else {
      p.mute();
      setMuted(true);
    }
  }

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -right-10 -bottom-10 size-1 overflow-hidden opacity-0"
      >
        <div ref={hostRef} />
      </div>

      <div className="fixed right-4 bottom-20 z-40 flex items-center gap-2 rounded-full border border-red-200 bg-white/95 px-3 py-1.5 shadow-lg backdrop-blur-md md:bottom-5">
        <span
          className={`grid size-7 place-items-center rounded-full bg-primary text-white ${
            playing ? "animate-pulse" : ""
          }`}
        >
          <Music className="size-3.5" />
        </span>

        <div className="max-w-36 leading-tight">
          <span className="block truncate text-[11px] font-extrabold text-zinc-900">
            Pasta con Tonno
          </span>
          <span className="block truncate text-[10px] font-semibold text-zinc-500">
            {playing ? "Bello FiGo · In riproduzione" : ready ? "Tocca Play per avviare" : "Caricamento…"}
          </span>
        </div>

        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? "Pausa musica" : "Avvia musica"}
          className="grid size-7 place-items-center rounded-full bg-zinc-100 text-zinc-800 transition hover:bg-red-50 hover:text-primary"
        >
          {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
        </button>

        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? "Riattiva audio" : "Silenzia audio"}
          className="grid size-7 place-items-center rounded-full bg-zinc-100 text-zinc-800 transition hover:bg-red-50 hover:text-primary"
        >
          {muted ? <VolumeX className="size-3.5" /> : <Volume2 className="size-3.5" />}
        </button>
      </div>
    </>
  );
}
