import React from 'react';
import { Crown, Home, Sparkles, Star } from 'lucide-react';

export default function TileCell({ tile, state, onSelect }) {
  const isLandmark = tile.type === 'landmark';
  const isFate = tile.type === 'fate';
  const hasOwner = Boolean(state?.ownerName);
  const ownerColor = state?.ownerColor || tile.accent;
  const tier = state?.tier || 0;

  const bgStyle = isLandmark
    ? `linear-gradient(145deg, #FFFDF8 0%, ${tile.soft} 100%)`
    : isFate
      ? 'linear-gradient(145deg, #FFFDFC 0%, #FCEBF2 100%)'
      : hasOwner
        ? `linear-gradient(145deg, #FFFFFF 0%, ${tile.soft} 100%)`
        : 'linear-gradient(145deg, #FFFFFF 0%, #FAF5EC 100%)';

  return (
    <button
      type="button"
      onClick={() => onSelect(tile)}
      style={{
        gridRow: tile.grid.row,
        gridColumn: tile.grid.col,
        background: bgStyle,
        borderColor: hasOwner ? ownerColor : 'rgba(255, 255, 255, 0.92)'
      }}
      className={`tile-3d relative z-10 flex flex-col items-center justify-center p-0.5 cursor-pointer group focus:outline-none ${
        isLandmark ? 'tile-landmark' : ''
      }`}
    >
      {/* แถบสีประจำโซน (ถ้ามีเจ้าของ แสดงสีเจ้าของด้านล่างควบคู่) */}
      <div
        style={{ backgroundColor: tile.accent }}
        className={`absolute inset-x-1.5 top-1 rounded-full ${
          isLandmark ? 'h-2 opacity-100' : 'h-1.5 opacity-85'
        }`}
      />

      {/* ลวดลายกรอบเพชรสำหรับช่องการ์ดโชคชะตา */}
      {isFate && (
        <div className="pointer-events-none absolute inset-2 rounded-md border border-dashed border-[#C46D8A]/40" />
      )}

      {/* ป้ายสี + อีโมจิเจ้าของที่มุมช่อง */}
      {hasOwner && (
        <div
          style={{ backgroundColor: ownerColor }}
          title={`เจ้าของ: ${state.ownerName}`}
          className="billboard-upright pointer-events-none absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full border border-white shadow-sm flex items-center justify-center text-[9px] leading-none z-20"
        >
          {state.ownerEmoji || '★'}
        </div>
      )}

      {/* ไอคอนกลางช่อง */}
      <div
        style={{ color: hasOwner ? ownerColor : tile.accent }}
        className="billboard-upright flex flex-col items-center justify-center mt-0.5 pointer-events-none"
      >
        {isLandmark && (
          <div className="w-6 h-6 rounded-full bg-white/95 shadow-sm flex items-center justify-center">
            <Crown className="w-3.5 h-3.5" />
          </div>
        )}
        {isFate && <Sparkles className="w-4 h-4" />}
        {tile.type === 'house' && (
          <Home className={`w-3.5 h-3.5 ${hasOwner ? 'opacity-100' : 'opacity-70'}`} />
        )}

        <span className="text-[8px] font-semibold text-[#5B4D42] mt-0.5 opacity-80">
          #{tile.index}
        </span>
      </div>

      {/* ระดับขั้น (แลนด์มาร์กโชว์ดาว 1-5, บ้านโชว์จุด 1-3) */}
      {tier > 0 && (
        <div className="absolute bottom-1 flex items-center justify-center gap-0.5 pointer-events-none">
          {Array.from({ length: tier }).map((_, idx) =>
            isLandmark ? (
              <Star
                key={idx}
                style={{ color: ownerColor, fill: ownerColor }}
                className="w-2 h-2 drop-shadow-sm"
              />
            ) : (
              <span
                key={idx}
                style={{ backgroundColor: ownerColor }}
                className="w-1.5 h-1.5 rounded-full shadow-sm border border-white/60"
              />
            )
          )}
        </div>
      )}
    </button>
  );
}