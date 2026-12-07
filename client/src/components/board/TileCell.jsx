import React from 'react';
import { Crown, Home, Sparkles } from 'lucide-react';

export default function TileCell({ tile, state, onSelect }) {
  const isLandmark = tile.type === 'landmark';
  const isFate = tile.type === 'fate';

  return (
    <button
      type="button"
      onClick={() => onSelect(tile)}
      style={{
        gridRow: tile.grid.row,
        gridColumn: tile.grid.col,
        backgroundColor: isLandmark ? tile.soft : '#FFFDF9'
      }}
      className="tile-3d relative flex flex-col items-center justify-center p-0.5 cursor-pointer group focus:outline-none"
    >
      {/* แถบสีประจำโซน */}
      <div
        style={{ backgroundColor: tile.accent }}
        className="absolute inset-x-1 top-1 h-1.5 rounded-full opacity-90"
      />

      {/* ไอคอนกลางช่อง */}
      <div
        style={{ color: tile.accent }}
        className="billboard-upright flex flex-col items-center justify-center mt-1 pointer-events-none"
      >
        {isLandmark && <Crown className="w-4 h-4 drop-shadow-sm" />}
        {isFate && <Sparkles className="w-3.5 h-3.5" />}
        {tile.type === 'house' && <Home className="w-3.5 h-3.5 opacity-80" />}

        <span className="text-[8px] font-semibold text-[#5B4D42] mt-0.5 opacity-80">
          #{tile.index}
        </span>
      </div>

      {/* จุดแสดงระดับอัปเกรด (ถ้ามีเจ้าของ) */}
      {state?.tier > 0 && (
        <div className="absolute bottom-1 flex gap-0.5">
          {Array.from({ length: state.tier }).map((_, idx) => (
            <span
              key={idx}
              style={{ backgroundColor: tile.accent }}
              className="w-1.5 h-1.5 rounded-full"
            />
          ))}
        </div>
      )}
    </button>
  );
}