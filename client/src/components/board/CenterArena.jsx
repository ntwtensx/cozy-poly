import React from 'react';
import { motion } from 'framer-motion';
import { Dices, RefreshCw, Sparkles, UserPlus } from 'lucide-react';

const PIP_MAP = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8]
};

function DieFace({ value, isRolling }) {
  const pips = PIP_MAP[value] || PIP_MAP[1];
  return (
    <motion.div
      animate={
        isRolling
          ? { rotate: [0, -18, 22, -14, 10, 0], scale: [1, 1.12, 0.94, 1.08, 1] }
          : { rotate: 0, scale: 1 }
      }
      transition={{ duration: 0.45, repeat: isRolling ? Infinity : 0 }}
      className="w-11 h-11 rounded-2xl bg-gradient-to-br from-white to-[#F3E9DA] border-2 border-white shadow-[0_6px_0_#D8C9B4,0_10px_18px_rgba(64,46,30,0.2)] p-2 grid grid-cols-3 grid-rows-3 gap-0.5 place-items-center"
    >
      {Array.from({ length: 9 }).map((_, idx) => (
        <span
          key={idx}
          className={`w-2 h-2 rounded-full transition-opacity ${
            pips.includes(idx)
              ? value === 1
                ? 'bg-[#C95B49] opacity-100'
                : 'bg-[#3B312B] opacity-100'
              : 'opacity-0'
          }`}
        />
      ))}
    </motion.div>
  );
}

export default function CenterArena({
  world,
  rules,
  dice,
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
    <div
      style={{ gridRow: '2 / 11', gridColumn: '2 / 11' }}
      className="pointer-events-none relative z-20 flex items-center justify-center"
    >
      <div className="billboard-upright pointer-events-auto">
        <div className="animate-cozy-float w-[240px] sm:w-[270px] flex flex-col items-center justify-center px-5 py-4 rounded-[30px] bg-white/65 backdrop-blur-md border border-white/90 shadow-[0_20px_44px_rgba(64,48,32,0.16)] text-center">
          {/* หัวข้อ + กองกลาง */}
          <div className="w-full flex items-center justify-between text-[10px] font-semibold text-[#8C7A6B]">
            <span className="inline-flex items-center gap-1 uppercase tracking-wider">
              <Sparkles className="w-3 h-3 text-[#D49A2A]" />
              Cozy Poly
            </span>
            <button
              type="button"
              onClick={onDemoFlip}
              disabled={isFlipping}
              title="ทดสอบพลิกมุม 2 & 4"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/80 hover:bg-white text-[#6E5D50] border border-[#E8DEC8] transition"
            >
              <RefreshCw className={`w-2.5 h-2.5 ${isFlipping ? 'animate-spin' : ''}`} />
              พลิกโลก
            </button>
          </div>

          <h2 className="text-lg sm:text-xl font-bold text-[#3B312B] mt-1">
            กองกลาง {Number(world.jackpotPot || 0).toLocaleString()} ฿
          </h2>

          {/* สถานะโลก + เกจรอบพลิกโลก */}
          <div className="mt-1 flex items-center gap-1.5">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                world.isFlipped
                  ? 'bg-emerald-50/90 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50/90 text-amber-700 border-amber-200'
              }`}
            >
              {world.isFlipped ? 'โหมดป่าแห่งความร่มเย็น' : 'โหมดเกาะชายหาดสวรรค์'}
            </span>
            <span className="text-[10px] font-medium text-[#7D6C5E]">
              รอบพลิก {lapProgress}/{lapsTarget}
            </span>
          </div>

          {/* ลูกเต๋า 2 ลูก */}
          <div className="flex items-center justify-center gap-3.5 my-3.5">
            <DieFace value={dice[0]} isRolling={isRolling} />
            <DieFace value={dice[1]} isRolling={isRolling} />
          </div>

          {/* ปุ่มทอยลูกเต๋า หรือ ปุ่มเข้าเมือง */}
          {currentPlayer ? (
            <button
              type="button"
              onClick={onRoll}
              disabled={!canRoll}
              className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold shadow-md transition active:scale-95 ${
                canRoll
                  ? 'bg-gradient-to-r from-[#D98A4E] to-[#C96F4B] hover:brightness-105 text-white'
                  : 'bg-[#D8CEC0] text-[#7D6C5E] cursor-not-allowed'
              }`}
            >
              <Dices className={`w-4 h-4 ${isRolling ? 'animate-spin' : ''}`} />
              {isRolling
                ? 'กำลังทอยและเดินหมาก...'
                : currentPlayer.rollEnergy > 0
                  ? `ทอยลูกเต๋า (${currentPlayer.rollEnergy}/${rules?.maxRollEnergy || 10})`
                  : 'พลังงานหมด รอรีเจนเต๋า'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#3B312B] hover:bg-[#52443B] text-white text-xs font-bold shadow-md transition active:scale-95"
            >
              <UserPlus className="w-4 h-4" />
              สร้างตัวละคร / เข้าเมือง
            </button>
          )}
        </div>
      </div>
    </div>
  );
}