'use client';

import { useState } from 'react';
import {
  Bot,
  Check,
  ChevronRight,
  Coins,
  Gavel,
  Home,
  KeyRound,
  Landmark,
  Map,
  Palmtree,
  ShieldAlert,
  Shuffle,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { t } from '@/data/i18n';
import { BOARD_MAPS } from '@/data/maps';
import { BoardMapId, GameSettings, Language } from '@/types/game';

interface SettingsPanelProps {
  settings: GameSettings;
  isHost: boolean;
  locked: boolean; // true while playing
  lang: Language;
  onUpdate: (patch: Partial<GameSettings>) => void;
}

function ToggleSwitch({
  checked,
  disabled,
  onChange,
}: {
  checked: boolean;
  disabled: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
        checked ? 'bg-sky-500 shadow-[0_0_12px_rgba(14,165,233,0.5)]' : 'bg-slate-700/80'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      dir="ltr"
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

export function SettingsPanel({
  settings,
  isHost,
  locked,
  lang,
  onUpdate,
}: SettingsPanelProps) {
  const tr = t(lang);
  const [showMapModal, setShowMapModal] = useState(false);
  const disabled = !isHost || locked;
  const currentMap = BOARD_MAPS[settings.mapId];

  return (
    <>
      <div className="rounded-2xl border border-sky-400/15 bg-[#0b1836]/90 p-4 shadow-xl space-y-4">
        <h3 className="text-center text-sm font-bold text-sky-300 tracking-wide">
          {tr.gameSettings}
        </h3>

        <div className="space-y-3.5 text-sm">
          {/* Maximum players */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Users className="w-4 h-4 text-sky-400 mt-1 shrink-0" />
              <div>
                <div className="font-semibold text-slate-100">{tr.maxPlayers}</div>
                <div className="text-[11px] text-slate-400 leading-snug">{tr.maxPlayersDesc}</div>
              </div>
            </div>
            <select
              disabled={disabled}
              value={settings.maxPlayers}
              onChange={(e) => onUpdate({ maxPlayers: Number(e.target.value) })}
              className="rounded-lg border border-sky-400/25 bg-[#10224a] px-2.5 py-1.5 text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:opacity-50"
            >
              {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          {/* Private room */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <KeyRound className="w-4 h-4 text-sky-400 mt-1 shrink-0" />
              <div>
                <div className="font-semibold text-slate-100">{tr.privateRoom}</div>
                <div className="text-[11px] text-slate-400 leading-snug">{tr.privateRoomDesc}</div>
              </div>
            </div>
            <ToggleSwitch
              checked={settings.privateRoom}
              disabled={disabled}
              onChange={(val) => onUpdate({ privateRoom: val })}
            />
          </div>

          {/* Allow bots */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Bot className="w-4 h-4 text-sky-400 mt-1 shrink-0" />
              <div>
                <div className="flex items-center gap-1.5 font-semibold text-slate-100">
                  <span>{tr.allowBots}</span>
                  <span className="rounded bg-sky-500/25 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                    Beta
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 leading-snug">{tr.allowBotsDesc}</div>
              </div>
            </div>
            <ToggleSwitch
              checked={settings.allowBots}
              disabled={disabled}
              onChange={(val) => onUpdate({ allowBots: val })}
            />
          </div>

          {/* Board map */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Map className="w-4 h-4 text-sky-400 mt-1 shrink-0" />
              <div>
                <div className="font-semibold text-slate-100">{tr.boardMap}</div>
                <div className="text-[11px] text-slate-400 leading-snug">{tr.boardMapDesc}</div>
              </div>
            </div>
            <button
              type="button"
              disabled={disabled}
              onClick={() => setShowMapModal(true)}
              className="text-end shrink-0 group disabled:opacity-60"
            >
              <div className="text-xs font-bold text-white">
                {lang === 'ar' ? currentMap.nameAr.split(' (')[0] : currentMap.nameEn.split(' (')[0]}
              </div>
              <div className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-sky-400 group-hover:text-sky-300">
                <span>{tr.changeMap}</span>
                <ChevronRight className="w-3 h-3" />
              </div>
            </button>
          </div>
        </div>

        <div className="border-t border-sky-400/15 pt-3.5 space-y-3.5">
          <h4 className="text-center text-sm font-bold text-sky-300 tracking-wide">
            {tr.gameplayRules}
          </h4>

          {/* x2 rent */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Coins className="w-4 h-4 text-sky-400 mt-1 shrink-0" />
              <div>
                <div className="text-sm font-semibold text-slate-100">{tr.doubleRent}</div>
                <div className="text-[11px] text-slate-400 leading-snug">{tr.doubleRentDesc}</div>
              </div>
            </div>
            <ToggleSwitch
              checked={settings.doubleRentOnFullSet}
              disabled={disabled}
              onChange={(val) => onUpdate({ doubleRentOnFullSet: val })}
            />
          </div>

          {/* Vacation cash */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Palmtree className="w-4 h-4 text-sky-400 mt-1 shrink-0" />
              <div>
                <div className="text-sm font-semibold text-slate-100">{tr.vacationCash}</div>
                <div className="text-[11px] text-slate-400 leading-snug">{tr.vacationCashDesc}</div>
              </div>
            </div>
            <ToggleSwitch
              checked={settings.vacationCash}
              disabled={disabled}
              onChange={(val) => onUpdate({ vacationCash: val })}
            />
          </div>

          {/* Auction */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Gavel className="w-4 h-4 text-sky-400 mt-1 shrink-0" />
              <div>
                <div className="text-sm font-semibold text-slate-100">{tr.auctionRule}</div>
                <div className="text-[11px] text-slate-400 leading-snug">{tr.auctionRuleDesc}</div>
              </div>
            </div>
            <ToggleSwitch
              checked={settings.auction}
              disabled={disabled}
              onChange={(val) => onUpdate({ auction: val })}
            />
          </div>

          {/* Don't collect rent in prison */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-sky-400 mt-1 shrink-0" />
              <div>
                <div className="text-sm font-semibold text-slate-100">{tr.prisonNoRent}</div>
                <div className="text-[11px] text-slate-400 leading-snug">{tr.prisonNoRentDesc}</div>
              </div>
            </div>
            <ToggleSwitch
              checked={settings.dontCollectRentInPrison}
              disabled={disabled}
              onChange={(val) => onUpdate({ dontCollectRentInPrison: val })}
            />
          </div>

          {/* Mortgage */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Landmark className="w-4 h-4 text-sky-400 mt-1 shrink-0" />
              <div>
                <div className="text-sm font-semibold text-slate-100">{tr.mortgageRule}</div>
                <div className="text-[11px] text-slate-400 leading-snug">{tr.mortgageRuleDesc}</div>
              </div>
            </div>
            <ToggleSwitch
              checked={settings.mortgage}
              disabled={disabled}
              onChange={(val) => onUpdate({ mortgage: val })}
            />
          </div>

          {/* Even build */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Home className="w-4 h-4 text-sky-400 mt-1 shrink-0" />
              <div>
                <div className="text-sm font-semibold text-slate-100">{tr.evenBuildRule}</div>
                <div className="text-[11px] text-slate-400 leading-snug">{tr.evenBuildRuleDesc}</div>
              </div>
            </div>
            <ToggleSwitch
              checked={settings.evenBuild}
              disabled={disabled}
              onChange={(val) => onUpdate({ evenBuild: val })}
            />
          </div>

          {/* Starting cash */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <TrendingUp className="w-4 h-4 text-sky-400 mt-1 shrink-0" />
              <div>
                <div className="text-sm font-semibold text-slate-100">{tr.startingCash}</div>
                <div className="text-[11px] text-slate-400 leading-snug">{tr.startingCashDesc}</div>
              </div>
            </div>
            <select
              disabled={disabled}
              value={settings.startingCash}
              onChange={(e) => onUpdate({ startingCash: Number(e.target.value) })}
              className="rounded-lg border border-sky-400/25 bg-[#10224a] px-2.5 py-1.5 text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:opacity-50"
              dir="ltr"
            >
              {[500, 1000, 1500, 2000, 2500, 3000].map((amt) => (
                <option key={amt} value={amt}>
                  ${amt}
                </option>
              ))}
            </select>
          </div>

          {/* Randomize order */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Shuffle className="w-4 h-4 text-sky-400 mt-1 shrink-0" />
              <div>
                <div className="text-sm font-semibold text-slate-100">{tr.randomizeOrder}</div>
                <div className="text-[11px] text-slate-400 leading-snug">{tr.randomizeOrderDesc}</div>
              </div>
            </div>
            <ToggleSwitch
              checked={settings.randomizeOrder}
              disabled={disabled}
              onChange={(val) => onUpdate({ randomizeOrder: val })}
            />
          </div>
        </div>
      </div>

      {/* Board Map Selector Modal */}
      {showMapModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setShowMapModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-sky-400/25 bg-[#0b1836] p-5 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">{tr.boardMap}</h3>
              <button
                onClick={() => setShowMapModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5">
              {(Object.keys(BOARD_MAPS) as BoardMapId[]).map((id) => {
                const m = BOARD_MAPS[id];
                const selected = settings.mapId === id;
                return (
                  <button
                    key={id}
                    onClick={() => {
                      onUpdate({ mapId: id });
                      setShowMapModal(false);
                    }}
                    className={`w-full text-start rounded-xl border p-3.5 transition ${
                      selected
                        ? 'border-sky-400 bg-sky-500/20 shadow-[0_0_16px_rgba(56,189,248,0.2)]'
                        : 'border-sky-400/15 bg-[#10224a]/60 hover:border-sky-400/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">
                        {lang === 'ar' ? m.nameAr : m.nameEn}
                      </span>
                      {selected && <Check className="w-4 h-4 text-sky-400" />}
                    </div>
                    <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                      {lang === 'ar' ? m.descriptionAr : m.descriptionEn}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
