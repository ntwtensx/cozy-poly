import React, { useMemo } from 'react';
import CornerCell from './CornerCell';
import TileCell from './TileCell';
import Dice3D from './Dice3D';
import PlayerToken from './PlayerToken';
import BlackHoleVortex from './BlackHoleVortex';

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
  activeVfx,
  parallax,
  onSelectTile,
  onRoll,
  onOpenAuth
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

  const vfxSet = useMemo(() => {
    return new Set(activeVfx?.tileIndices || []);
  }, [activeVfx]);

  return (
    <div className="board-stage relative z-20 w-full h-full flex items-center justify-center">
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
              isVfxTarget={vfxSet.has(tile.index)}
              vfxType={activeVfx?.type || null}
              onSelect={onSelectTile}
            />
          );
        })}

        {/* วงแหวนหลุมดำ / หลุมขาว กลางช่องเว้า 3D */}
        <BlackHoleVortex vfx={activeVfx} />

        {/* ลูกเต๋า 3D วางบนพื้นกลางกระดานจริง */}
        <Dice3D
          values={dice}
          rollTick={rollTick}
          isWaiting={isWaitingRoll}
          isDouble={lastWasDouble}
          isRolling={isRolling}
          currentPlayer={currentPlayer}
          rules={rules}
          onRoll={onRoll}
          onOpenAuth={onOpenAuth}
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
              standingTileMeta={board[pos]}
              standingTileState={tileStateMap[pos]}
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