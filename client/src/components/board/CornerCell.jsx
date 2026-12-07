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
          backgroundColor: tile.soft
        }}
        className="tile-3d relative flex flex-col items-center justify-center p-1 cursor-pointer focus:outline-none"
      >
        <div
          className="billboard-upright flex flex-col items-center justify-center text-center pointer-events-none"
          style={{ color: tile.accent }}
        >
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center shadow-sm mb-0.5 bg-white/90"
            style={{ color: tile.accent }}
          >
            {renderIcon(tile.type, false)}
          </div>
          <span className="text-[10px] font-bold leading-tight drop-shadow-sm bg-white/80 px-1.5 py-0.5 rounded-full">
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
      className="relative cursor-pointer focus:outline-none"
    >
      <motion.div
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ duration: 0.7, type: 'spring', stiffness: 120, damping: 14 }}
        className="flip-card-inner w-full h-full relative"
      >
        {/* ด้านปกติ */}
        <div
          style={{ backgroundColor: tile.soft }}
          className="tile-3d flip-face absolute inset-0 flex items-center justify-center p-1"
        >
          <div
            className="billboard-upright flex flex-col items-center text-center pointer-events-none"
            style={{ color: tile.accent }}
          >
            <div className="w-8 h-8 rounded-full flex items-center justify-center shadow-sm mb-0.5 bg-white/90">
              {renderIcon(tile.type, false)}
            </div>
            <span className="text-[9px] font-bold leading-tight bg-white/85 px-1.5 py-0.5 rounded-full whitespace-nowrap">
              {tile.name}
            </span>
          </div>
        </div>

        {/* ด้านพลิกกลับ (World Flip) */}
        <div
          style={{ backgroundColor: tile.flippedSoft }}
          className="tile-3d flip-face flip-face-back absolute inset-0 flex items-center justify-center p-1"
        >
          <div
            className="billboard-upright flex flex-col items-center text-center pointer-events-none"
            style={{ color: tile.flippedAccent }}
          >
            <div className="w-8 h-8 rounded-full flex items-center justify-center shadow-sm mb-0.5 bg-white/90">
              {renderIcon(tile.type, true)}
            </div>
            <span className="text-[9px] font-bold leading-tight bg-white/85 px-1.5 py-0.5 rounded-full whitespace-nowrap">
              {tile.flippedName}
            </span>
          </div>
        </div>
      </motion.div>
    </button>
  );
}