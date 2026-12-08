import React from 'react';
import { Crown, Home, Sparkles } from 'lucide-react';
import TileBuilding3D from './TileBuilding3D';
import TileDrop3D from './TileDrop3D';
import { getTileOwnerPaint } from '../../utils/colorTheme';

export default function TileCell({ tile, state, isVfxTarget = false, vfxType = null, onSelect }) {
  const isLandmark = tile.type === 'landmark';
  const isFate = tile.type === 'fate';
  const tier = state?.tier || 0;
  const hasOwner = Boolean(state?.ownerName) && tier > 0;
  const hasItem = Boolean(state?.boardItem?.type);
  const ownerColor = state?.ownerColor || tile.accent;
  const ownerPaint = hasOwner ? getTileOwnerPaint(state, tile.accent) : tile.accent;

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
        borderColor: isVfxTarget
          ? vfxType === 'white_hole'
            ? '#F59E0B'
            : '#7C3AED'
          : hasOwner
            ? ownerColor
            : 'rgba(255, 255, 255, 0.92)'
      }}
      className={`tile-3d relative z-10 flex flex-col items-center justify-center p-0.5 cursor-pointer group focus:outline-none ${
        isLandmark ? 'tile-landmark' : ''
      } ${hasOwner ? 'tile-owned' : ''} ${isVfxTarget ? 'tile-vfx-pulse' : ''}`}
    >
      {/* กรอบแสงเรืองตอนโดนหลุมดำ/หลุมขาวเล็งเป้า */}
      {isVfxTarget && (
        <div
          className={`pointer-events-none absolute -inset-1 rounded-[12px] border-2 animate-pulse ${
            vfxType === 'white_hole'
              ? 'border-amber-400 bg-amber-300/25 shadow-[0_0_20px_rgba(251,191,36,0.75)]'
              : 'border-violet-500 bg-violet-500/25 shadow-[0_0_22px_rgba(124,58,237,0.85)]'
          }`}
        />
      )}

      {/* พื้นแปลงที่ดินเรืองเฉดไล่สีเจ้าของ */}
      {hasOwner && (
        <div
          style={{ background: ownerPaint, opacity: 0.2 }}
          className="pointer-events-none absolute inset-[2px] rounded-[8px]"
        />
      )}

      {/* แถบสีด้านบนช่อง */}
      <div
        style={{ background: ownerPaint }}
        className={`absolute inset-x-1.5 top-1 rounded-full ${
          isLandmark ? 'h-2 opacity-100' : 'h-1.5 opacity-90'
        }`}
      />

      {isFate && (
        <div className="pointer-events-none absolute inset-2 rounded-md border border-dashed border-[#C46D8A]/40" />
      )}

      {hasOwner ? (
        <TileBuilding3D
          type={tile.type}
          tier={tier}
          ownerColor={ownerColor}
          ownerGradient={ownerPaint}
          ownerEmoji={state?.ownerEmoji || '🏠'}
          ownerName={state?.ownerName || ''}
        />
      ) : (
        <div
          style={{ color: tile.accent }}
          className={`billboard-upright flex flex-col items-center justify-center mt-0.5 pointer-events-none ${
            hasItem ? 'opacity-25' : ''
          }`}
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

      {/* กับดักเปลือกกล้วย / แมวส้ม / กระเป๋าหล่น / คุกกี้แดง ปักแสดงบนพื้นช่อง 3D จริง! */}
      {hasItem && <TileDrop3D item={state.boardItem} hasBuilding={hasOwner} />}
    </button>
  );
}