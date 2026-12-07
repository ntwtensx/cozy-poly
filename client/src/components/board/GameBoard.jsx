import React, { useMemo } from 'react';
import CornerCell from './CornerCell';
import TileCell from './TileCell';
import CenterArena from './CenterArena';
import PlayerToken from './PlayerToken';

const CAMERA_PRESETS = {
  iso: { tiltX: '48deg', rotateZ: '45deg', scale: 1 },
  cinematic: { tiltX: '58deg', rotateZ: '45deg', scale: 1.07 },
  flat: { tiltX: '0deg', rotateZ: '0deg', scale: 1 }
};

export default function GameBoard({
  board,
  tileStateMap,
  world,
  rules,
  players,
  visualPositions,
  hopTicks,
  bonkingMap,
  currentPlayer,
  dice,
  isRolling,
  cameraMode,
  parallax,
  onSelectTile,
  onRoll,
  onOpenAuth,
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

  // คำนวณการจัดกลุ่มเฉพาะคนที่ยืนช่องเดียวกัน (เช่น ช่อง 0)
  const tileGroups = useMemo(() => {
    const groups = {};
    players.forEach((p) => {
      const pos = visualPositions[p._id] ?? p.position ?? 0;
      if (!groups[pos]) groups[pos] = [];
      groups[pos].push(p._id);
    });
    return groups;
  }, [players, visualPositions]);

  return (
    <div className="board-stage relative z-20 w-full h-full flex items-center justify-center">
      <div
        style={boardStyle}
        className={`board-ring relative ${isFlat ? 'is-flat' : 'is-iso'}`}
      >
        {/* ชั้นเงาวงแหวนลอยตัว */}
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

        {/* แท่นลูกเต๋าและสถานะโลกตรงกลางช่องเว้า */}
        <CenterArena
          world={world}
          rules={rules}
          dice={dice}
          isRolling={isRolling}
          currentPlayer={currentPlayer}
          onRoll={onRoll}
          onOpenAuth={onOpenAuth}
          onDemoFlip={onDemoFlip}
          isFlipping={isFlipping}
        />

        {/* ตัวหมาก 3D ตั้งตรงของผู้เล่นทุกคน */}
        {players.map((p) => {
          const pos = visualPositions[p._id] ?? p.position ?? 0;
          const group = tileGroups[pos] || [p._id];
          const stackIndex = group.indexOf(p._id);
          return (
            <PlayerToken
              key={p._id}
              player={p}
              tileIndex={pos}
              hopTick={hopTicks[p._id] || 0}
              isMe={currentPlayer?._id === p._id}
              isBonking={Boolean(bonkingMap[p._id])}
              stackIndex={stackIndex}
              stackTotal={group.length}
            />
          );
        })}
      </div>
    </div>
  );
}