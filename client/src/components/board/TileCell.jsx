import React from 'react';
import { Crown, Home, Sparkles } from 'lucide-react';

export default function TileCell({ tile, state, onSelect }) {
  const isLandmark = tile.type === 'landmark';
  const isFate = tile.type === 'fate';

  const bgStyle = isLandmark
    ? `linear-gradient(145deg, #FFFDF8 0%, ${tile.soft} 100%)`
    : isFate
      ? 'linear-gradient(145deg, #FFFDFC 0%, #FCEBF2 100%)'
      : 'linear-gradient(145deg, #FFFFFF 0%, #FAF5EC 100%)';

  return (
    <button
      type="button"
      onClick={() => onSelect(tile)}
      style={{
        gridRow: tile.grid.row,
        gridColumn: tile.grid.col,
        background: bgStyle
      }}
      className={`tile-3d relative z-10 flex flex-col items-center justify-center p-0.5 cursor-pointer group focus:outline-none ${
        isLandmark ? 'tile-landmark' : ''
      }`}
    >
      {/* แถบสีประจำโซน */}
      <div
        style={{ backgroundColor: tile.accent }}
        className={`absolute inset-x-1.5 top-1 rounded-full ${
          isLandmark ? 'h-2 opacity-100' : 'h-1.5 opacity-85'
        }`}
      />

      {/* ลวดลายกรอบเพชรเบาๆ สำหรับช่องการ์ดโชคชะตา */}
      {isFate && (
        <div className="pointer-events-none absolute inset-2 rounded-md border border-dashed border-[#C46D8A]/35" />
      )}

      {/* ไอคอนตั้งตรงกลางช่อง */}
      <div
        style={{ color: tile.accent }}
        className="billboard-upright flex flex-col items-center justify-center mt-1 pointer-events-none"
      >
        {isLandmark && (
          <div className="w-6 h-6 rounded-full bg-white/90 shadow-sm flex items-center justify-center">
            <Crown className="w-3.5 h-3.5" />
          </div>
        )}
        {isFate && <Sparkles className="w-4 h-4" />}
        {tile.type === 'house' && <Home className="w-3.5 h-3.5 opacity-80" />}

        <span className="text-[8px] font-semibold text-[#5B4D42] mt-0.5 opacity-75">
          #{tile.index}
        </span>
      </div>

      {/* จุดแสดงระดับอัปเกรด */}
      {state?.tier > 0 && (
        <div className="absolute bottom-1 flex gap-0.5">
          {Array.from({ length: state.tier }).map((_, idx) => (
            <span
              key={idx}
              style={{ backgroundColor: tile.accent }}
              className="w-1.5 h-1.5 rounded-full shadow-sm"
            />
          ))}
        </div>
      )}
    </button>
  );
}