import React, { useMemo } from 'react';
import CornerCell from './CornerCell';
import TileCell from './TileCell';
import CenterArena from './CenterArena';
import PlayerToken from './PlayerToken';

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
  rollTick,
  isWaitingRoll,
  lastWasDouble,
  isRolling,
  parallax,
  onSelectTile,
  onRoll,
  onOpenAuth,
  onDemoFlip,
  isFlipping
}) {
  const boardStyle = {
    '--parallax-x': `${parallax.x}deg`,
    '--parallax-y': `${parallax.y}deg`
  };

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
      {/* วงแหวนกระดาน 3D ล็อกมุมมองพอดีตาทุกคน */}
      <div style={boardStyle} className="board-ring relative">
        <div className="board-shadow-ring" />

        {board.map((tile) => {
          const isCorner = tile.type.startsWith('corner_');
          if (isCorner) {
            return (
              <CornerCell
                key={tile.index}
                tile={tile}
                isFlipped={world.isFlipped}
                jackpotPot={world.jackpotPot}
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

      {/* หน้าจอ COZY POLY ตั้งตรงคมชัดตรงกลางช่องเว้า (พร้อมลูกเต๋า 3D กระโดดเด้ง) */}
      <CenterArena
        world={world}
        rules={rules}
        dice={dice}
        rollTick={rollTick}
        isWaitingRoll={isWaitingRoll}
        lastWasDouble={lastWasDouble}
        isRolling={isRolling}
        currentPlayer={currentPlayer}
        onRoll={onRoll}
        onOpenAuth={onOpenAuth}
        onDemoFlip={onDemoFlip}
        isFlipping={isFlipping}
      />
    </div>
  );
}