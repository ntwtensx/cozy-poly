import React from 'react';
import { Dices, RefreshCw, Sparkles, Trees, Sun, UserPlus } from 'lucide-react';
import Dice3D from './Dice3D';

export default function CenterArena({
  world,
  rules,
  dice,
  rollTick,
  isWaitingRoll,
  lastWasDouble,
  isRolling,
  currentPlayer,
  onRoll,
  onOpenAuth,
  onDemoFlip,
  isFlipping
}) {
  const lapsTarget = rules?.lapsPerWorldFlip || 3;
  const lapProgress = (world.globalLapCount || 0) % lapsTarget;
  const canRoll = Boolean(currentPlayer) && (currentPlayer.rollEnergy || 0) > 0 && !isRolling;

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center">
      <div className="pointer-events-auto translate-y-2 scale-[0.88] sm:scale-100">
        <div className="animate-cozy-float relative w-[268px] sm:w-[292px] rounded-[28px] bg-[#FFFDF9]/92 backdrop-blur-xl border-2 border-white shadow-[0_24px_55px_rgba(59,49,43,0.22),0_0_0_1px_rgba(218,203,182,0.55)] overflow-visible">
          {/* แถบหัวหน้าจอ Smart Screen */}
          <div className="px-4 pt-3.5 pb-2.5 flex items-center justify-between border-b border-[#EFE7DB]">
            <div className="flex items-center gap-1.5">
              <span className="w-6 h-6 rounded-xl bg-gradient-to-br from-[#E6A24E] to-[#C96F4B] text-white flex items-center justify-center shadow-sm">
                <Sparkles className="w-3.5 h-3.5" />
              </span>
              <div className="leading-none">
                <div className="text-xs font-extrabold tracking-wide text-[#3B312B]">
                  COZY POLY
                </div>
                <div className="text-[9px] font-medium text-[#8C7A6B] mt-0.5">
                  Endless Live Board
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onDemoFlip}
              disabled={isFlipping}
              title="ทดสอบพลิกมุม 2 & 4"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F7F1E8] hover:bg-[#EFE5D6] text-[#5B4D42] text-[10px] font-bold border border-[#E6DAC8] transition active:scale-95"
            >
              <RefreshCw className={`w-3 h-3 ${isFlipping ? 'animate-spin' : ''}`} />
              พลิกโลก
            </button>
          </div>

          {/* เนื้อหาหน้าจอ: สถานะโลก + ถาดลูกเต๋า 3D กระโดดเด้ง + ปุ่มทอย */}
          <div className="px-4 pt-3 pb-4 flex flex-col items-center gap-2.5">
            {/* แถบสถานะโหมดโลกและเกจสะสมรอบ */}
            <div className="w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-2xl bg-[#F8F3EB] border border-[#EDE3D4]">
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                  world.isFlipped ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {world.isFlipped ? (
                  <Trees className="w-3.5 h-3.5" />
                ) : (
                  <Sun className="w-3.5 h-3.5" />
                )}
                {world.isFlipped ? 'โหมดป่าแห่งความร่มเย็น' : 'โหมดเกาะชายหาดสวรรค์'}
              </span>
              <span className="text-[10px] font-bold text-[#7D6C5E] bg-white px-2 py-0.5 rounded-full border border-[#EAE0D2]">
                รอบ {lapProgress}/{lapsTarget}
              </span>
            </div>

            {/* เวทีลูกเต๋า 3D ของจริงกระโดดหมุนเด้ง */}
            <Dice3D
              values={dice}
              rollTick={rollTick}
              isWaiting={isWaitingRoll}
              isDouble={lastWasDouble}
            />

            {/* ปุ่มกดทอยลูกเต๋า / เข้าเมือง */}
            {currentPlayer ? (
              <button
                type="button"
                onClick={onRoll}
                disabled={!canRoll}
                className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold shadow-md transition active:scale-95 ${
                  canRoll
                    ? 'bg-gradient-to-r from-[#D98A4E] to-[#C96F4B] hover:brightness-105 text-white shadow-[0_6px_16px_rgba(201,111,75,0.34)]'
                    : 'bg-[#DDD3C5] text-[#7D6C5E] cursor-not-allowed'
                }`}
              >
                <Dices className={`w-4 h-4 ${isRolling ? 'animate-spin' : ''}`} />
                {isRolling
                  ? 'กำลังทอยและเดินหมาก...'
                  : currentPlayer.rollEnergy > 0
                    ? `ทอยลูกเต๋า (${currentPlayer.rollEnergy}/${rules?.maxRollEnergy || 10})`
                    : 'รอรีเจนลูกเต๋า...'}
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#3B312B] hover:bg-[#52443B] text-white text-xs sm:text-sm font-bold shadow-md transition active:scale-95"
              >
                <UserPlus className="w-4 h-4" />
                สร้างตัวละคร / เข้าเมือง
              </button>
            )}
          </div>

          {/* ฐานขาตั้งเรืองแสงด้านล่างหน้าจอ เชื่อมสายตากับช่องเว้า 3D */}
          <div className="pointer-events-none absolute -bottom-3 left-1/2 -translate-x-1/2 w-24 h-2 rounded-full bg-[#3B312B]/20 blur-[4px]" />
        </div>
      </div>
    </div>
  );
}