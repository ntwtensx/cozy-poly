import React from 'react';
import { motion } from 'framer-motion';
import { Coins, Flag, Sun, Compass, Gift, Trees } from 'lucide-react';

export default function CornerCell({ tile, isFlipped, jackpotPot = 0, onSelect }) {
  const isFlippable =
    tile.type === 'corner_flip_island' || tile.type === 'corner_flip_forest';
  const isJackpot = tile.type === 'corner_jackpot';

  const renderIcon = (type, flippedState) => {
    if (type === 'corner_start') return <Flag className="w-5 h-5" />;
    if (type === 'corner_jackpot') return <Gift className="w-5 h-5" />;
    if (type === 'corner_flip_island') {
      return flippedState ? <Compass className="w-5 h-5" /> : <Sun className="w-5 h-5" />;
    }
    if (type === 'corner_flip_forest') {
      return flippedState ? <Trees className="w-5 h-5" /> : <Compass className="w-5 h-5" />;
    }
    return null;
  };

  if (!isFlippable) {
    return (
      <button
        type="button"
        onClick={() => onSelect(tile)}
        style={{
          gridRow: tile.grid.row,
          gridColumn: tile.grid.col,
          background: `linear-gradient(145deg, #FFFFFF 0%, ${tile.soft} 100%)`
        }}
        className="tile-3d relative z-20 flex flex-col items-center justify-center p-1 cursor-pointer focus:outline-none"
      >
        {/* ป้ายกองกลางตั้งโดดเด่นเฉพาะมุมที่ 3 (Index #20) */}
        {isJackpot && (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              transform: 'translate(-50%, -50%) translateZ(46px)',
              transformStyle: 'preserve-3d'
            }}
            className="pointer-events-none z-40"
          >
            <div className="billboard-upright flex flex-col items-center -translate-y-12">
              <motion.div
                key={jackpotPot}
                initial={{ scale: 1.18, y: -4 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 280, damping: 16 }}
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-gradient-to-r from-[#FFF9E6] via-[#FFFDF7] to-[#FEF0C3] border-2 border-[#E6B84C] shadow-[0_10px_24px_rgba(180,126,28,0.28)] whitespace-nowrap"
              >
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#F2C14E] to-[#D4921D] text-white flex items-center justify-center shadow-sm">
                  <Coins className="w-3.5 h-3.5" />
                </div>
                <div className="text-left leading-tight">
                  <div className="text-[9px] font-bold uppercase tracking-wider text-[#9A6B16]">
                    เงินกองกลางมุม 3
                  </div>
                  <div className="text-sm font-extrabold text-[#4A3310]">
                    {Number(jackpotPot || 0).toLocaleString()} ฿
                  </div>
                </div>
              </motion.div>
              {/* ขาเสาป้ายปักลงมุมกระดาน */}
              <div className="w-1.5 h-4 bg-gradient-to-b from-[#D49A2A] to-[#9E6E16] rounded-b-full shadow-sm" />
              <div className="w-4 h-1.5 rounded-full bg-[#9E6E16]/30 blur-[1px] -mt-0.5" />
            </div>
          </div>
        )}

        <div
          className="billboard-upright flex flex-col items-center justify-center text-center pointer-events-none"
          style={{ color: tile.accent }}
        >
          <div
            className="w-9 h-9 rounded-2xl flex items-center justify-center shadow-md mb-1 bg-white/95 border border-white"
            style={{ color: tile.accent }}
          >
            {renderIcon(tile.type, false)}
          </div>
          <span className="text-[10px] font-bold leading-tight bg-white/92 px-2 py-0.5 rounded-full shadow-sm whitespace-nowrap">
            {tile.name}
          </span>
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onSelect(tile)}
      style={{ gridRow: tile.grid.row, gridColumn: tile.grid.col }}
      className="relative z-10 cursor-pointer focus:outline-none"
    >
      <motion.div
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ duration: 0.75, type: 'spring', stiffness: 110, damping: 14 }}
        className="flip-card-inner w-full h-full relative"
      >
        {/* ด้านปกติ */}
        <div
          style={{ background: `linear-gradient(145deg, #FFFFFF 0%, ${tile.soft} 100%)` }}
          className="tile-3d flip-face absolute inset-0 flex items-center justify-center p-1"
        >
          <div
            className="billboard-upright flex flex-col items-center text-center pointer-events-none"
            style={{ color: tile.accent }}
          >
            <div className="w-9 h-9 rounded-2xl flex items-center justify-center shadow-md mb-1 bg-white/95 border border-white">
              {renderIcon(tile.type, false)}
            </div>
            <span className="text-[9px] font-bold leading-tight bg-white/92 px-2 py-0.5 rounded-full shadow-sm whitespace-nowrap">
              {tile.name}
            </span>
          </div>
        </div>

        {/* ด้านพลิกกลับ (World Flip) */}
        <div
          style={{ background: `linear-gradient(145deg, #FFFFFF 0%, ${tile.flippedSoft} 100%)` }}
          className="tile-3d flip-face flip-face-back absolute inset-0 flex items-center justify-center p-1"
        >
          <div
            className="billboard-upright flex flex-col items-center text-center pointer-events-none"
            style={{ color: tile.flippedAccent }}
          >
            <div className="w-9 h-9 rounded-2xl flex items-center justify-center shadow-md mb-1 bg-white/95 border border-white">
              {renderIcon(tile.type, true)}
            </div>
            <span className="text-[9px] font-bold leading-tight bg-white/92 px-2 py-0.5 rounded-full shadow-sm whitespace-nowrap">
              {tile.flippedName}
            </span>
          </div>
        </div>
      </motion.div>
    </button>
  );
}