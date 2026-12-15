import { ChevronDown, ChevronUp, Music, Pause, Play, Volume2, VolumeX } from "lucide-react";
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
          width?: number | string;
          height?: number | string;
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (e: { target: YTPlayer }) => void;
            onStateChange?: (e: { data: number }) => void;
            onError?: (e: { data: number }) => void;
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
  const [expanded, setExpanded] = useState(false);
  const [errorCode, setErrorCode] = useState<number | null>(null);

  useEffect(() => {
    let mounted = true;

    function createPlayer() {
      if (!mounted || !hostRef.current || !window.YT?.Player || playerRef.current) {
        return;
      }
      playerRef.current = new window.YT.Player(hostRef.current, {
        width: 224,
        height: 126,
        videoId: YOUTUBE_VIDEO_ID,
        playerVars: {
          autoplay: 1,
          loop: 1,
          playlist: YOUTUBE_VIDEO_ID,
          controls: 1,
          playsinline: 1,
          rel: 0,
        },
        events: {
          onReady: (e) => {
            if (!mounted) return;
            setReady(true);
            try {
              e.target.unMute();
              e.target.playVideo();
            } catch {
              // Browser may block unmuted autoplay until user gesture
            }
          },
          onStateChange: (e) => {
            if (!mounted) return;
            setPlaying(e.data === 1);
          },
          onError: (e) => {
            if (!mounted) return;
            setErrorCode(e.data);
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
    <div className="fixed right-4 bottom-20 z-40 flex flex-col items-end gap-2 md:bottom-5">
      {/* Keep YouTube iframe >= 200px and visible so YouTube allows playback */}
      <div
        className={`overflow-hidden rounded-2xl border border-red-200 bg-black shadow-xl transition-all ${
          expanded ? "h-[126px] w-[224px]" : "h-[126px] w-[224px] sr-only"
        }`}
      >
        <div ref={hostRef} />
      </div>

      <div className="flex items-center gap-2 rounded-full border border-red-200 bg-white/95 px-3 py-1.5 shadow-lg backdrop-blur-md">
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
            {errorCode
              ? "Video non riproducibile"
              : playing
                ? "Bello FiGo · In riproduzione"
                : ready
                  ? "Premi Play"
                  : "Caricamento…"}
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

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-label={expanded ? "Nascondi video" : "Mostra video"}
          className="grid size-7 place-items-center rounded-full bg-zinc-100 text-zinc-800 transition hover:bg-red-50 hover:text-primary"
        >
          {expanded ? (
            <ChevronDown className="size-3.5" />
          ) : (
            <ChevronUp className="size-3.5" />
          )}
        </button>
      </div>
    </div>
  );
}
