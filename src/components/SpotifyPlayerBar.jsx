import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Heart,
  Volume2,
  ListPlus,
  Video,
  VideoOff,
  Check
} from 'lucide-react';

export default function SpotifyPlayerBar() {
  const {
    currentTrack,
    isPlaying,
    setIsPlaying,
    nextTrack,
    prevTrack,
    likedTracks,
    toggleLike,
    playlists,
    addToPlaylist
  } = useApp();

  const playerRef = useRef(null);
  const containerRef = useRef(null);
  const [ytReady, setYtReady] = useState(false);
  const [volume, setVolume] = useState(70);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showVideo, setShowVideo] = useState(false);
  const [showPlMenu, setShowPlMenu] = useState(false);
  const [addedMsg, setAddedMsg] = useState('');

  // Load YouTube IFrame API once
  useEffect(() => {
    if (window.YT && window.YT.Player) {
      setYtReady(true);
      return;
    }
    const existing = document.getElementById('yt-iframe-api');
    if (!existing) {
      const tag = document.createElement('script');
      tag.id = 'yt-iframe-api';
      tag.src = 'https://www.youtube.com/iframe_api';
      document.body.appendChild(tag);
    }
    window.onYouTubeIframeAPIReady = () => setYtReady(true);
  }, []);

  // Initialize / update YT player when track changes
  useEffect(() => {
    if (!ytReady || !currentTrack?.ytId || !containerRef.current) return;

    if (!playerRef.current) {
      playerRef.current = new window.YT.Player(containerRef.current, {
        height: '180',
        width: '320',
        videoId: currentTrack.ytId,
        playerVars: {
          autoplay: isPlaying ? 1 : 0,
          controls: 0,
          modestbranding: 1,
          rel: 0
        },
        events: {
          onReady: (e) => {
            e.target.setVolume(volume);
            if (isPlaying) e.target.playVideo();
          },
          onStateChange: (e) => {
            if (e.data === window.YT.PlayerState.ENDED) {
              nextTrack();
            } else if (e.data === window.YT.PlayerState.PLAYING) {
              setIsPlaying(true);
            } else if (e.data === window.YT.PlayerState.PAUSED) {
              setIsPlaying(false);
            }
          }
        }
      });
    } else if (typeof playerRef.current.loadVideoById === 'function') {
      playerRef.current.loadVideoById(currentTrack.ytId);
      if (!isPlaying) playerRef.current.pauseVideo();
    }
  }, [ytReady, currentTrack?.ytId]);

  useEffect(() => {
    const p = playerRef.current;
    if (!p || typeof p.playVideo !== 'function') return;
    if (isPlaying) p.playVideo();
    else p.pauseVideo();
  }, [isPlaying]);

  useEffect(() => {
    const p = playerRef.current;
    if (p && typeof p.setVolume === 'function') p.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    const timer = setInterval(() => {
      const p = playerRef.current;
      if (p && typeof p.getCurrentTime === 'function' && typeof p.getDuration === 'function') {
        const d = p.getDuration() || 0;
        const c = p.getCurrentTime() || 0;
        setDuration(d);
        setProgress(c);
      }
    }, 500);
    return () => clearInterval(timer);
  }, []);

  const seek = (e) => {
    const val = Number(e.target.value);
    setProgress(val);
    if (playerRef.current && typeof playerRef.current.seekTo === 'function') {
      playerRef.current.seekTo(val, true);
    }
  };

  const fmt = (sec) => {
    if (!sec || !isFinite(sec)) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const isLiked = currentTrack && likedTracks.some((t) => t.ytId === currentTrack.ytId);

  return (
    <>
      {/* Floating YouTube Video Preview (or hidden audio engine) */}
      <div
        className={`fixed bottom-24 right-6 z-40 overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl transition-all duration-300 ${
          showVideo ? 'h-[180px] w-[320px] opacity-100' : 'pointer-events-none h-px w-px opacity-0'
        }`}
      >
        <div ref={containerRef} />
      </div>

      {/* Bottom Spotify-style Bar */}
      <div className="z-30 flex h-20 shrink-0 items-center justify-between border-t border-white/10 bg-[#0a0d14]/95 px-4 backdrop-blur-xl">
        {/* Track Info */}
        <div className="flex w-1/3 min-w-0 items-center gap-3">
          {currentTrack ? (
            <>
              <img
                src={currentTrack.thumbnail}
                alt={currentTrack.title}
                className="h-12 w-12 shrink-0 rounded-lg object-cover shadow"
              />
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-white">{currentTrack.title}</div>
                <div className="truncate text-xs text-zinc-400">{currentTrack.artist}</div>
              </div>
              <button
                onClick={() => toggleLike(currentTrack)}
                className={`ml-2 shrink-0 rounded-full p-1.5 transition ${
                  isLiked ? 'text-emerald-400' : 'text-zinc-400 hover:text-white'
                }`}
                title="Like Song"
              >
                <Heart className={`h-4 w-4 ${isLiked ? 'fill-emerald-400' : ''}`} />
              </button>
              <div className="relative">
                <button
                  onClick={() => setShowPlMenu((v) => !v)}
                  className="shrink-0 rounded-full p-1.5 text-zinc-400 transition hover:text-white"
                  title="Add to Playlist"
                >
                  <ListPlus className="h-4 w-4" />
                </button>
                {showPlMenu && (
                  <div className="absolute bottom-10 left-0 z-50 w-56 rounded-xl border border-white/10 bg-[#121723] p-2 shadow-2xl">
                    <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      Add to Playlist
                    </div>
                    {playlists.map((pl) => (
                      <button
                        key={pl.id}
                        onClick={async () => {
                          await addToPlaylist(pl.id, currentTrack);
                          setAddedMsg(pl.name);
                          setTimeout(() => setAddedMsg(''), 1800);
                          setShowPlMenu(false);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-zinc-200 hover:bg-emerald-500/20 hover:text-emerald-300"
                      >
                        <span className="truncate">{pl.name}</span>
                        {addedMsg === pl.name && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="text-xs text-zinc-500">Select a song in Streamify</div>
          )}
        </div>

        {/* Center Controls */}
        <div className="flex w-1/3 flex-col items-center gap-1.5">
          <div className="flex items-center gap-4">
            <button onClick={prevTrack} className="text-zinc-400 transition hover:text-white">
              <SkipBack className="h-5 w-5" />
            </button>
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black shadow transition hover:scale-105"
            >
              {isPlaying ? <Pause className="h-4 w-4 fill-black" /> : <Play className="h-4 w-4 fill-black ml-0.5" />}
            </button>
            <button onClick={nextTrack} className="text-zinc-400 transition hover:text-white">
              <SkipForward className="h-5 w-5" />
            </button>
          </div>
          <div className="flex w-full max-w-md items-center gap-2 text-[11px] text-zinc-400">
            <span className="w-9 text-right">{fmt(progress)}</span>
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={progress}
              onChange={seek}
              className="h-1 flex-1 cursor-pointer accent-emerald-400"
            />
            <span className="w-9">{fmt(duration)}</span>
          </div>
        </div>

        {/* Right Volume & Video Toggle */}
        <div className="flex w-1/3 items-center justify-end gap-3">
          <button
            onClick={() => setShowVideo((v) => !v)}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              showVideo
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-white/10 bg-white/5 text-zinc-400 hover:text-white'
            }`}
            title="Toggle YouTube Video Preview"
          >
            {showVideo ? <Video className="h-3.5 w-3.5" /> : <VideoOff className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">YT Video</span>
          </button>
          <div className="flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-zinc-400" />
            <input
              type="range"
              min={0}
              max={100}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="h-1 w-24 cursor-pointer accent-emerald-400"
            />
          </div>
        </div>
      </div>
    </>
  );
}
