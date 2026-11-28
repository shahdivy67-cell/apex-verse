import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import AuthModal from './components/AuthModal';
import SpotifyPlayerBar from './components/SpotifyPlayerBar';
import StreamifyView from './components/StreamifyView';
import RacingGame from './components/RacingGame';
import VoxelGame from './components/VoxelGame';
import NexusSocial from './components/NexusSocial';
import {
  Gamepad2,
  Car,
  Flame,
  Box,
  Music2,
  MessageSquare,
  LogOut,
  Wifi,
  WifiOff,
  Users,
  Home,
  Sparkles
} from 'lucide-react';

function HubHome({ onNavigate }) {
  const { user, onlineUsers, playlists } = useApp();

  const cards = [
    {
      id: 'arcade',
      title: 'Asphalt Nitro Arcade',
      subtitle: 'Asphalt Legends Style',
      desc: 'Neon night city, drift-to-charge nitro, Shockwave boost, nitro pickups, AI & live multiplayer.',
      badge: '3D MULTIPLAYER',
      gradient: 'from-cyan-500/20 via-blue-600/10 to-transparent border-cyan-500/30',
      icon: Flame,
      iconColor: 'text-cyan-400'
    },
    {
      id: 'circuit',
      title: 'Pro Circuit GP',
      subtitle: 'Real Racing 3 Style',
      desc: 'Daylight GP circuit, Chase/Hood/Cockpit cameras, lap timing, all supercars unlocked free.',
      badge: '3D MULTIPLAYER',
      gradient: 'from-emerald-500/20 via-teal-600/10 to-transparent border-emerald-500/30',
      icon: Car,
      iconColor: 'text-emerald-400'
    },
    {
      id: 'voxel',
      title: 'Voxel Sandbox',
      subtitle: 'Minecraft Style',
      desc: 'Procedural 3D terrain, 9 block types, day/night cycle, shared persistent multiplayer world.',
      badge: 'SHARED WORLD',
      gradient: 'from-amber-500/20 via-orange-600/10 to-transparent border-amber-500/30',
      icon: Box,
      iconColor: 'text-amber-400'
    },
    {
      id: 'music',
      title: 'Streamify Music',
      subtitle: 'Spotify + YouTube Sync',
      desc: `Play YouTube music in the background while gaming, create playlists (${playlists.length} active), search YT.`,
      badge: 'PERSISTENT AUDIO',
      gradient: 'from-green-500/20 via-emerald-600/10 to-transparent border-green-500/30',
      icon: Music2,
      iconColor: 'text-green-400'
    },
    {
      id: 'nexus',
      title: 'Nexus Chat & Forum',
      subtitle: 'Real-Time Messaging & DMs',
      desc: 'Channels, 1-on-1 Direct Messages per real username, and community forum with upvotes.',
      badge: `${onlineUsers.length} ONLINE`,
      gradient: 'from-fuchsia-500/20 via-purple-600/10 to-transparent border-fuchsia-500/30',
      icon: MessageSquare,
      iconColor: 'text-fuchsia-400'
    }
  ];

  return (
    <div className="h-full overflow-y-auto bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.12),_transparent_55%)] p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" /> ALL FEATURES UNLOCKED FREE
            </div>
            <h1 className="mt-3 font-display text-3xl font-black tracking-wide text-white sm:text-4xl">
              Welcome back, <span className="text-emerald-400">{user?.username}</span>
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              Jump into 3D multiplayer racing, build in the shared voxel world, stream YouTube music, or chat live.
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
            <Users className="h-5 w-5 text-emerald-400" />
            <div>
              <div className="text-lg font-bold text-white">{onlineUsers.length}</div>
              <div className="text-[11px] text-zinc-400">Players Online</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <button
                key={c.id}
                onClick={() => onNavigate(c.id)}
                className={`group flex flex-col justify-between rounded-2xl border bg-gradient-to-br ${c.gradient} p-6 text-left transition hover:scale-[1.02] hover:shadow-2xl`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-black/40 border border-white/10">
                      <Icon className={`h-6 w-6 ${c.iconColor}`} />
                    </div>
                    <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold tracking-wider text-zinc-200">
                      {c.badge}
                    </span>
                  </div>
                  <h2 className="mt-4 font-display text-xl font-bold text-white">{c.title}</h2>
                  <div className="text-xs font-semibold text-zinc-400">{c.subtitle}</div>
                  <p className="mt-2.5 text-sm leading-relaxed text-zinc-300">{c.desc}</p>
                </div>
                <div className="mt-5 text-xs font-bold text-white/80 group-hover:text-emerald-300">
                  Launch Now →
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function MainShell() {
  const { user, authLoading, logout, wsConnected, onlineUsers } = useApp();
  const [activeTab, setActiveTab] = useState('home'); // home | arcade | circuit | voxel | music | nexus

  if (authLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#07090e] text-sm text-zinc-400">
        Connecting to APEX-VERSE...
      </div>
    );
  }

  if (!user) {
    return <AuthModal />;
  }

  const navItems = [
    { id: 'home', label: 'Hub', icon: Home },
    { id: 'arcade', label: 'Asphalt Nitro', icon: Flame },
    { id: 'circuit', label: 'Pro Circuit', icon: Car },
    { id: 'voxel', label: 'Voxel Craft', icon: Box },
    { id: 'music', label: 'Streamify', icon: Music2 },
    { id: 'nexus', label: 'Chat & Forum', icon: MessageSquare }
  ];

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#07090e] text-white">
      {/* Top Navbar */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 bg-[#0a0d14] px-4">
        <div className="flex items-center gap-6">
          <button onClick={() => setActiveTab('home')} className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-500 text-black">
              <Gamepad2 className="h-5 w-5" />
            </div>
            <span className="hidden sm:inline font-display text-base font-black tracking-wider">APEX-VERSE</span>
          </button>

          <nav className="flex items-center gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active ? 'bg-emerald-500 text-black' : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px]">
            {wsConnected ? (
              <Wifi className="h-3 w-3 text-emerald-400" />
            ) : (
              <WifiOff className="h-3 w-3 text-red-400" />
            )}
            <span className="text-zinc-300">{onlineUsers.length} online</span>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: user.color || '#10b981' }} />
            <span>{user.username}</span>
          </div>
          <button
            onClick={logout}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-red-400"
            title="Sign Out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 overflow-hidden">
        {activeTab === 'home' && <HubHome onNavigate={setActiveTab} />}
        {activeTab === 'arcade' && <RacingGame key="arcade" initialMode="arcade" />}
        {activeTab === 'circuit' && <RacingGame key="circuit" initialMode="circuit" />}
        {activeTab === 'voxel' && <VoxelGame />}
        {activeTab === 'music' && <StreamifyView />}
        {activeTab === 'nexus' && <NexusSocial />}
      </main>

      {/* Persistent Spotify-Style Player Bar */}
      <SpotifyPlayerBar />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainShell />
    </AppProvider>
  );
}
