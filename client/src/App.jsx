import React, { useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { Box, Database, Eye, Sparkles, Square, Wifi, X } from 'lucide-react';
import GameBoard from './components/board/GameBoard';
import AtmosphereCanvas from './components/vfx/AtmosphereCanvas';

export default function App() {
  const [board, setBoard] = useState([]);
  const [tilesState, setTilesState] = useState([]);
  const [world, setWorld] = useState({ isFlipped: false, globalLapCount: 0, jackpotPot: 5000 });
  const [dbConnected, setDbConnected] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(1);

  const [cameraMode, setCameraMode] = useState('iso'); // 'iso' | 'cinematic' | 'flat'
  const [particlesEnabled, setParticlesEnabled] = useState(true);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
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

  const handleMouseMove = (e) => {
    if (cameraMode === 'flat') return;
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;  // -1 to 1
    const ny = (e.clientY / window.innerHeight - 0.5) * 2; // -1 to 1
    setParallax({
      x: Number((nx * 3.2).toFixed(2)),
      y: Number((-ny * 2.4).toFixed(2))
    });
  };

  const handleMouseLeave = () => {
    setParallax({ x: 0, y: 0 });
  };

  const handleDemoFlip = async () => {
    setIsFlipping(true);
    try {
      await fetch('/api/game/demo-flip', { method: 'POST' });
    } finally {
      setTimeout(() => setIsFlipping(false), 550);
    }
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-screen h-screen overflow-hidden flex items-center justify-center transition-colors duration-1000"
      style={{
        backgroundColor: world.isFlipped ? '#EAEFE8' : '#F6F0E6'
      }}
    >
      {/* ชั้นแสงบรรยากาศลึกด้านล่าง (ปรับโทนสีตาม World Flip) */}
      <div
        className="pointer-events-none absolute inset-0 z-0 transition-all duration-1000"
        style={{
          background: world.isFlipped
            ? 'radial-gradient(circle at 18% 48%, rgba(196, 118, 108, 0.24), transparent 44%), radial-gradient(circle at 82% 48%, rgba(56, 152, 102, 0.32), transparent 48%), radial-gradient(circle at 50% 52%, rgba(255, 250, 210, 0.28), transparent 42%)'
            : 'radial-gradient(circle at 18% 48%, rgba(42, 165, 155, 0.28), transparent 46%), radial-gradient(circle at 82% 48%, rgba(205, 138, 86, 0.24), transparent 46%), radial-gradient(circle at 50% 50%, rgba(255, 244, 214, 0.48), transparent 44%)'
        }}
      />

      {/* ชั้นละอองแสง/หิ่งห้อยด้านล่างกระดาน (มองเห็นลอยผ่านช่องเว้าตรงกลาง) */}
      <AtmosphereCanvas isFlipped={world.isFlipped} layer="back" enabled={particlesEnabled} />

      {/* HUD มุมซ้ายบน: สถานะระบบสด */}
      <div className="fixed top-4 left-4 z-40 flex flex-col gap-2">
        <div className="px-4 py-2.5 rounded-2xl bg-white/75 backdrop-blur-md border border-white/90 shadow-sm">
          <h1 className="text-base font-bold text-[#3B312B] leading-none">Cozy Poly</h1>
          <p className="text-[11px] text-[#7D6C5E] mt-1">3D Floating Ring & Firefly VFX</p>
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

      {/* HUD มุมขวาล่าง: แผงควบคุมมุมมองกล้อง & ละอองแสง */}
      <div className="fixed bottom-4 right-4 z-40 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setParticlesEnabled((prev) => !prev)}
          title="เปิด/ปิด ละอองแสงหิ่งห้อย"
          className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl backdrop-blur-md border shadow-md text-xs font-semibold transition active:scale-95 ${
            particlesEnabled
              ? 'bg-amber-50/90 border-amber-200 text-amber-800'
              : 'bg-white/75 border-white text-[#7D6C5E]'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span className="hidden sm:inline">{particlesEnabled ? 'ละอองแสง: เปิด' : 'ละอองแสง: ปิด'}</span>
        </button>

        <div className="flex items-center p-1 rounded-2xl bg-white/80 backdrop-blur-md border border-white shadow-md">
          {[
            { id: 'iso', label: '3D พอดีตา', icon: Box },
            { id: 'cinematic', label: '3D ลึกพิเศษ', icon: Eye },
            { id: 'flat', label: '2D แบน', icon: Square }
          ].map(({ id, label, icon: Icon }) => {
            const active = cameraMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setCameraMode(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  active
                    ? 'bg-[#3B312B] text-white shadow-sm'
                    : 'text-[#6E5D50] hover:bg-black/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* กระดานหลัก 3D */}
      {board.length > 0 ? (
        <GameBoard
          board={board}
          tileStateMap={tileStateMap}
          world={world}
          cameraMode={cameraMode}
          parallax={parallax}
          onSelectTile={setSelectedTile}
          onDemoFlip={handleDemoFlip}
          isFlipping={isFlipping}
        />
      ) : (
        <div className="z-20 text-sm font-medium text-[#7D6C5E] animate-pulse">
          กำลังจัดเตรียมกระดาน Cozy Poly...
        </div>
      )}

      {/* ชั้นหิ่งห้อย/ประกายแสงด้านหน้าบางๆ เพิ่มมิติความลึก */}
      <AtmosphereCanvas isFlipped={world.isFlipped} layer="front" enabled={particlesEnabled} />

      {/* หน้าต่างดูข้อมูลช่องเมื่อกดคลิก */}
      {selectedTile && (
        <div
          onClick={() => setSelectedTile(null)}
          className="fixed inset-0 z-50 bg-black/25 backdrop-blur-[3px] flex items-center justify-center p-4"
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