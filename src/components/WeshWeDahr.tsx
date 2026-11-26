'use client';

import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Bot, BookOpen, Check, ChevronDown, Diamond, Eye, Layers, LockKeyhole, Monitor, Play, RotateCcw, Trophy, Users } from 'lucide-react';
import {
  getBotCardAction,
  nextRound,
  ROUND_COUNT,
  playCardAction,
  startMatch,
  totalScore,
  TURNS_PER_ROUND,
} from '@/lib/weshWeDahr';
import type { CardAction, CardMatch, CardPlayer } from '@/lib/weshWeDahr';
import styles from '@/app/wesh-we-dahr/table.module.css';

const digitFormatter = new Intl.NumberFormat('ar-EG', { useGrouping: false });
const number = (value: number) => digitFormatter.format(value);
const slots = [0, 1, 2] as const;

const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#e2fd92] px-4 py-2.5 text-sm font-black text-[#231829] transition hover:bg-[#ecffb7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e2fd92]';
const secondary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#cfa9c8]/35 bg-[#281d31] px-4 py-2.5 text-sm font-bold text-[#f6e2ec] transition hover:bg-[#4b344b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd0b5]';

export function WeshWeDahr() {
  const [game, setGame] = useState<CardMatch | null>(null);

  useEffect(() => {
    if (!game) return;
    const action = getBotCardAction(game);
    if (!action) return;
    const wait = game.phase === 'memorize' ? 330 : 600;
    const timer = setTimeout(() => {
      setGame((current) => current === game ? playCardAction(current, action) : current);
    }, wait);
    return () => clearTimeout(timer);
  }, [game]);

  const dispatch = (action: CardAction) => {
    setGame((current) => current ? playCardAction(current, action) : current);
  };

  if (!game) return <Setup onStart={(players) => setGame(startMatch(players))} />;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-black sm:text-4xl">وشّ وضهر</h1>
        <p className="rounded-full border border-[#e2fd92]/30 bg-[#e2fd92]/10 px-3.5 py-1.5 text-sm font-bold text-[#e2fd92]">
          الجولة {number(game.round)} من {number(ROUND_COUNT)}
        </p>
      </div>
      <ul className="mb-4 grid grid-cols-2 gap-2.5 sm:flex sm:gap-3" aria-label="مجموع النقاط">
        {game.players.map((player, seat) => {
          const active = game.phase !== 'score' && game.seat === seat;
          return (
            <li
              key={seat}
              aria-current={active ? 'true' : undefined}
              className={`flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border px-3 py-2.5 sm:px-4 ${active ? 'border-[#e2fd92]/45 bg-[#e2fd92]/10' : 'border-white/12 bg-[#251a2d]'}`}
            >
              <span className="flex min-w-0 items-center gap-2 font-bold">
                {player.bot && <Bot className="size-4 shrink-0 text-[#ffc5af]" aria-hidden="true" />}
                <bdi className="truncate" title={player.name}>{player.name}</bdi>
              </span>
              <span className="shrink-0 text-sm font-semibold text-[#ffcbb7]">{number(totalScore(game, seat))} نقطة</span>
            </li>
          );
        })}
      </ul>

      {game.phase === 'score' ? (
        <Results
          game={game}
          onContinue={() => setGame(game.round === ROUND_COUNT ? startMatch(game.players) : nextRound(game))}
          onSetup={() => setGame(null)}
        />
      ) : (
        <Table game={game} dispatch={dispatch} />
      )}
      <Rules />
    </>
  );
}

function Setup({ onStart }: { onStart: (players: CardPlayer[]) => void }) {
  const [mode, setMode] = useState<'bot' | 'local'>('bot');
  const [count, setCount] = useState(2);
  const [names, setNames] = useState(['', '', '', '']);
  const playerCount = mode === 'bot' ? 1 : count;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const players: CardPlayer[] = names.slice(0, playerCount).map((name, seat) => ({
      name: name.trim() || (mode === 'bot' ? 'أنت' : `لاعب ${number(seat + 1)}`),
    }));
    if (mode === 'bot') players.push({ name: 'الكمبيوتر', bot: true });
    onStart(players);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
      <section className={`flex flex-col justify-between gap-5 overflow-hidden rounded-[1.55rem] border border-[#ffc1a8]/20 p-5 sm:gap-8 sm:p-9 ${styles.felt}`}>
        <div>
          <h1 className="text-[clamp(2.85rem,7vw,5.4rem)] leading-[1.1] font-black text-[#fff5e6]">وشّ وضهر<span className="text-[#e2fd92]">.</span></h1>
          <p className="mt-4 max-w-sm text-lg leading-relaxed text-[#f2dbe6]">افتكر كروتك، وبدّل بذكاء. اللي يجمع أقل نقاط يكسب.</p>
        </div>
        <div dir="ltr" className="pointer-events-none my-1 flex min-h-32 select-none items-center justify-center drop-shadow-xl [--card-width:5.25rem] sm:my-4 sm:min-h-42 sm:[--card-width:7.6rem]" aria-hidden="true">
          <div className="translate-x-5 rotate-[-16deg]"><PlayingCard value={null} /></div>
          <div className="relative z-10 -translate-y-3 rotate-[-2deg]"><PlayingCard value={3} /></div>
          <div className="-translate-x-5 rotate-[15deg]"><PlayingCard value={null} /></div>
        </div>
        <Rules />
      </section>

      <form onSubmit={submit} className="flex flex-col gap-5 rounded-[1.55rem] border border-white/12 bg-[#261b2e] p-5 sm:p-8 lg:self-center">
        <fieldset>
          <legend className="mb-3 text-xl font-black">هتلعب مع مين؟</legend>
          <div className="grid grid-cols-2 gap-2.5">
            {([
              { value: 'bot', label: 'ضد الكمبيوتر', icon: Monitor },
              { value: 'local', label: 'على نفس الجهاز', icon: Users },
            ] as const).map(({ value, icon: Icon, label }) => (
              <button
                key={value}
                type="button"
                onClick={() => setMode(value)}
                aria-pressed={mode === value}
                className="flex min-h-18 flex-col items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#34233d] p-2 text-sm font-bold text-[#f8e5ec] transition hover:border-[#ffc1a8]/65 aria-pressed:border-[#e2fd92]/65 aria-pressed:bg-[#e2fd92]/12 aria-pressed:text-[#e2fd92]"
              >
                <Icon className="size-5" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </fieldset>

        {mode === 'local' && (
          <fieldset>
            <legend className="mb-2 text-sm font-bold">عدد اللاعبين</legend>
            <div className="flex gap-2">
              {[2, 3, 4].map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={count === value}
                  onClick={() => setCount(value)}
                  className="size-11 rounded-lg border border-white/15 bg-[#34233d] text-base font-black hover:border-[#ffc1a8]/65 aria-pressed:border-[#e2fd92]/65 aria-pressed:text-[#e2fd92]"
                >
                  {number(value)}
                </button>
              ))}
            </div>
          </fieldset>
        )}
        <div className={mode === 'local' ? 'grid gap-3 sm:grid-cols-2' : 'grid gap-3'}>
          {names.slice(0, playerCount).map((name, seat) => {
            const label = mode === 'bot' ? 'اسمك' : `اسم اللاعب ${number(seat + 1)}`;
            return (
              <label key={seat} className="grid min-w-0 gap-1.5 text-sm font-semibold text-[#ead7e6]">
                {label}
                <input
                  value={name}
                  onChange={(event) => setNames(names.map((current, index) =>
                    index === seat ? event.target.value : current
                  ))}
                  placeholder="اختياري"
                  maxLength={20}
                  dir="auto"
                  className="min-h-11 w-full rounded-lg border border-white/15 bg-[#1b1423] px-3 text-base text-white placeholder:text-[#bba6bf] focus-visible:outline-2 focus-visible:outline-[#e2fd92]"
                />
              </label>
            );
          })}
        </div>
        <button type="submit" className={`w-full ${primary}`}>
          <Play className="size-4 fill-current" aria-hidden="true" />
          ابدأ اللعب
        </button>
      </form>
    </div>
  );
}

function Rules() {
  return (
    <details className="group mt-4 rounded-xl border border-white/14 bg-[#211728]/75 text-[#f8e5ef]">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2.5 rounded-xl px-4 py-2.5 font-bold focus-visible:outline-2 focus-visible:outline-[#e2fd92] [&::-webkit-details-marker]:hidden">
        <BookOpen className="size-5 text-[#ffc1a8]" aria-hidden="true" />
        طريقة اللعب
        <ChevronDown className="ms-auto size-5 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <ol className="list-decimal space-y-2.5 border-t border-white/10 px-4 pt-3 pb-4 ps-9 text-sm leading-relaxed text-[#eeddea]">
        <li>في أول كل جولة، شوف الكارت الأوسط بس من كروتك التلاتة واحفظ رقمه.</li>
        <li>في دورك اسحب كارت وبدّله بكارت من عندك أو سيبه مكشوف. ممكن كمان تاخد الكارت المكشوف وتبدّله على طول.</li>
        <li>مرة واحدة في الجولة، ممكن تستخدم دورك عشان تبصّ على كارت من عندك من غير تبديل.</li>
        <li>بعد {number(TURNS_PER_ROUND)} أدوار لكل لاعب، بتتكشف الكروت. لو كارتين الطرف نفس الرقم، بيتحسب كارت الوسط بس. أقل مجموع بعد {number(ROUND_COUNT)} جولات يكسب، والمتعادلين في أقل مجموع بيكسبوا مع بعض.</li>
      </ol>
    </details>
  );
}

function PlayingCard({
  value,
  onClick,
  label,
  cancelled = false,
  pile = false,
}: {
  value: number | null;
  onClick?: () => void;
  label?: string;
  cancelled?: boolean;
  pile?: boolean;
}) {
  const classes = `relative grid aspect-[.72] w-[var(--card-width,4.25rem)] shrink-0 place-items-center rounded-[14%] border text-[#351e33] sm:w-[var(--card-width,5.65rem)] ${value === null
    ? `border-[#ffcbb7]/75 ${styles.cardBack}`
    : value <= 3 ? 'border-[#f3ffd3] bg-[#e4f8ad]' : value >= 7 ? 'border-[#ffdfd0] bg-[#ffaf9f]' : 'border-[#fff5dd] bg-[#fff0d2]'} ${pile ? styles.drawPile : 'shadow-[0_5px_12px_#160d19a0]'} ${cancelled ? 'opacity-60' : ''}`;
  const contents = value === null ? (
    <span className="grid size-[46%] rotate-45 place-items-center rounded-[23%] border-2 border-[#ffc1a8] bg-[#44263f]">
      <Diamond className="size-[58%] fill-[#e2fd92] text-[#e2fd92]" aria-hidden="true" />
    </span>
  ) : (
    <>
      <span className="absolute start-[12%] top-[5%] text-xs font-black sm:text-sm" aria-hidden="true">{number(value)}</span>
      <span className={`text-[clamp(1.8rem,5.5vw,3.7rem)] leading-none font-black ${cancelled ? 'line-through' : ''}`} aria-hidden="true">{number(value)}</span>
      <Diamond className="absolute end-[11%] bottom-[8%] size-[13%]" aria-hidden="true" />
    </>
  );
  const name = label ?? (value === null ? 'كارت مقلوب' : `كارت رقم ${number(value)}`);
  if (onClick) {
    return (
      <button
        type="button"
        aria-label={name}
        onClick={onClick}
        className={`${classes} cursor-pointer ring-2 ring-[#e2fd92]/65 transition hover:-translate-y-1 hover:ring-[#e2fd92] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e2fd92] motion-reduce:transition-none`}
      >
        {contents}
      </button>
    );
  }
  return <span role="img" aria-label={name} className={classes}>{contents}</span>;
}

function CardPile({ label, value, action }: { label: string; value: number | null; action?: () => void }) {
  const content = (
    <>
      <span aria-hidden="true"><PlayingCard value={value} pile={value === null} /></span>
      <span className="text-sm font-bold">{label}</span>
    </>
  );
  const classes = 'flex min-w-0 flex-col items-center gap-3 rounded-xl px-2 py-1.5 text-center sm:px-4';
  return action ? (
    <button type="button" aria-label={label} onClick={action} className={`${classes} cursor-pointer bg-[#e2fd92]/9 text-[#e2fd92] ring-1 ring-[#e2fd92]/38 transition hover:bg-[#e2fd92]/18 focus-visible:outline-2 focus-visible:outline-[#e2fd92]`}>
      {content}
    </button>
  ) : (
    <div className={`${classes} text-[#f3dce4]`}>{content}</div>
  );
}

const moveDescriptions = {
  stock_swap: 'بدّل كارت من الرزمة.',
  discard_swap: 'أخد الكارت المكشوف وبدّل.',
  discard: 'ساب الكارت اللي سحبه مكشوف.',
  peek: 'بصّ على كارت من كروته.',
};

function Table({ game, dispatch }: { game: CardMatch; dispatch: (action: CardAction) => void }) {
  const player = game.players[game.seat];
  const perform = (type: Exclude<CardAction['type'], 'SELECT'>) => dispatch({ type });
  const ready = !player.bot && game.phase === 'ready';
  const touchCard = !player.bot && (game.phase === 'choose' || game.phase === 'peek');
  const privateSlot = game.phase === 'memorize' ? 1 : game.peekedSlot;

  let instruction: ReactNode;
  if (player.bot) instruction = 'الكمبيوتر بيفكّر…';
  else if (game.phase === 'memorize') instruction = 'احفظ رقم الكارت الأوسط قبل ما تغطّيه.';
  else if (game.phase === 'choose') instruction = 'اختار كارت من إيدك تبدّله.';
  else if (game.phase === 'peek') instruction = 'اختار كارت من إيدك تبصّ عليه.';
  else if (game.phase === 'peeked') instruction = 'احفظ الرقم، وبعدها غطّي الكارت عشان يخلص دورك.';
  else instruction = 'اسحب من الرزمة أو خُد الكارت المكشوف.';

  return (
    <section className={`relative overflow-hidden rounded-[1.55rem] border border-[#ffc1a8]/22 ${styles.felt}`} aria-label="طاولة اللعب">
      {game.handoff ? (
        <div className="flex min-h-[28rem] flex-col items-center justify-center gap-4 p-5 text-center">
          <div className="grid size-14 place-items-center rounded-2xl border border-[#ffc1a8]/35 bg-[#271a31] text-[#ffc1a8]">
            <LockKeyhole className="size-6" aria-hidden="true" />
          </div>
          <h2 className="max-w-full text-2xl font-black">الدور على <bdi className="break-all">{player.name}</bdi></h2>
          <p className="text-base text-[#f3dde8]">سلّم الجهاز للاعب اللي عليه الدور.</p>
          <button type="button" onClick={() => perform('HANDOFF')} className={primary}>
            <Check className="size-4" aria-hidden="true" />
            أنا جاهز
          </button>
        </div>
      ) : (
        <div className="p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#efd7e1]/18 pb-3">
            <div className="min-w-0">
              <h2 className="font-black"><bdi className="break-all">{player.name}</bdi></h2>
              <p role="status" className="mt-0.5 text-sm leading-relaxed text-[#f6dce6]">{instruction}</p>
            </div>
            {game.phase !== 'memorize' && (
              <span className="rounded-lg bg-[#271a31] px-2.5 py-1.5 text-sm font-semibold text-[#ffcbb7]">
                الدور {number(game.turns[game.seat] + 1)} من {number(TURNS_PER_ROUND)}
              </span>
            )}
          </div>

          {game.phase !== 'memorize' && (
            <div className="my-4 flex min-h-[7.4rem] items-start justify-center gap-2 sm:my-5 sm:gap-3">
              <CardPile value={null} label={ready ? 'اسحب كارت' : 'رزمة السحب'} action={ready ? () => perform('DRAW') : undefined} />
              {game.incoming?.source === 'stock' && !player.bot ? (
                <CardPile value={game.incoming.card} label={`الكارت اللي سحبته · ${number(game.incoming.card)}`} />
              ) : (
                <CardPile value={game.discard[0]} label={ready ? `خُد المكشوف · ${number(game.discard[0])}` : `المكشوف · ${number(game.discard[0])}`} action={ready ? () => perform('TAKE') : undefined} />
              )}
            </div>
          )}

          <div className={`mx-auto grid w-full max-w-sm justify-items-center gap-3 rounded-2xl border border-[#f5b6ce]/22 bg-[#23182dbc] px-3 py-4 ${game.phase === 'memorize' ? 'my-10' : ''}`}>
            <h3 className="text-sm font-bold text-[#ffe0d5]">{player.bot ? 'كروت الكمبيوتر' : 'كروتك'}</h3>
            <div className="flex max-w-full gap-2.5 sm:gap-3">
              {slots.map((slot) => (
                <PlayingCard
                  key={slot}
                  value={!player.bot && slot === privateSlot ? game.hands[game.seat][slot] : null}
                  label={touchCard ? `اختار الكارت ${number(slot + 1)}` : undefined}
                  onClick={touchCard ? () => dispatch({ type: 'SELECT', slot }) : undefined}
                />
              ))}
            </div>
          </div>

          {!player.bot && (
            <div className="mt-4 flex min-h-11 flex-wrap items-center justify-center gap-2">
              {(game.phase === 'memorize' || game.phase === 'peeked') && (
                <button type="button" onClick={() => perform('HIDE')} className={primary}>
                  غطّي الكارت
                </button>
              )}
              {ready && (
                game.peekUsed[game.seat] ? (
                  <span className="text-sm font-semibold text-[#efd6e3]">استخدمت النظرة في الجولة دي.</span>
                ) : (
                  <button type="button" onClick={() => perform('PEEK')} className={secondary}>
                    <Eye className="size-4" aria-hidden="true" />
                    بصّ على كارت وأنهِ دورك
                  </button>
                )
              )}
              {game.phase === 'choose' && game.incoming?.source === 'stock' && (
                <button type="button" onClick={() => perform('DISCARD')} className={secondary}>سيبه مكشوف</button>
              )}
              {(game.phase === 'peek' || game.incoming?.source === 'discard') && (
                <button type="button" onClick={() => perform('CANCEL')} className={secondary}>رجوع لاختيار الحركة</button>
              )}
            </div>
          )}

          {game.lastMove && game.phase !== 'memorize' && (
            <p className="mt-3 text-center text-sm text-[#f3d5e3]">
              <bdi>{game.players[game.lastMove.seat].name}</bdi> {moveDescriptions[game.lastMove.type]}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function Results({ game, onContinue, onSetup }: { game: CardMatch; onContinue: () => void; onSetup: () => void }) {
  const finalRound = game.round === ROUND_COUNT;
  const roundPoints = game.scores.at(-1) ?? [];
  const totals = game.players.map((_, seat) => totalScore(game, seat));
  const topScore = Math.min(...(finalRound ? totals : roundPoints));
  const winners = game.players.filter((_, seat) => (finalRound ? totals : roundPoints)[seat] === topScore);
  const title = finalRound
    ? winners.length > 1 ? 'تعادل على المركز الأول' : 'الفائز بالمباراة'
    : winners.length > 1 ? 'تعادل في الجولة' : 'الفائز بالجولة';

  return (
    <section className={`rounded-[1.55rem] border border-[#e2fd92]/24 p-4 sm:p-6 ${styles.felt}`} aria-label="النتيجة">
      <div className="mb-5 flex flex-wrap items-center gap-3" role="status">
        <span className="grid size-11 place-items-center rounded-xl bg-[#e2fd92] text-[#2a1c32]">
          <Trophy className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-lg font-bold text-[#f5dbe8]">{title}</h2>
          <p className="text-2xl font-black text-[#e2fd92]">{winners.map((player) => player.name).join('، ')}</p>
        </div>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2">
        {game.players.map((player, seat) => {
          const hand = game.hands[seat];
          const cancelled = hand[0] === hand[2];
          return (
            <li key={seat} className="rounded-xl border border-white/14 bg-[#26192c] p-3 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-black"><bdi className="break-all">{player.name}</bdi></h3>
                <span className="text-sm font-bold text-[#ffc1a8]">الجولة {number(roundPoints[seat])} · المجموع {number(totals[seat])}</span>
              </div>
              <div className="my-4 flex max-w-full justify-center gap-2.5 [--card-width:3.5rem] sm:[--card-width:4.4rem]">
                {hand.map((card, slot) => (
                  <PlayingCard
                    key={slot}
                    value={card}
                    cancelled={cancelled && slot !== 1}
                    label={cancelled && slot !== 1 ? `كارت رقم ${number(card)} غير محسوب` : undefined}
                  />
                ))}
              </div>
              {cancelled && <p className="text-sm text-[#edd5e1]">كارتا الطرف متطابقان، فبيتحسب كارت الوسط بس.</p>}
            </li>
          );
        })}
      </ul>

      <div className="mt-5 flex flex-wrap gap-2.5">
        <button type="button" onClick={onContinue} className={primary}>
          {finalRound ? <RotateCcw className="size-4" aria-hidden="true" /> : <Layers className="size-4" aria-hidden="true" />}
          {finalRound ? 'العب من جديد' : 'الجولة اللي بعدها'}
        </button>
        {finalRound && <button type="button" onClick={onSetup} className={secondary}>غيّر اللاعبين</button>}
      </div>
    </section>
  );
}
