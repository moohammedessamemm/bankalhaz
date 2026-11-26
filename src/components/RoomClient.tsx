'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Bot,
  Check,
  Copy,
  Crown,
  Globe,
  LogOut,
  MessageSquare,
  Palette,
  Send,
  UserPlus,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AuctionModal } from '@/components/AuctionModal';
import { GameBoard } from '@/components/GameBoard';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { PropertiesModal } from '@/components/PropertiesModal';
import { PropertyPopover } from '@/components/PropertyPopover';
import { SettingsPanel } from '@/components/SettingsPanel';
import { TradeModal } from '@/components/TradeModal';
import { AVATAR_COLORS } from '@/data/avatars';
import { t } from '@/data/i18n';
import { soundFX } from '@/lib/sound';
import { useRoomSync } from '@/lib/useRoomSync';
import { GameAction, Language, TileData } from '@/types/game';

interface RoomClientProps {
  roomCode: string;
  isHostIntent: boolean;
}

export function RoomClient({ roomCode, isHostIntent }: RoomClientProps) {
  const [lang, setLang] = useState<Language>('ar');
  const [muted, setMuted] = useState(false);
  const [identity, setIdentity] = useState<{
    id: string;
    name: string;
    colorId: string;
  } | null>(null);
  const [needNamePrompt, setNeedNamePrompt] = useState(false);
  const [tempName, setTempName] = useState('');
  const [tempColor, setTempColor] = useState('gold');

  const [selectedTile, setSelectedTile] = useState<TileData | null>(null);
  const [showTrade, setShowTrade] = useState(false);
  const [showProps, setShowProps] = useState(false);
  const [showAppearance, setShowAppearance] = useState(false);
  const [localNameInput, setLocalNameInput] = useState('');
  const [showLocalAdd, setShowLocalAdd] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [rolling, setRolling] = useState(false);

  const prevVersionRef = useRef<number>(0);

  // Initialize per-tab player ID + saved profile
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      let tabPlayerId = sessionStorage.getItem('bankalhaz_player_id');
      if (!tabPlayerId) {
        tabPlayerId = `p-${Math.random().toString(36).slice(2, 10)}`;
        sessionStorage.setItem('bankalhaz_player_id', tabPlayerId);
      }

      const savedName = localStorage.getItem('bankalhaz_player_name') || '';
      const savedColor =
        localStorage.getItem('bankalhaz_player_color') || (isHostIntent ? 'sky' : 'gold');
      const savedLang = (localStorage.getItem('bankalhaz_lang') as Language) || 'ar';
      setLang(savedLang);

      if (!savedName && !isHostIntent) {
        setTempColor(savedColor);
        setNeedNamePrompt(true);
      } else {
        setIdentity({
          id: tabPlayerId,
          name: savedName || 'المضيف',
          colorId: savedColor,
        });
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [isHostIntent]);

  const { gameState, connStatus, errorMsg, isHostMode, dispatch } = useRoomSync({
    roomCode,
    playerId: identity?.id ?? '',
    playerName: identity?.name ?? '',
    playerColorId: identity?.colorId ?? 'sky',
    isHostIntent,
  });

  // Trigger audio + dice tumble animation on game state updates
  useEffect(() => {
    if (!gameState) return;
    let raf = 0;
    let stopTimer: ReturnType<typeof setTimeout> | null = null;
    if (prevVersionRef.current !== 0 && gameState.version !== prevVersionRef.current) {
      const latestLog = gameState.logs[0];
      if (latestLog?.textEn.includes('rolled')) {
        soundFX.playDice();
        raf = requestAnimationFrame(() => {
          setRolling(true);
          stopTimer = setTimeout(() => setRolling(false), 450);
        });
      } else if (latestLog?.textEn.includes('built')) {
        soundFX.playBuild();
      } else if (latestLog?.textEn.includes('prison') || latestLog?.textEn.includes('Prison')) {
        soundFX.playPrison();
      } else if (latestLog?.textEn.includes('bid')) {
        soundFX.playBid();
      } else if (latestLog?.tone === 'good') {
        soundFX.playCashIn();
      } else if (latestLog?.tone === 'bad') {
        soundFX.playCashOut();
      }
      if (gameState.status === 'finished') {
        soundFX.playWin();
      }
    }
    prevVersionRef.current = gameState.version;
    return () => {
      if (raf) cancelAnimationFrame(raf);
      if (stopTimer) clearTimeout(stopTimer);
    };
  }, [gameState]);

  const tr = t(lang);

  const toggleLang = () => {
    const next: Language = lang === 'ar' ? 'en' : 'ar';
    setLang(next);
    localStorage.setItem('bankalhaz_lang', next);
  };

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    soundFX.muted = next;
  };

  const copyInviteLink = async () => {
    const url = `${window.location.origin}/room/${roomCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDispatch = (action: GameAction) => {
    dispatch(action);
  };

  // Name prompt for guests arriving directly via invite link
  if (needNamePrompt) {
    return (
      <div
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        className="min-h-screen flex items-center justify-center p-4"
      >
        <div className="w-full max-w-md rounded-2xl border border-sky-400/25 bg-[#0b1836] p-6 shadow-2xl space-y-5">
          <div className="text-center space-y-1">
            <h1 className="text-2xl font-black text-white">{tr.brand}</h1>
            <p className="text-xs text-sky-300">
              {tr.roomCodeLabel}: <span className="font-mono font-bold">{roomCode}</span>
            </p>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-300">{tr.yourName}</label>
            <input
              type="text"
              value={tempName}
              onChange={(e) => setTempName(e.target.value)}
              placeholder={tr.enterName}
              maxLength={18}
              className="w-full rounded-xl border border-sky-400/25 bg-[#071128] px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-300">{tr.chooseAvatar}</label>
            <div className="grid grid-cols-6 gap-2.5 place-items-center py-1">
              {AVATAR_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setTempColor(c.id)}
                  className={`rounded-full p-1 transition ${
                    tempColor === c.id ? 'ring-2 ring-sky-400 scale-110' : 'opacity-80 hover:opacity-100'
                  }`}
                >
                  <PlayerAvatar colorId={c.id} size="md" />
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => {
              const finalName = tempName.trim() || (lang === 'ar' ? 'لاعب' : 'Player');
              localStorage.setItem('bankalhaz_player_name', finalName);
              localStorage.setItem('bankalhaz_player_color', tempColor);
              const tabPlayerId =
                sessionStorage.getItem('bankalhaz_player_id') ||
                `p-${Math.random().toString(36).slice(2, 10)}`;
              sessionStorage.setItem('bankalhaz_player_id', tabPlayerId);
              setIdentity({ id: tabPlayerId, name: finalName, colorId: tempColor });
              setNeedNamePrompt(false);
            }}
            className="w-full rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 py-3 text-sm font-extrabold text-white shadow-lg shadow-sky-500/25 transition"
          >
            {tr.joinBtn}
          </button>
        </div>
      </div>
    );
  }

  if (!gameState || !identity) {
    return (
      <div
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center"
      >
        <div className="w-12 h-12 rounded-full border-4 border-sky-500/30 border-t-sky-400 animate-spin" />
        <p className="text-sm font-bold text-sky-200">{errorMsg || tr.connecting}</p>
        {errorMsg && (
          <Link
            href="/"
            className="rounded-xl bg-sky-600 hover:bg-sky-500 px-4 py-2 text-xs font-bold text-white"
          >
            {tr.leaveRoom}
          </Link>
        )}
      </div>
    );
  }

  const me = gameState.players.find((p) => p.id === identity.id);

  return (
    <div dir={lang === 'ar' ? 'rtl' : 'ltr'} className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-sky-400/15 bg-[#060f26]/90 backdrop-blur-md px-3 sm:px-6 py-2.5">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center shadow-lg shadow-sky-500/30 font-black text-white text-sm">
                ب
              </div>
              <div>
                <div className="text-sm sm:text-base font-black text-white leading-none">
                  {tr.brand}
                </div>
                <div className="text-[10px] font-bold tracking-widest text-sky-400">
                  bankalhaz
                </div>
              </div>
            </Link>

            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                connStatus === 'connected'
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25'
                  : connStatus === 'local'
                    ? 'bg-sky-500/15 text-sky-300 border border-sky-400/25'
                    : 'bg-amber-500/15 text-amber-300 border border-amber-400/25'
              }`}
            >
              {connStatus === 'error' ? (
                <WifiOff className="w-3 h-3" />
              ) : (
                <Wifi className="w-3 h-3" />
              )}
              <span>
                {connStatus === 'connected'
                  ? tr.connectionOnline
                  : connStatus === 'local'
                    ? tr.connectionLocal
                    : tr.connecting}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={copyInviteLink}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/25 bg-[#0f2046] hover:bg-[#173066] px-3 py-1.5 text-xs font-bold text-sky-200 transition"
            >
              {copiedInvite ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{copiedInvite ? tr.copied : tr.copyInvite}</span>
              <span className="font-mono text-sky-300">{roomCode}</span>
            </button>

            <button
              onClick={toggleSound}
              title={muted ? tr.soundOff : tr.soundOn}
              className="rounded-xl border border-sky-400/20 bg-[#0f2046] hover:bg-[#173066] p-2 text-slate-200 transition"
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4 text-sky-300" />}
            </button>

            <button
              onClick={toggleLang}
              className="inline-flex items-center gap-1 rounded-xl border border-sky-400/20 bg-[#0f2046] hover:bg-[#173066] px-2.5 py-1.5 text-xs font-bold text-slate-200 transition"
            >
              <Globe className="w-3.5 h-3.5 text-sky-400" />
              <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
            </button>

            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-xl border border-rose-400/20 bg-rose-500/10 hover:bg-rose-500/20 px-2.5 py-1.5 text-xs font-bold text-rose-200 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{tr.leaveRoom}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main 3-Column Game Arena */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto p-2.5 sm:p-4 grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)_320px] gap-4 items-start">
        {/* Column 1: Players & Chat */}
        <div className="space-y-3 order-2 lg:order-1">
          <div className="rounded-2xl border border-sky-400/15 bg-[#0b1836]/90 p-3.5 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-sky-300">
                {tr.playersTitle} ({gameState.players.length}/{gameState.settings.maxPlayers})
              </h2>
              {me && gameState.status === 'lobby' && (
                <button
                  onClick={() => setShowAppearance(!showAppearance)}
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-400/25 bg-sky-500/10 hover:bg-sky-500/20 px-2 py-1 text-[11px] font-bold text-sky-200 transition"
                >
                  <Palette className="w-3 h-3" />
                  <span>{tr.changeAppearance}</span>
                </button>
              )}
            </div>

            {/* Appearance Color Picker matching Image 8 */}
            {showAppearance && me && (
              <div className="rounded-xl border border-sky-400/25 bg-[#08132c] p-3 space-y-2">
                <div className="grid grid-cols-4 gap-2 place-items-center">
                  {AVATAR_COLORS.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => {
                        localStorage.setItem('bankalhaz_player_color', c.id);
                        handleDispatch({
                          type: 'UPDATE_APPEARANCE',
                          playerId: me.id,
                          colorId: c.id,
                        });
                        setShowAppearance(false);
                      }}
                      className={`rounded-full p-1 transition ${
                        me.colorId === c.id
                          ? 'ring-2 ring-sky-400 scale-110 bg-sky-500/20'
                          : 'hover:scale-105'
                      }`}
                    >
                      <PlayerAvatar colorId={c.id} size="md" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Player List */}
            <div className="space-y-2">
              {gameState.players.map((p, idx) => {
                const isTurn =
                  gameState.status === 'playing' && gameState.currentTurnIndex === idx;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition ${
                      isTurn
                        ? 'border-sky-400 bg-sky-500/15 shadow-[0_0_16px_rgba(56,189,248,0.2)]'
                        : 'border-sky-400/10 bg-[#0f2046]/70'
                    } ${p.bankrupt ? 'opacity-45 grayscale' : ''}`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <PlayerAvatar colorId={p.colorId} size="sm" active={isTurn} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-white truncate">
                            {p.name}
                          </span>
                          {p.isHost && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                              <Crown className="w-2.5 h-2.5" />
                              {tr.hostBadge}
                            </span>
                          )}
                          {p.isBot && (
                            <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[9px] font-bold text-sky-300">
                              {tr.botBadge}
                            </span>
                          )}
                          {p.isLocal && (
                            <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[9px] font-bold text-cyan-300">
                              {tr.localBadge}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px]">
                          {p.inPrison && (
                            <span className="text-rose-300 font-bold">{tr.inPrisonStatus}</span>
                          )}
                          {p.cash < 0 && !p.bankrupt && (
                            <span className="text-rose-400 font-bold">{tr.inDebtStatus}</span>
                          )}
                          {p.bankrupt && (
                            <span className="text-slate-400 font-bold">{tr.bankruptStatus}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-sm font-black font-mono ${
                          p.cash < 0 ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                        dir="ltr"
                      >
                        ${p.cash}
                      </span>
                      {me?.isHost && gameState.status === 'lobby' && p.id !== me.id && (
                        <button
                          onClick={() =>
                            handleDispatch({
                              type: 'REMOVE_PLAYER',
                              playerId: me.id,
                              targetId: p.id,
                            })
                          }
                          className="text-xs text-slate-400 hover:text-rose-400"
                          title="Remove"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Host Lobby Controls: Add Bot / Add Local Player */}
            {me?.isHost &&
              gameState.status === 'lobby' &&
              gameState.players.length < gameState.settings.maxPlayers && (
                <div className="space-y-2 pt-1">
                  <div className="flex gap-2">
                    {gameState.settings.allowBots && (
                      <button
                        onClick={() => handleDispatch({ type: 'ADD_BOT', playerId: me.id })}
                        className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-sky-400/25 bg-sky-500/15 hover:bg-sky-500/25 py-2 text-xs font-bold text-sky-200 transition"
                      >
                        <Bot className="w-3.5 h-3.5" />
                        <span>{tr.addBot}</span>
                      </button>
                    )}
                    <button
                      onClick={() => setShowLocalAdd(!showLocalAdd)}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-cyan-400/25 bg-cyan-500/10 hover:bg-cyan-500/20 py-2 text-xs font-bold text-cyan-200 transition"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{tr.addLocalPlayer}</span>
                    </button>
                  </div>

                  {showLocalAdd && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!localNameInput.trim()) return;
                        const used = new Set(gameState.players.map((x) => x.colorId));
                        const nextColor =
                          AVATAR_COLORS.find((c) => !used.has(c.id))?.id ?? 'orange';
                        handleDispatch({
                          type: 'ADD_LOCAL_PLAYER',
                          playerId: me.id,
                          name: localNameInput,
                          colorId: nextColor,
                        });
                        setLocalNameInput('');
                        setShowLocalAdd(false);
                      }}
                      className="flex gap-1.5"
                    >
                      <input
                        type="text"
                        value={localNameInput}
                        onChange={(e) => setLocalNameInput(e.target.value)}
                        placeholder={tr.localPlayerName}
                        className="flex-1 rounded-lg border border-sky-400/25 bg-[#071128] px-2.5 py-1.5 text-xs text-white focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-sky-600 hover:bg-sky-500 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        +
                      </button>
                    </form>
                  )}
                </div>
              )}
          </div>

          {/* Chat Box */}
          <div className="rounded-2xl border border-sky-400/15 bg-[#0b1836]/90 p-3.5 shadow-xl space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{tr.chatTitle}</span>
            </div>
            <div className="h-32 overflow-y-auto space-y-1.5 text-xs pe-1">
              {gameState.chat.map((msg) => (
                <div key={msg.id} className="flex items-start gap-1.5">
                  <PlayerAvatar colorId={msg.colorId} size="xs" className="mt-0.5" />
                  <div className="bg-[#10224a]/75 rounded-lg px-2 py-1 flex-1">
                    <span className="font-bold text-sky-300">{msg.playerName}: </span>
                    <span className="text-slate-100 break-words">{msg.text}</span>
                  </div>
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatInput.trim()) return;
                handleDispatch({
                  type: 'SEND_CHAT',
                  playerId: identity.id,
                  text: chatInput,
                });
                setChatInput('');
              }}
              className="flex gap-1.5"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={tr.chatPlaceholder}
                className="flex-1 rounded-xl border border-sky-400/20 bg-[#071128] px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <button
                type="submit"
                className="rounded-xl bg-sky-600 hover:bg-sky-500 p-2 text-white transition"
                aria-label={tr.sendChat}
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>

        {/* Column 2: The Interactive Board */}
        <div className="order-1 lg:order-2 w-full">
          <GameBoard
            state={gameState}
            myPlayerId={identity.id}
            isHostMode={isHostMode}
            rolling={rolling}
            lang={lang}
            copiedInvite={copiedInvite}
            onCopyInvite={copyInviteLink}
            onSelectTile={setSelectedTile}
            onDispatch={handleDispatch}
            onOpenTrade={() => setShowTrade(true)}
            onOpenProperties={() => setShowProps(true)}
          />
        </div>

        {/* Column 3: Game Settings Panel */}
        <div className="order-3">
          <SettingsPanel
            settings={gameState.settings}
            isHost={Boolean(me?.isHost)}
            locked={gameState.status !== 'lobby'}
            lang={lang}
            onUpdate={(patch) =>
              handleDispatch({
                type: 'UPDATE_SETTINGS',
                playerId: identity.id,
                settings: patch,
              })
            }
          />
        </div>
      </main>

      {/* Modals */}
      {selectedTile && (
        <PropertyPopover
          tile={selectedTile}
          state={gameState}
          myPlayerId={identity.id}
          lang={lang}
          onClose={() => setSelectedTile(null)}
          onDispatch={handleDispatch}
        />
      )}

      <AuctionModal
        state={gameState}
        myPlayerId={identity.id}
        lang={lang}
        onDispatch={handleDispatch}
      />

      <TradeModal
        open={showTrade}
        state={gameState}
        myPlayerId={identity.id}
        lang={lang}
        onClose={() => setShowTrade(false)}
        onDispatch={handleDispatch}
      />

      <PropertiesModal
        open={showProps}
        state={gameState}
        myPlayerId={identity.id}
        lang={lang}
        onClose={() => setShowProps(false)}
        onDispatch={handleDispatch}
      />
    </div>
  );
}
