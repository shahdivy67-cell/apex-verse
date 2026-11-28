import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { supabase, isSupabaseEnabled } from '../lib/supabase';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('apex_token') || '');
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [onlineUsers, setOnlineUsers] = useState([]);
  const [wsConnected, setWsConnected] = useState(false);

  // Music / Streamify state
  const [catalog, setCatalog] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [likedTracks, setLikedTracks] = useState([]);
  const [queue, setQueue] = useState([]);
  const [currentTrack, setCurrentTrack] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [ytApiKey, setYtApiKey] = useState(() => localStorage.getItem('apex_yt_key') || '');

  const wsRef = useRef(null);
  const supaChanRef = useRef(null);
  const listenersRef = useRef(new Set());

  const subscribeWs = useCallback((fn) => {
    listenersRef.current.add(fn);
    return () => listenersRef.current.delete(fn);
  }, []);

  const sendWs = useCallback((payload) => {
    if (isSupabaseEnabled && supaChanRef.current) {
      supaChanRef.current.send({ type: 'broadcast', event: 'apex', payload });
      return;
    }
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  // Verify existing token or Supabase session
  useEffect(() => {
    if (isSupabaseEnabled && supabase) {
      supabase.auth.getSession().then(async ({ data }) => {
        const s = data?.session;
        if (s?.user) {
          const uname = s.user.user_metadata?.username || s.user.email?.split('@')[0] || 'Player';
          setUser({ username: uname, color: '#10b981' });
          setToken(s.access_token);
        }
        setAuthLoading(false);
      });
      return;
    }
    if (!token) {
      setAuthLoading(false);
      return;
    }
    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => setUser(data.user))
      .catch(() => {
        localStorage.removeItem('apex_token');
        setToken('');
        setUser(null);
      })
      .finally(() => setAuthLoading(false));
  }, [token]);

  // Fetch initial music data
  const refreshMusic = useCallback(async () => {
    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const [catRes, plRes] = await Promise.all([
        fetch('/api/music/catalog'),
        fetch('/api/music/playlists', { headers })
      ]);
      const catData = await catRes.json();
      const plData = await plRes.json();
      setCatalog(catData.tracks || []);
      setPlaylists(plData.playlists || []);
      setLikedTracks(plData.liked || []);
      if (!currentTrack && catData.tracks?.length) {
        setCurrentTrack(catData.tracks[2]); // default Synthwave Racing mix
        setQueue(catData.tracks);
      }
    } catch (e) {
      console.error('Music load error:', e);
    }
  }, [token, currentTrack]);

  useEffect(() => {
    refreshMusic();
  }, [token]);

  // WebSocket or Supabase Realtime connection
  useEffect(() => {
    if (!token || !user) return;

    if (isSupabaseEnabled && supabase) {
      const chan = supabase.channel('apex-verse-global', {
        config: { presence: { key: user.username } }
      });
      supaChanRef.current = chan;
      chan
        .on('broadcast', { event: 'apex' }, ({ payload }) => {
          for (const fn of listenersRef.current) fn(payload);
        })
        .on('presence', { event: 'sync' }, () => {
          const state = chan.presenceState();
          setOnlineUsers(Object.keys(state));
        })
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED') {
            setWsConnected(true);
            await chan.track({ username: user.username, online_at: new Date().toISOString() });
          }
        });
      return () => {
        setWsConnected(false);
        supabase.removeChannel(chan);
      };
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws`;
    let closedByUs = false;
    let reconnectTimer = null;

    function connect() {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(JSON.stringify({ type: 'auth', token }));
      };

      ws.onmessage = (ev) => {
        try {
          const data = JSON.parse(ev.data);
          if (data.type === 'auth_ok') {
            setWsConnected(true);
          } else if (data.type === 'online_users') {
            setOnlineUsers(data.users || []);
          }
          for (const fn of listenersRef.current) {
            fn(data);
          }
        } catch (e) {
          console.error(e);
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!closedByUs) {
          reconnectTimer = setTimeout(connect, 2000);
        }
      };
    }

    connect();
    return () => {
      closedByUs = true;
      clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [token, user]);

  const login = async (username, password) => {
    if (isSupabaseEnabled && supabase) {
      const email = `${username.toLowerCase()}@apexverse.local`;
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
      setToken(data.session.access_token);
      setUser({ username, color: '#10b981' });
      return;
    }
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    localStorage.setItem('apex_token', data.token);
    setToken(data.token);
    setUser(data.user);
  };

  const register = async (username, password) => {
    if (isSupabaseEnabled && supabase) {
      const email = `${username.toLowerCase()}@apexverse.local`;
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { username } }
      });
      if (error) throw new Error(error.message);
      if (data.user) {
        await supabase.from('profiles').upsert({ id: data.user.id, username, color: '#10b981' });
      }
      if (data.session) {
        setToken(data.session.access_token);
        setUser({ username, color: '#10b981' });
      }
      return;
    }
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Registration failed');
    localStorage.setItem('apex_token', data.token);
    setToken(data.token);
    setUser(data.user);
  };

  const logout = async () => {
    if (isSupabaseEnabled && supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem('apex_token');
    setToken('');
    setUser(null);
    wsRef.current?.close();
  };

  const saveYtApiKey = (key) => {
    localStorage.setItem('apex_yt_key', key);
    setYtApiKey(key);
  };

  const playTrack = (track, list = null) => {
    if (list && Array.isArray(list)) setQueue(list);
    else if (!queue.some((t) => t.ytId === track.ytId)) setQueue((q) => [track, ...q]);
    setCurrentTrack(track);
    setIsPlaying(true);
  };

  const nextTrack = () => {
    if (!queue.length || !currentTrack) return;
    const idx = queue.findIndex((t) => t.ytId === currentTrack.ytId);
    const next = queue[(idx + 1) % queue.length];
    setCurrentTrack(next);
    setIsPlaying(true);
  };

  const prevTrack = () => {
    if (!queue.length || !currentTrack) return;
    const idx = queue.findIndex((t) => t.ytId === currentTrack.ytId);
    const prev = queue[(idx - 1 + queue.length) % queue.length];
    setCurrentTrack(prev);
    setIsPlaying(true);
  };

  const toggleLike = async (track) => {
    if (!token || !track) return;
    const res = await fetch('/api/music/liked', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ track })
    });
    const data = await res.json();
    if (res.ok) setLikedTracks(data.liked || []);
  };

  const createPlaylist = async (name) => {
    if (!token) return;
    const res = await fetch('/api/music/playlists', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name })
    });
    const data = await res.json();
    if (res.ok && data.playlist) {
      setPlaylists((p) => [...p, data.playlist]);
      return data.playlist;
    }
  };

  const addToPlaylist = async (playlistId, track) => {
    if (!token) return;
    const res = await fetch(`/api/music/playlists/${playlistId}/tracks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ track })
    });
    const data = await res.json();
    if (res.ok && data.playlist) {
      setPlaylists((prev) => prev.map((p) => (p.id === playlistId ? data.playlist : p)));
    }
  };

  const removeFromPlaylist = async (playlistId, ytId) => {
    if (!token) return;
    const res = await fetch(`/api/music/playlists/${playlistId}/tracks/${ytId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();
    if (res.ok && data.playlist) {
      setPlaylists((prev) => prev.map((p) => (p.id === playlistId ? data.playlist : p)));
    }
  };

  return (
    <AppContext.Provider
      value={{
        token,
        user,
        authLoading,
        login,
        register,
        logout,
        onlineUsers,
        wsConnected,
        sendWs,
        subscribeWs,
        catalog,
        playlists,
        likedTracks,
        queue,
        currentTrack,
        isPlaying,
        setIsPlaying,
        playTrack,
        nextTrack,
        prevTrack,
        toggleLike,
        createPlaylist,
        addToPlaylist,
        removeFromPlaylist,
        ytApiKey,
        saveYtApiKey,
        refreshMusic
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
