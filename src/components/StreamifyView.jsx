import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Search,
  Play,
  Heart,
  Plus,
  ListMusic,
  Key,
  Sparkles,
  Trash2,
  Music2,
  Check
} from 'lucide-react';

export default function StreamifyView() {
  const {
    catalog,
    playlists,
    likedTracks,
    currentTrack,
    playTrack,
    toggleLike,
    createPlaylist,
    addToPlaylist,
    removeFromPlaylist,
    ytApiKey,
    saveYtApiKey
  } = useApp();

  const [tab, setTab] = useState('browse'); // browse | liked | playlist:<id>
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searchSource, setSearchSource] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  const [newPlName, setNewPlName] = useState('');
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [keyInput, setKeyInput] = useState(ytApiKey);
  const [addDropdown, setAddDropdown] = useState(null);

  const runSearch = async (e) => {
    e?.preventDefault();
    setSearchError('');
    if (!query.trim()) {
      setSearchResults(null);
      return;
    }
    setSearching(true);
    try {
      const params = new URLSearchParams({ q: query.trim() });
      if (ytApiKey) params.set('apiKey', ytApiKey);
      const res = await fetch(`/api/music/search?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Search failed');
      setSearchResults(data.tracks || []);
      setSearchSource(data.source || 'catalog');
      setTab('browse');
    } catch (err) {
      setSearchError(err.message);
    } finally {
      setSearching(false);
    }
  };

  const handleCreatePlaylist = async (e) => {
    e.preventDefault();
    if (!newPlName.trim()) return;
    const pl = await createPlaylist(newPlName.trim());
    setNewPlName('');
    if (pl) setTab(`playlist:${pl.id}`);
  };

  const activePlaylist = tab.startsWith('playlist:')
    ? playlists.find((p) => p.id === tab.slice(9))
    : null;

  const displayedTracks =
    tab === 'liked'
      ? likedTracks
      : activePlaylist
      ? activePlaylist.tracks
      : searchResults !== null
      ? searchResults
      : catalog;

  return (
    <div className="flex h-full overflow-hidden bg-gradient-to-b from-[#0f172a] via-[#090d16] to-[#07090e]">
      {/* Left Sidebar */}
      <div className="flex w-64 shrink-0 flex-col border-r border-white/10 bg-black/30 p-4">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-black">
              <Music2 className="h-5 w-5" />
            </div>
            <span className="font-display text-lg font-bold tracking-wide text-white">Streamify</span>
          </div>
          <button
            onClick={() => setShowKeyModal((v) => !v)}
            className={`rounded-lg p-1.5 text-xs transition ${
              ytApiKey ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/5 text-zinc-400 hover:text-white'
            }`}
            title="YouTube Data API v3 Key"
          >
            <Key className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-1">
          <button
            onClick={() => setTab('browse')}
            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
              tab === 'browse' ? 'bg-white/10 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Sparkles className="h-4 w-4 text-emerald-400" />
            Discover & YT Sync
          </button>
          <button
            onClick={() => setTab('liked')}
            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
              tab === 'liked' ? 'bg-white/10 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Heart className="h-4 w-4 text-pink-400" />
            Liked Songs ({likedTracks.length})
          </button>
        </div>

        <div className="mt-6 mb-2 flex items-center justify-between px-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Playlists</span>
        </div>

        <form onSubmit={handleCreatePlaylist} className="mb-3 flex gap-1.5">
          <input
            type="text"
            value={newPlName}
            onChange={(e) => setNewPlName(e.target.value)}
            placeholder="New playlist..."
            className="min-w-0 flex-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-white outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500 text-black hover:brightness-110"
          >
            <Plus className="h-4 w-4" />
          </button>
        </form>

        <div className="flex-1 space-y-1 overflow-y-auto pr-1">
          {playlists.map((pl) => (
            <button
              key={pl.id}
              onClick={() => setTab(`playlist:${pl.id}`)}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition ${
                tab === `playlist:${pl.id}` ? 'bg-emerald-500/20 text-emerald-300' : 'text-zinc-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2">
                <ListMusic className="h-4 w-4 shrink-0" />
                <span className="truncate">{pl.name}</span>
              </div>
              <span className="text-[11px] text-zinc-500">{pl.tracks.length}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden p-6">
        {/* Search Bar */}
        <form onSubmit={runSearch} className="mb-5 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search songs, paste ANY YouTube URL / Video ID, or use YT API key..."
              className="w-full rounded-full border border-white/10 bg-white/5 py-2.5 pl-10 pr-4 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-bold text-black transition hover:brightness-110 disabled:opacity-50"
          >
            {searching ? 'Searching...' : 'Search YT'}
          </button>
          {searchResults !== null && (
            <button
              type="button"
              onClick={() => { setQuery(''); setSearchResults(null); setSearchError(''); }}
              className="rounded-full border border-white/10 px-4 py-2 text-xs text-zinc-300 hover:bg-white/5"
            >
              Clear
            </button>
          )}
        </form>

        {showKeyModal && (
          <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-semibold text-emerald-300">
                Optional: YouTube Data API v3 Key (for live search across all of YouTube)
              </span>
              <button onClick={() => setShowKeyModal(false)} className="text-xs text-zinc-400 hover:text-white">
                Close
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="password"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="AIzaSy..."
                className="flex-1 rounded-lg border border-white/10 bg-black/50 px-3 py-1.5 text-xs text-white outline-none"
              />
              <button
                onClick={() => { saveYtApiKey(keyInput.trim()); setShowKeyModal(false); }}
                className="rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-bold text-black"
              >
                Save Key
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-zinc-400">
              Even without a key, you can paste any YouTube URL or Video ID in the search bar to play &amp; add it to your playlists!
            </p>
          </div>
        )}

        {searchError && (
          <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs text-red-300">
            {searchError}
          </div>
        )}

        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">
            {tab === 'liked'
              ? 'Liked Songs'
              : activePlaylist
              ? `${activePlaylist.name} (by ${activePlaylist.owner})`
              : searchResults !== null
              ? `Search Results (${searchSource})`
              : 'Featured YouTube-Synced Mixes'}
          </h2>
          {displayedTracks.length > 0 && (
            <button
              onClick={() => playTrack(displayedTracks[0], displayedTracks)}
              className="flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-1.5 text-xs font-bold text-black shadow hover:scale-105 transition"
            >
              <Play className="h-3.5 w-3.5 fill-black" />
              Play All
            </button>
          )}
        </div>

        {/* Track List */}
        <div className="flex-1 space-y-1.5 overflow-y-auto pr-2">
          {displayedTracks.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 text-sm text-zinc-500">
              No tracks here yet. Search or paste a YouTube link above!
            </div>
          ) : (
            displayedTracks.map((track, idx) => {
              const active = currentTrack?.ytId === track.ytId;
              const liked = likedTracks.some((t) => t.ytId === track.ytId);
              return (
                <div
                  key={`${track.ytId}-${idx}`}
                  className={`group flex items-center justify-between rounded-xl px-3 py-2 transition ${
                    active ? 'bg-emerald-500/15 border border-emerald-500/30' : 'hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <div
                    onClick={() => playTrack(track, displayedTracks)}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-3"
                  >
                    <span className="w-5 text-center text-xs text-zinc-500">{idx + 1}</span>
                    <img src={track.thumbnail} alt="" className="h-11 w-11 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className={`truncate text-sm font-semibold ${active ? 'text-emerald-300' : 'text-white'}`}>
                        {track.title}
                      </div>
                      <div className="truncate text-xs text-zinc-400">
                        {track.artist} {track.genre ? `• ${track.genre}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="hidden sm:inline text-xs text-zinc-500 mr-2">{track.duration}</span>
                    <button
                      onClick={() => toggleLike(track)}
                      className={`rounded-full p-1.5 transition ${
                        liked ? 'text-emerald-400' : 'text-zinc-500 hover:text-white'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${liked ? 'fill-emerald-400' : ''}`} />
                    </button>

                    <div className="relative">
                      <button
                        onClick={() => setAddDropdown(addDropdown === track.ytId ? null : track.ytId)}
                        className="rounded-full p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                        title="Add to playlist"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                      {addDropdown === track.ytId && (
                        <div className="absolute right-0 top-8 z-30 w-48 rounded-xl border border-white/10 bg-[#121723] p-1.5 shadow-2xl">
                          {playlists.map((pl) => {
                            const has = pl.tracks.some((t) => t.ytId === track.ytId);
                            return (
                              <button
                                key={pl.id}
                                onClick={async () => {
                                  await addToPlaylist(pl.id, track);
                                  setAddDropdown(null);
                                }}
                                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-zinc-200 hover:bg-emerald-500/20"
                              >
                                <span className="truncate">{pl.name}</span>
                                {has && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {activePlaylist && (
                      <button
                        onClick={() => removeFromPlaylist(activePlaylist.id, track.ytId)}
                        className="rounded-full p-1.5 text-zinc-500 hover:text-red-400"
                        title="Remove from playlist"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
