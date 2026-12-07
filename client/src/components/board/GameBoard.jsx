import React from 'react';
import { RefreshCw } from 'lucide-react';
import CornerCell from './CornerCell';
import TileCell from './TileCell';

export default function GameBoard({
  board,
  tileStateMap,
  world,
  isIso,
  onSelectTile,
  onDemoFlip,
  isFlipping
}) {
  return (
    <div className="board-stage relative w-full h-full flex items-center justify-center">
      {/* วงแหวนกระดาน 11x11 โปร่งตรงกลาง */}
      <div className={`board-ring ${isIso ? 'is-iso' : 'is-flat'}`}>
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

        {/* ช่องเว้าโล่งตรงกลาง 9x9 ทะลุลงไปเห็นฉากหลัง */}
        <div
          style={{ gridRow: '2 / 11', gridColumn: '2 / 11' }}
          className="pointer-events-none flex items-center justify-center"
        >
          <div className="billboard-upright pointer-events-auto flex flex-col items-center justify-center px-6 py-5 rounded-3xl bg-white/55 backdrop-blur-md border border-white/80 shadow-xl text-center">
            <span className="text-[11px] uppercase tracking-widest font-semibold text-[#8C7A6B]">
              Cozy Poly World
            </span>
            <h2 className="text-xl font-bold text-[#3B312B] mt-0.5">
              กองกลาง {Number(world.jackpotPot || 0).toLocaleString()} ฿
            </h2>
            <p className="text-xs text-[#6E5D50] mt-1">
              สถานะโลก:{' '}
              <span className="font-semibold text-[#2A9D8F]">
                {world.isFlipped ? 'โหมดป่าแห่งความร่มเย็น' : 'โหมดเกาะชายหาดสวรรค์'}
              </span>
            </p>
            <button
              type="button"
              onClick={onDemoFlip}
              disabled={isFlipping}
              className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#3B312B] hover:bg-[#52443B] text-white text-xs font-medium shadow-md transition active:scale-95 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isFlipping ? 'animate-spin' : ''}`} />
              ทดสอบพลิกมุม 2 & 4
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}