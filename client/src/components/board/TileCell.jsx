import React from 'react';
import { Crown, Home, Sparkles } from 'lucide-react';
import TileBuilding3D from './TileBuilding3D';

export default function TileCell({ tile, state, onSelect }) {
  const isLandmark = tile.type === 'landmark';
  const isFate = tile.type === 'fate';
  const tier = state?.tier || 0;
  const hasOwner = Boolean(state?.ownerName) && tier > 0;
  const ownerColor = state?.ownerColor || tile.accent;

  const bgStyle = hasOwner
    ? `linear-gradient(145deg, #FFFFFF 0%, ${tile.soft} 100%)`
    : isLandmark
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
        background: bgStyle,
        borderColor: hasOwner ? ownerColor : 'rgba(255, 255, 255, 0.92)'
      }}
      className={`tile-3d relative z-10 flex flex-col items-center justify-center p-0.5 cursor-pointer group focus:outline-none ${
        isLandmark ? 'tile-landmark' : ''
      } ${hasOwner ? 'tile-owned' : ''}`}
    >
      {/* กรอบแปลงที่ดินเรืองแสงสีประจำตัวเจ้าของ (เห็นชัดทันทีว่ามีเจ้าของแล้ว) */}
      {hasOwner && (
        <div
          style={{
            backgroundColor: ownerColor,
            opacity: 0.16
          }}
          className="pointer-events-none absolute inset-[2px] rounded-[8px]"
        />
      )}

      {/* แถบสีประจำโซน */}
      <div
        style={{ backgroundColor: hasOwner ? ownerColor : tile.accent }}
        className={`absolute inset-x-1.5 top-1 rounded-full ${
          isLandmark ? 'h-2 opacity-100' : 'h-1.5 opacity-85'
        }`}
      />

      {/* ลวดลายกรอบเพชรสำหรับช่องการ์ดโชคชะตา */}
      {isFate && (
        <div className="pointer-events-none absolute inset-2 rounded-md border border-dashed border-[#C46D8A]/40" />
      )}

      {/* ถ้ามีเจ้าของ -> แสดงโมเดลบ้าน/แลนด์มาร์ก 3D ของจริงตั้งขึ้นบนช่อง! */}
      {hasOwner ? (
        <TileBuilding3D
          type={tile.type}
          tier={tier}
          ownerColor={ownerColor}
          ownerEmoji={state?.ownerEmoji || '🏠'}
          ownerName={state?.ownerName || ''}
        />
      ) : (
        /* ถ้ายังว่าง -> แสดงไอคอนโปร่งเบาๆ ให้แยกออกทันทีระหว่างช่องว่างกับช่องที่มีอาคาร */
        <div
          style={{ color: tile.accent }}
          className="billboard-upright flex flex-col items-center justify-center mt-0.5 pointer-events-none"
        >
          {isLandmark && (
            <div className="w-6 h-6 rounded-full bg-white/95 shadow-sm flex items-center justify-center">
              <Crown className="w-3.5 h-3.5" />
            </div>
          )}
          {isFate && <Sparkles className="w-4 h-4" />}
          {tile.type === 'house' && <Home className="w-3.5 h-3.5 opacity-45" />}

          <span className="text-[8px] font-semibold text-[#5B4D42] mt-0.5 opacity-70">
            #{tile.index}
          </span>
        </div>
      )}
    </button>
  );
}