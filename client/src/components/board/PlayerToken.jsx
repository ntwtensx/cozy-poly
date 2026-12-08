import React from 'react';
import { motion } from 'framer-motion';
import { getBuildingHeightPx } from './TileBuilding3D';
import { getPlayerPaint } from '../../utils/colorTheme';

function getTrackPercent(index) {
  const total = 11.96;
  const toPercent = (pos) => {
    if (pos === 1) return (0.74 / total) * 100;
    if (pos === 11) return ((total - 0.74) / total) * 100;
    return ((1.48 + (pos - 2) + 0.5) / total) * 100;
  };

  let row;
  let col;
  if (index <= 10) {
    row = 11;
    col = 11 - index;
  } else if (index <= 20) {
    row = 11 - (index - 10);
    col = 1;
  } else if (index <= 30) {
    row = 1;
    col = 1 + (index - 20);
  } else {
    row = 1 + (index - 30);
    col = 11;
  }
  return { x: toPercent(col), y: toPercent(row) };
}

export default function PlayerToken({
  player,
  tileIndex,
  standingTileMeta,
  standingTileState,
  hopTick,
  isMe,
  isBonking,
  stackIndex = 0,
  stackTotal = 1
}) {
  const base = getTrackPercent(tileIndex);
  const paint = getPlayerPaint(player);

  let offsetX = 0;
  let offsetY = 0;
  if (stackTotal > 1) {
    const angle = (stackIndex / stackTotal) * Math.PI * 2;
    offsetX = Math.cos(angle) * 2.1;
    offsetY = Math.sin(angle) * 2.1;
  }

  const hasBuilding = Boolean(standingTileState?.ownerName) && (standingTileState?.tier || 0) > 0;
  const buildingHeight = hasBuilding
    ? getBuildingHeightPx(standingTileMeta?.type, standingTileState?.tier)
    : 0;

  if (hasBuilding && stackTotal === 1) {
    offsetX += 1.45;
    offsetY += 1.45;
  }

  const tokenZ = hasBuilding ? Math.max(28, buildingHeight + 14) : 22;

  return (
    <motion.div
      initial={false}
      animate={{
        left: `${base.x + offsetX}%`,
        top: `${base.y + offsetY}%`
      }}
      transition={{
        type: 'spring',
        stiffness: 260,
        damping: 24,
        mass: 0.75
      }}
      style={{
        position: 'absolute',
        transform: `translate(-50%, -50%) translateZ(${tokenZ}px)`,
        transformStyle: 'preserve-3d',
        zIndex: isMe ? 65 : 55
      }}
      className="pointer-events-none"
    >
      <div className="billboard-upright relative flex flex-col items-center">
        {isBonking && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.6 }}
            animate={{ opacity: 1, y: -12, scale: 1.05 }}
            exit={{ opacity: 0 }}
            className="absolute -top-9 whitespace-nowrap px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold shadow-lg"
          >
            โป๊ก! เด้งกลับ!
          </motion.div>
        )}

        <motion.div
          key={`${player._id}-${hopTick}-${isBonking ? 'bonk' : 'ok'}`}
          initial={{ y: 0, scale: 1 }}
          animate={
            isBonking
              ? { x: [0, -7, 7, -5, 5, 0], y: [0, -14, 0], rotate: [0, -12, 12, 0] }
              : hopTick > 0
                ? { y: [0, -20, 0], scale: [1, 1.12, 1] }
                : { y: 0, scale: 1 }
          }
          transition={{ duration: isBonking ? 0.42 : 0.22, ease: 'easeOut' }}
          className="relative flex flex-col items-center -translate-y-4"
        >
          <span
            style={isMe ? { background: paint } : undefined}
            className={`mb-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold whitespace-nowrap shadow-sm border ${
              isMe
                ? 'text-white border-white'
                : 'bg-white/95 text-[#3B312B] border-white'
            }`}
          >
            {player.username}
          </span>

          <div
            style={{
              background: paint,
              boxShadow: isMe
                ? '0 0 0 3px rgba(255,255,255,0.95), 0 8px 16px rgba(59,49,43,0.35)'
                : '0 0 0 2px rgba(255,255,255,0.9), 0 6px 12px rgba(59,49,43,0.28)'
            }}
            className="w-8 h-8 rounded-full flex items-center justify-center text-base leading-none"
          >
            <span>{player.avatarEmoji}</span>
          </div>

          <div
            style={{ background: player.avatarColor2 || player.avatarColor }}
            className="w-2.5 h-2.5 rotate-45 -mt-1.5 rounded-xs border-r border-b border-white/70"
          />
        </motion.div>

        <div className="w-6 h-2 rounded-full bg-black/25 blur-[2px] -mt-3.5" />
      </div>
    </motion.div>
  );
}