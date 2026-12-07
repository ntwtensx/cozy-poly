import React from 'react';
import { motion } from 'framer-motion';
import { Flag, Sun, Compass, Gift, Trees } from 'lucide-react';

export default function CornerCell({ tile, isFlipped, onSelect }) {
  const isFlippable =
    tile.type === 'corner_flip_island' || tile.type === 'corner_flip_forest';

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
        className="tile-3d relative z-10 flex flex-col items-center justify-center p-1 cursor-pointer focus:outline-none"
      >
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
          <span className="text-[10px] font-bold leading-tight bg-white/90 px-2 py-0.5 rounded-full shadow-sm whitespace-nowrap">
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
            <span className="text-[9px] font-bold leading-tight bg-white/90 px-2 py-0.5 rounded-full shadow-sm whitespace-nowrap">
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
            <span className="text-[9px] font-bold leading-tight bg-white/90 px-2 py-0.5 rounded-full shadow-sm whitespace-nowrap">
              {tile.flippedName}
            </span>
          </div>
        </div>
      </motion.div>
    </button>
  );
}