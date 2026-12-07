import React, { useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { Box, Database, Square, Wifi, X } from 'lucide-react';
import GameBoard from './components/board/GameBoard';

export default function App() {
  const [board, setBoard] = useState([]);
  const [tilesState, setTilesState] = useState([]);
  const [world, setWorld] = useState({ isFlipped: false, globalLapCount: 0, jackpotPot: 5000 });
  const [dbConnected, setDbConnected] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(1);
  const [isIso, setIsIso] = useState(true);
  const [selectedTile, setSelectedTile] = useState(null);
  const [isFlipping, setIsFlipping] = useState(false);

  useEffect(() => {
    fetch('/api/game/bootstrap')
      .then((res) => res.json())
      .then((data) => {
        setBoard(data.board || []);
        setTilesState(data.tiles || []);
        if (data.world) setWorld(data.world);
        setDbConnected(Boolean(data.dbConnected));
      })
      .catch((err) => console.error('Bootstrap error:', err));

    const socket = io();
    socket.on('connect', () => setSocketConnected(true));
    socket.on('disconnect', () => setSocketConnected(false));
    socket.on('presence:count', (count) => setOnlineUsers(count));
    socket.on('world:updated', (nextWorld) => setWorld(nextWorld));

    return () => socket.disconnect();
  }, []);

  const tileStateMap = useMemo(() => {
    const map = {};
    tilesState.forEach((t) => {
      map[t.tileIndex] = t;
    });
    return map;
  }, [tilesState]);

  const handleDemoFlip = async () => {
    setIsFlipping(true);
    try {
      await fetch('/api/game/demo-flip', { method: 'POST' });
    } finally {
      setTimeout(() => setIsFlipping(false), 500);
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden flex items-center justify-center bg-[#F5EFE6]">
      {/* แสงบรรยากาศด้านล่างกระดาน ซ้าย=เกาะ ขวา=ป่า (เปลี่ยนตาม World Flip) */}
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-1000"
        style={{
          background: world.isFlipped
            ? 'radial-gradient(circle at 20% 50%, rgba(196, 118, 108, 0.24), transparent 45%), radial-gradient(circle at 80% 50%, rgba(62, 142, 99, 0.28), transparent 45%)'
            : 'radial-gradient(circle at 20% 50%, rgba(42, 157, 143, 0.26), transparent 45%), radial-gradient(circle at 80% 50%, rgba(181, 128, 92, 0.22), transparent 45%)'
        }}
      />

      {/* HUD มุมซ้ายบน: สถานะระบบสด */}
      <div className="fixed top-4 left-4 z-40 flex flex-col gap-2">
        <div className="px-4 py-2.5 rounded-2xl bg-white/80 backdrop-blur-md border border-white shadow-sm">
          <h1 className="text-base font-bold text-[#3B312B] leading-none">Cozy Poly</h1>
          <p className="text-[11px] text-[#7D6C5E] mt-1">Phase 1 — 3D Floating Board</p>
          <div className="flex items-center gap-3 mt-2 text-[11px]">
            <span className={`inline-flex items-center gap-1 font-medium ${dbConnected ? 'text-emerald-600' : 'text-amber-600'}`}>
              <Database className="w-3.5 h-3.5" />
              {dbConnected ? 'MongoDB OK' : 'Memory Mode'}
            </span>
            <span className={`inline-flex items-center gap-1 font-medium ${socketConnected ? 'text-sky-600' : 'text-rose-500'}`}>
              <Wifi className="w-3.5 h-3.5" />
              ออนไลน์ {onlineUsers}
            </span>
          </div>
        </div>
      </div>

      {/* HUD มุมขวาล่าง: ปุ่มสลับมุมมอง 3D / 2D */}
      <div className="fixed bottom-4 right-4 z-40">
        <button
          type="button"
          onClick={() => setIsIso((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/85 hover:bg-white backdrop-blur-md border border-white shadow-md text-xs font-semibold text-[#3B312B] transition active:scale-95"
        >
          {isIso ? <Square className="w-4 h-4 text-[#C97B4B]" /> : <Box className="w-4 h-4 text-[#2A9D8F]" />}
          {isIso ? 'สลับเป็นมุมมอง 2D แบน' : 'สลับเป็นมุมมอง 3D ลอยตัว'}
        </button>
      </div>

      {/* กระดานหลัก */}
      {board.length > 0 ? (
        <GameBoard
          board={board}
          tileStateMap={tileStateMap}
          world={world}
          isIso={isIso}
          onSelectTile={setSelectedTile}
          onDemoFlip={handleDemoFlip}
          isFlipping={isFlipping}
        />
      ) : (
        <div className="text-sm font-medium text-[#7D6C5E] animate-pulse">
          กำลังจัดเตรียมกระดาน Cozy Poly...
        </div>
      )}

      {/* หน้าต่างดูข้อมูลช่องเมื่อกดคลิก */}
      {selectedTile && (
        <div
          onClick={() => setSelectedTile(null)}
          className="fixed inset-0 z-50 bg-black/20 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-[#FFFDF9] border border-white shadow-2xl p-5 relative"
          >
            <button
              type="button"
              onClick={() => setSelectedTile(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-black/5 text-[#7D6C5E]"
            >
              <X className="w-4 h-4" />
            </button>

            <span
              style={{ backgroundColor: selectedTile.soft, color: selectedTile.accent }}
              className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
            >
              ช่องที่ #{selectedTile.index} • {selectedTile.subtitle}
            </span>

            <h3 className="text-lg font-bold text-[#3B312B] mt-2">
              {world.isFlipped && selectedTile.flippedName
                ? selectedTile.flippedName
                : selectedTile.name}
            </h3>

            <p className="text-xs text-[#6E5D50] mt-1.5 leading-relaxed">
              {selectedTile.description}
            </p>

            <div className="mt-4 pt-3 border-t border-[#EFE7DB] grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-[#F7F1E8]">
                <div className="text-[10px] text-[#8C7A6B]">ผู้ถือครอง</div>
                <div className="font-semibold text-[#3B312B] mt-0.5">
                  {tileStateMap[selectedTile.index]?.ownerName || 'ยังไม่มีเจ้าของ'}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F7F1E8]">
                <div className="text-[10px] text-[#8C7A6B]">ระดับปัจจุบัน</div>
                <div className="font-semibold text-[#3B312B] mt-0.5">
                  ขั้น {tileStateMap[selectedTile.index]?.tier || 0}
                  {selectedTile.maxTier ? ` / ${selectedTile.maxTier}` : ''}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}