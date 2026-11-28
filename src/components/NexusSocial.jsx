import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Send,
  MessageSquare,
  Hash,
  Users,
  ThumbsUp,
  Plus,
  MessageCircle,
  UserCheck
} from 'lucide-react';

export default function NexusSocial() {
  const { user, token, onlineUsers, sendWs, subscribeWs } = useApp();
  const [view, setView] = useState('chat'); // chat | forum
  const [activeRoom, setActiveRoom] = useState('global'); // global | racing | voxel | dm:<username>
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [allUsers, setAllUsers] = useState([]);

  // Forum state
  const [threads, setThreads] = useState([]);
  const [selectedThreadId, setSelectedThreadId] = useState(null);
  const [showNewThread, setShowNewThread] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newCategory, setNewCategory] = useState('Racing');
  const [replyText, setReplyText] = useState('');

  const chatEndRef = useRef(null);

  // Load users & forum threads
  useEffect(() => {
    fetch('/api/users')
      .then((r) => r.json())
      .then((d) => setAllUsers(d.users || []))
      .catch(() => {});

    fetch('/api/forum/threads')
      .then((r) => r.json())
      .then((d) => setThreads(d.threads || []))
      .catch(() => {});
  }, [onlineUsers]);

  // Load chat history for active room
  useEffect(() => {
    if (!token) return;
    fetch(`/api/chat/history?room=${encodeURIComponent(activeRoom)}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((r) => r.json())
      .then((d) => setMessages(d.messages || []))
      .catch(() => {});
  }, [activeRoom, token]);

  // Subscribe to real-time WS messages & forum updates
  useEffect(() => {
    return subscribeWs((msg) => {
      if (msg.type === 'chat_message') {
        const m = msg.message;
        const isCurrentDm =
          activeRoom.startsWith('dm:') &&
          m.room.startsWith('dm:') &&
          ((m.sender === user?.username && activeRoom === `dm:${m.room.slice(3)}`) ||
            (m.sender === activeRoom.slice(3) && m.room === `dm:${user?.username}`));

        if (m.room === activeRoom || isCurrentDm) {
          setMessages((prev) => [...prev, m]);
        }
      } else if (msg.type === 'forum_update') {
        setThreads(msg.threads || []);
      }
    });
  }, [activeRoom, user?.username, subscribeWs]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    sendWs({ type: 'chat_send', room: activeRoom, text: text.trim() });
    setText('');
  };

  const createThread = (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim()) return;
    sendWs({ type: 'forum_create', title: newTitle.trim(), body: newBody.trim(), category: newCategory });
    setNewTitle('');
    setNewBody('');
    setShowNewThread(false);
  };

  const sendReply = (e) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedThreadId) return;
    sendWs({ type: 'forum_reply', threadId: selectedThreadId, body: replyText.trim() });
    setReplyText('');
  };

  const activeThread = threads.find((t) => t.id === selectedThreadId);
  const otherUsers = allUsers.filter((u) => u.username !== user?.username);

  return (
    <div className="flex h-full overflow-hidden bg-[#080b12]">
      {/* Left Sidebar: Channels, Direct Messages, Forum */}
      <div className="flex w-64 shrink-0 flex-col border-r border-white/10 bg-black/30 p-4">
        <div className="mb-4 grid grid-cols-2 rounded-xl bg-white/5 p-1">
          <button
            onClick={() => setView('chat')}
            className={`rounded-lg py-1.5 text-xs font-bold transition ${
              view === 'chat' ? 'bg-emerald-500 text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Live Chat
          </button>
          <button
            onClick={() => setView('forum')}
            className={`rounded-lg py-1.5 text-xs font-bold transition ${
              view === 'forum' ? 'bg-cyan-400 text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Forum
          </button>
        </div>

        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          Public Channels
        </div>
        <div className="space-y-1">
          {[
            { id: 'global', label: 'global-hub' },
            { id: 'racing', label: 'racing-lobby' },
            { id: 'voxel', label: 'voxel-builders' }
          ].map((ch) => (
            <button
              key={ch.id}
              onClick={() => { setView('chat'); setActiveRoom(ch.id); }}
              className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm transition ${
                view === 'chat' && activeRoom === ch.id
                  ? 'bg-emerald-500/20 text-emerald-300 font-semibold'
                  : 'text-zinc-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Hash className="h-4 w-4" />
              <span>{ch.label}</span>
            </button>
          ))}
        </div>

        <div className="mt-5 mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          <span>Direct Messages</span>
          <span className="text-emerald-400">{onlineUsers.length} online</span>
        </div>
        <div className="flex-1 space-y-1 overflow-y-auto pr-1">
          {otherUsers.length === 0 ? (
            <div className="px-2 py-2 text-xs text-zinc-500">
              No other users registered yet. Open another browser/incognito tab to test live 2-user DMs!
            </div>
          ) : (
            otherUsers.map((u) => {
              const isOnline = onlineUsers.includes(u.username);
              const dmId = `dm:${u.username}`;
              return (
                <button
                  key={u.username}
                  onClick={() => { setView('chat'); setActiveRoom(dmId); }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-sm transition ${
                    view === 'chat' && activeRoom === dmId
                      ? 'bg-cyan-500/20 text-cyan-300 font-semibold'
                      : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: isOnline ? '#10b981' : '#52525b' }} />
                    <span className="truncate">{u.username}</span>
                  </div>
                  {isOnline && <span className="text-[10px] text-emerald-400">ON</span>}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Main Content */}
      {view === 'chat' ? (
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 px-6 py-3.5">
            <div className="flex items-center gap-2">
              {activeRoom.startsWith('dm:') ? (
                <UserCheck className="h-5 w-5 text-cyan-400" />
              ) : (
                <Hash className="h-5 w-5 text-emerald-400" />
              )}
              <span className="font-bold text-white">
                {activeRoom.startsWith('dm:') ? `Direct Message with ${activeRoom.slice(3)}` : `#${activeRoom}`}
              </span>
            </div>
            <span className="text-xs text-zinc-400">Real-time WebSocket Sync</span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-6">
            {messages.map((m) => {
              const isMe = m.sender === user?.username;
              return (
                <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                  <div className="mb-1 flex items-center gap-2 text-xs">
                    <span className="font-bold" style={{ color: m.color || '#10b981' }}>
                      {m.sender}
                    </span>
                    <span className="text-[10px] text-zinc-500">
                      {new Date(m.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div
                    className={`max-w-lg rounded-2xl px-4 py-2 text-sm ${
                      isMe ? 'bg-emerald-500/20 text-emerald-50 border border-emerald-500/30' : 'bg-white/5 text-zinc-200 border border-white/10'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={sendMessage} className="flex gap-3 border-t border-white/10 bg-black/30 p-4">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`Message ${activeRoom.startsWith('dm:') ? activeRoom.slice(3) : '#' + activeRoom}...`}
              className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              className="flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-black hover:brightness-110"
            >
              <Send className="h-4 w-4" />
              Send
            </button>
          </form>
        </div>
      ) : (
        <div className="flex flex-1 flex-col overflow-hidden p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-bold text-white">APEX-VERSE COMMUNITY FORUM</h2>
              <p className="text-xs text-zinc-400">Discuss Racing setups, Voxel builds, and Streamify playlists</p>
            </div>
            <button
              onClick={() => setShowNewThread((v) => !v)}
              className="flex items-center gap-1.5 rounded-xl bg-cyan-400 px-4 py-2 text-xs font-bold text-black hover:brightness-110"
            >
              <Plus className="h-4 w-4" />
              New Thread
            </button>
          </div>

          {showNewThread && (
            <form onSubmit={createThread} className="mb-4 space-y-3 rounded-2xl border border-cyan-500/30 bg-cyan-950/20 p-4">
              <div className="flex gap-3">
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Thread title..."
                  className="flex-1 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none"
                />
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="rounded-lg border border-white/10 bg-black/60 px-3 py-2 text-xs text-white outline-none"
                >
                  <option>Racing</option>
                  <option>Voxel</option>
                  <option>Music</option>
                  <option>General</option>
                </select>
              </div>
              <textarea
                required
                rows={3}
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                placeholder="Write your post..."
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowNewThread(false)} className="px-3 py-1.5 text-xs text-zinc-400">
                  Cancel
                </button>
                <button type="submit" className="rounded-lg bg-cyan-400 px-4 py-1.5 text-xs font-bold text-black">
                  Publish Thread
                </button>
              </div>
            </form>
          )}

          {activeThread ? (
            <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-5">
              <button
                onClick={() => setSelectedThreadId(null)}
                className="mb-3 self-start text-xs font-semibold text-cyan-400 hover:underline"
              >
                ← Back to all threads
              </button>
              <div className="mb-4 border-b border-white/10 pb-4">
                <span className="rounded bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-300">
                  {activeThread.category}
                </span>
                <h3 className="mt-2 text-lg font-bold text-white">{activeThread.title}</h3>
                <p className="mt-2 text-sm text-zinc-300">{activeThread.body}</p>
                <div className="mt-3 flex items-center gap-4 text-xs text-zinc-400">
                  <span>Posted by <b className="text-white">{activeThread.author}</b></span>
                  <button
                    onClick={() => sendWs({ type: 'forum_upvote', threadId: activeThread.id })}
                    className="flex items-center gap-1 rounded bg-white/10 px-2 py-1 text-emerald-300 hover:bg-white/20"
                  >
                    <ThumbsUp className="h-3.5 w-3.5" /> {activeThread.upvotes.length}
                  </button>
                </div>
              </div>

              <div className="flex-1 space-y-2.5 overflow-y-auto pr-2">
                {activeThread.replies.map((r) => (
                  <div key={r.id} className="rounded-xl border border-white/10 bg-black/30 p-3">
                    <div className="mb-1 text-xs font-bold text-emerald-300">{r.author}</div>
                    <div className="text-sm text-zinc-200">{r.body}</div>
                  </div>
                ))}
              </div>

              <form onSubmit={sendReply} className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a reply..."
                  className="flex-1 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none"
                />
                <button type="submit" className="rounded-xl bg-cyan-400 px-4 py-2 text-xs font-bold text-black">
                  Reply
                </button>
              </form>
            </div>
          ) : (
            <div className="flex-1 space-y-2.5 overflow-y-auto pr-2">
              {threads.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setSelectedThreadId(t.id)}
                  className="cursor-pointer rounded-2xl border border-white/10 bg-white/5 p-4 transition hover:border-cyan-400/40 hover:bg-white/10"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-300">
                      {t.category}
                    </span>
                    <div className="flex items-center gap-3 text-xs text-zinc-400">
                      <span className="flex items-center gap-1">
                        <ThumbsUp className="h-3.5 w-3.5 text-emerald-400" /> {t.upvotes.length}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageCircle className="h-3.5 w-3.5 text-cyan-400" /> {t.replies.length}
                      </span>
                    </div>
                  </div>
                  <h3 className="mt-2 font-bold text-white">{t.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-zinc-400">{t.body}</p>
                  <div className="mt-2 text-[11px] text-zinc-500">by {t.author}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
