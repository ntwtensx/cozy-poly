import React from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import CornerCell from './CornerCell';
import TileCell from './TileCell';

const CAMERA_PRESETS = {
  iso: { tiltX: '48deg', rotateZ: '45deg', scale: 1 },
  cinematic: { tiltX: '58deg', rotateZ: '45deg', scale: 1.07 },
  flat: { tiltX: '0deg', rotateZ: '0deg', scale: 1 }
};

export default function GameBoard({
  board,
  tileStateMap,
  world,
  cameraMode,
  parallax,
  onSelectTile,
  onDemoFlip,
  isFlipping
}) {
  const preset = CAMERA_PRESETS[cameraMode] || CAMERA_PRESETS.iso;
  const isFlat = cameraMode === 'flat';

  const boardStyle = {
    '--board-tilt-x': preset.tiltX,
    '--board-rotate-z': preset.rotateZ,
    '--board-scale': preset.scale,
    '--parallax-x': isFlat ? '0deg' : `${parallax.x}deg`,
    '--parallax-y': isFlat ? '0deg' : `${parallax.y}deg`
  };

  return (
    <div className="board-stage relative z-20 w-full h-full flex items-center justify-center">
      <div
        style={boardStyle}
        className={`board-ring ${isFlat ? 'is-flat' : 'is-iso'}`}
      >
        {/* ชั้นเงาวงแหวนด้านล่าง ทำให้เห็นมิติกระดานลอยตัวเหนือพื้นหลัง */}
        <div className="board-shadow-ring" />

        {/* ช่องเดิน 40 ช่องรอบนอก */}
        {board.map((tile) => {
          const isCorner = tile.type.startsWith('corner_');
          if (isCorner) {
            return (
              <CornerCell
                key={tile.index}
                tile={tile}
                isFlipped={world.isFlipped}
                onSelect={onSelectTile}
              />
            );
          }
          return (
            <TileCell
              key={tile.index}
              tile={tile}
              state={tileStateMap[tile.index]}
              onSelect={onSelectTile}
            />
          );
        })}

        {/* พื้นที่เว้าโล่ง 9x9 ตรงกลาง ทะลุลงไปเห็นแสงและหิ่งห้อย */}
        <div
          style={{ gridRow: '2 / 11', gridColumn: '2 / 11' }}
          className="pointer-events-none relative z-20 flex items-center justify-center"
        >
          <div className="billboard-upright pointer-events-auto">
            <div className="animate-cozy-float flex flex-col items-center justify-center px-6 py-5 rounded-[28px] bg-white/55 backdrop-blur-md border border-white/85 shadow-[0_18px_40px_rgba(64,48,32,0.14)] text-center">
              <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-widest font-semibold text-[#8C7A6B]">
                <Sparkles className="w-3 h-3 text-[#D49A2A]" />
                Cozy Poly World
              </span>

              <h2 className="text-xl font-bold text-[#3B312B] mt-1">
                กองกลาง {Number(world.jackpotPot || 0).toLocaleString()} ฿
              </h2>

              <div
                className={`mt-1.5 px-3 py-0.5 rounded-full text-[11px] font-semibold border ${
                  world.isFlipped
                    ? 'bg-emerald-50/90 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50/90 text-amber-700 border-amber-200'
                }`}
              >
                {world.isFlipped ? 'โหมดป่าแห่งความร่มเย็น' : 'โหมดเกาะชายหาดสวรรค์'}
              </div>

              <button
                type="button"
                onClick={onDemoFlip}
                disabled={isFlipping}
                className="mt-3.5 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#3B312B] hover:bg-[#52443B] text-white text-xs font-medium shadow-md transition active:scale-95 disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isFlipping ? 'animate-spin' : ''}`} />
                ทดสอบพลิกมุม 2 & 4
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}