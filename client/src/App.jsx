import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { AnimatePresence, motion } from 'framer-motion';
import { RefreshCw, Sparkles, Sun, Trees, X } from 'lucide-react';
import GameBoard from './components/board/GameBoard';
import AtmosphereCanvas from './components/vfx/AtmosphereCanvas';
import PlayerHud from './components/hud/PlayerHud';
import AuthModal from './components/modals/AuthModal';
import CustomizeModal from './components/modals/CustomizeModal';
import EventModal from './components/modals/EventModal';
import { getTileOwnerPaint } from './utils/colorTheme';

const STORAGE_KEY = 'cozy_poly_player_id';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const ITEM_NAMES = {
  banana: '🍌 กับดักเปลือกกล้วย (เหยียบแล้วลื่นถอยหลัง 4 ช่อง)',
  cat_trap: '🐈 กับดักแมวส้มดักปล้น (เหยียบแล้วโดนฉก 15%)',
  lost_wallet: '👛 กระเป๋าตังค์หล่น (เดินตกเก็บเงินสดยกกระเป๋า)',
  cookie_tin: '🍪 กระป๋องคุกกี้แดงฝังดิน (ขุดเจอรับ ×1.25 เท่า)'
};

export default function App() {
  const [board, setBoard] = useState([]);
  const [rules, setRules] = useState(null);
  const [tilesState, setTilesState] = useState([]);
  const [world, setWorld] = useState({
    isFlipped: false,
    globalLapCount: 0,
    jackpotPot: 5000,
    blackHoleVault: []
  });
  const [players, setPlayers] = useState([]);
  const [logs, setLogs] = useState([]);

  const [currentPlayer, setCurrentPlayer] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);

  const [dbConnected, setDbConnected] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(1);

  const [dice, setDice] = useState([6, 6]);
  const [rollTick, setRollTick] = useState(0);
  const [isWaitingRoll, setIsWaitingRoll] = useState(false);
  const [lastWasDouble, setLastWasDouble] = useState(false);
  const [isRolling, setIsRolling] = useState(false);

  const [visualPositions, setVisualPositions] = useState({});
  const [hopTicks, setHopTicks] = useState({});
  const [bonkingMap, setBonkingMap] = useState({});
  const [activeVfx, setActiveVfx] = useState(null);
  const [banner, setBanner] = useState(null);
  const [activeEventCard, setActiveEventCard] = useState(null);

  const [particlesEnabled, setParticlesEnabled] = useState(true);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [selectedTile, setSelectedTile] = useState(null);
  const [isFlipping, setIsFlipping] = useState(false);

  const bannerTimerRef = useRef(null);
  const vfxTimerRef = useRef(null);
  const currentPlayerRef = useRef(null);

  useEffect(() => {
    currentPlayerRef.current = currentPlayer;
  }, [currentPlayer]);

  const showBanner = useCallback((headline, detail, tone = 'normal') => {
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    setBanner({ headline, detail, tone });
    bannerTimerRef.current = setTimeout(() => setBanner(null), 5400);
  }, []);

  const triggerVfx = useCallback((vfxPayload) => {
    if (!vfxPayload) return;
    if (vfxTimerRef.current) clearTimeout(vfxTimerRef.current);
    setActiveVfx({ ...vfxPayload, id: Date.now() });
    vfxTimerRef.current = setTimeout(() => setActiveVfx(null), 2200);
  }, []);

  const mergePlayers = useCallback((incomingList) => {
    setPlayers((prev) => {
      const map = new Map(prev.map((p) => [p._id, p]));
      incomingList.forEach((p) => map.set(p._id, p));
      return Array.from(map.values()).sort((a, b) => b.money - a.money);
    });
    const me = currentPlayerRef.current;
    if (me) {
      const updatedMe = incomingList.find((p) => p._id === me._id);
      if (updatedMe) setCurrentPlayer(updatedMe);
    }
  }, []);

  const mergeTiles = useCallback((incomingTiles) => {
    if (!incomingTiles?.length) return;
    setTilesState((prev) => {
      const map = new Map(prev.map((t) => [t.tileIndex, t]));
      incomingTiles.forEach((t) => map.set(t.tileIndex, t));
      return Array.from(map.values()).sort((a, b) => a.tileIndex - b.tileIndex);
    });
  }, []);

  const animateRollPayload = useCallback(async (payload) => {
    const { rollEvent, affectedPlayers, affectedTiles, world: nextWorld, log } = payload;
    const actorId = rollEvent.actorId;
    const isMyRoll = currentPlayerRef.current?._id === actorId;

    if (isMyRoll) {
      setIsWaitingRoll(false);
      setIsRolling(true);
    }

    // 1. ลูกเต๋า 3D กระโดด-หมุน-เด้งลงพื้นกระดาน
    setDice(rollEvent.dice);
    setLastWasDouble(Boolean(rollEvent.isDouble));
    setRollTick((prev) => prev + 1);
    await wait(960);

    // 2. เดินตัวหมากทีละช่อง
    for (let i = 0; i < rollEvent.path.length; i += 1) {
      const stepTile = rollEvent.path[i];
      setVisualPositions((prev) => ({ ...prev, [actorId]: stepTile }));
      setHopTicks((prev) => ({ ...prev, [actorId]: (prev[actorId] || 0) + 1 }));
      await wait(180);
    }

    // 3. อนิเมชั่นหลุมดำ/หลุมขาว (ถ้ามี)
    if (rollEvent.vfx) {
      triggerVfx(rollEvent.vfx);
      await wait(420);
    }

    // 4. จัดการชนดีดกลับ / ลื่นเปลือกกล้วย / วาร์ป / ดูดเหยื่อ
    if (rollEvent.collided) {
      setBonkingMap((prev) => ({ ...prev, [actorId]: true }));
      showBanner(rollEvent.headline, rollEvent.detail, 'bonk');
      await wait(480);
      setVisualPositions((prev) => ({ ...prev, [actorId]: rollEvent.fromPos }));
      setHopTicks((prev) => ({ ...prev, [actorId]: (prev[actorId] || 0) + 1 }));
      await wait(420);
      setBonkingMap((prev) => ({ ...prev, [actorId]: false }));
    } else if (typeof rollEvent.slippedTo === 'number') {
      showBanner(rollEvent.headline, rollEvent.detail, 'bonk');
      await wait(300);
      setVisualPositions((prev) => ({ ...prev, [actorId]: rollEvent.slippedTo }));
      setHopTicks((prev) => ({ ...prev, [actorId]: (prev[actorId] || 0) + 1 }));
      await wait(360);
    } else if (rollEvent.warped) {
      showBanner(rollEvent.headline, rollEvent.detail, 'warp');
      await wait(320);
      setVisualPositions((prev) => {
        const next = { ...prev, [actorId]: rollEvent.warpTo };
        if (rollEvent.swappedPlayerId) {
          next[rollEvent.swappedPlayerId] = rollEvent.targetPos;
        }
        return next;
      });
      setHopTicks((prev) => ({ ...prev, [actorId]: (prev[actorId] || 0) + 1 }));
    } else {
      const tone = rollEvent.vfx
        ? 'warp'
        : rollEvent.worldFlipped
          ? 'flip'
          : 'normal';
      showBanner(rollEvent.headline, rollEvent.detail, tone);
    }

    // อนิเมชั่นเพื่อนโดนแม่เหล็กดูดข้ามกระดาน
    if (rollEvent.summonedPlayers?.length) {
      setVisualPositions((prev) => {
        const next = { ...prev };
        rollEvent.summonedPlayers.forEach((sp) => {
          next[sp.playerId] = sp.toTile;
        });
        return next;
      });
    }

    if (nextWorld) setWorld(nextWorld);
    if (affectedTiles?.length) mergeTiles(affectedTiles);
    if (affectedPlayers?.length) mergePlayers(affectedPlayers);
    if (log) setLogs((prev) => [log, ...prev].slice(0, 35));

    if (isMyRoll && rollEvent.eventCard) {
      setActiveEventCard(rollEvent.eventCard);
    }

    if (isMyRoll) setIsRolling(false);
  }, [mergePlayers, mergeTiles, showBanner, triggerVfx]);

  const refreshMe = useCallback(async (playerId) => {
    const id = playerId || currentPlayerRef.current?._id;
    if (!id) return;
    try {
      const res = await fetch(`/api/auth/me/${id}`);
      if (!res.ok) {
        localStorage.removeItem(STORAGE_KEY);
        setShowAuth(true);
        return;
      }
      const data = await res.json();
      if (data.player) {
        setCurrentPlayer(data.player);
        mergePlayers([data.player]);
      }
    } catch {
      // ignore transient network errors
    }
  }, [mergePlayers]);

  useEffect(() => {
    fetch('/api/game/bootstrap')
      .then((res) => res.json())
      .then((data) => {
        setBoard(data.board || []);
        setRules(data.rules || null);
        setTilesState(data.tiles || []);
        if (data.world) setWorld(data.world);
        setDbConnected(Boolean(data.dbConnected));
        setLogs(data.logs || []);

        const list = data.players || [];
        setPlayers(list);
        const posMap = {};
        list.forEach((p) => {
          posMap[p._id] = p.position || 0;
        });
        setVisualPositions(posMap);

        const savedId = localStorage.getItem(STORAGE_KEY);
        if (savedId) {
          refreshMe(savedId);
        } else {
          setShowAuth(true);
        }
      })
      .catch((err) => console.error('Bootstrap error:', err));

    const socket = io();
    socket.on('connect', () => setSocketConnected(true));
    socket.on('disconnect', () => setSocketConnected(false));
    socket.on('presence:count', (count) => setOnlineUsers(count));
    socket.on('world:updated', (nextWorld) => setWorld(nextWorld));
    socket.on('player:joined', ({ player, log }) => {
      if (player) {
        setVisualPositions((prev) => ({ ...prev, [player._id]: player.position || 0 }));
        mergePlayers([player]);
      }
      if (log) setLogs((prev) => [log, ...prev].slice(0, 35));
    });
    socket.on('player:updated', ({ player, affectedTiles }) => {
      if (player) mergePlayers([player]);
      if (affectedTiles?.length) mergeTiles(affectedTiles);
    });
    socket.on('game:rolled', (payload) => {
      animateRollPayload(payload);
    });

    return () => socket.disconnect();
  }, [animateRollPayload, mergePlayers, mergeTiles, refreshMe]);

  const tileStateMap = useMemo(() => {
    const map = {};
    tilesState.forEach((t) => {
      map[t.tileIndex] = t;
    });
    return map;
  }, [tilesState]);

  const activeItemsCount = useMemo(() => {
    return tilesState.filter((t) => Boolean(t.boardItem?.type)).length;
  }, [tilesState]);

  const handleAuthSuccess = (player) => {
    localStorage.setItem(STORAGE_KEY, player._id);
    setCurrentPlayer(player);
    setVisualPositions((prev) => ({ ...prev, [player._id]: player.position || 0 }));
    mergePlayers([player]);
    setShowAuth(false);
    showBanner(`ยินดีต้อนรับ ${player.username}!`, 'คลิกที่ลูกเต๋า 3D กลางกระดานเพื่อทอยและเริ่มเดินได้เลย');
  };

  const handleCustomizeSaved = (updatedPlayer, affectedTiles) => {
    setCurrentPlayer(updatedPlayer);
    mergePlayers([updatedPlayer]);
    if (affectedTiles?.length) mergeTiles(affectedTiles);
    showBanner('อัปเดตเฉดไล่สีเรียบร้อย!', 'บ้านและแลนด์มาร์กของคุณเปลี่ยนสีตามแล้ว');
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setCurrentPlayer(null);
    setShowAuth(true);
  };

  const handleRoll = async () => {
    if (!currentPlayer || isRolling) return;
    setActiveEventCard(null);
    setIsRolling(true);
    setIsWaitingRoll(true);
    try {
      const res = await fetch('/api/game/roll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: currentPlayer._id })
      });
      const data = await res.json();
      if (!res.ok) {
        setIsWaitingRoll(false);
        setIsRolling(false);
        showBanner('ยังทอยไม่ได้ตอนนี้', data.error || 'เกิดข้อผิดพลาด', 'bonk');
      }
    } catch {
      setIsWaitingRoll(false);
      setIsRolling(false);
      showBanner('เชื่อมต่อขัดข้อง', 'กรุณาลองคลิกลูกเต๋าใหม่อีกครั้ง', 'bonk');
    }
  };

  const handleDemoFlip = async () => {
    setIsFlipping(true);
    try {
      await fetch('/api/game/demo-flip', { method: 'POST' });
    } finally {
      setTimeout(() => setIsFlipping(false), 550);
    }
  };

  const handleMouseMove = (e) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    setParallax({
      x: Number((nx * 2.2).toFixed(2)),
      y: Number((-ny * 1.6).toFixed(2))
    });
  };

  const selectedState = selectedTile ? tileStateMap[selectedTile.index] : null;
  const selectedTollText = useMemo(() => {
    if (!selectedTile) return null;
    const tier = Math.max(1, selectedState?.tier || 1);
    if (selectedTile.type === 'landmark') {
      const pct = tier * (rules?.landmarkTollPercentPerTier || 15);
      return `${pct}% ของเงินสด (โอกาสฟ้องศาล 50%)`;
    }
    if (selectedTile.type === 'house') {
      const rent = Math.round((selectedTile.baseValue || 1500) * (rules?.houseRentRatePerTier || 0.24) * tier);
      return `~${rent.toLocaleString()} ฿ (ครบ 3 หลัง x1.5)`;
    }
    return null;
  }, [selectedTile, selectedState, rules]);

  const lapsTarget = rules?.lapsPerWorldFlip || 3;
  const lapProgress = (world.globalLapCount || 0) % lapsTarget;
  const blackHoleCount = Array.isArray(world.blackHoleVault) ? world.blackHoleVault.length : 0;

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setParallax({ x: 0, y: 0 })}
      className="relative w-screen h-screen overflow-hidden flex items-center justify-center transition-colors duration-1000"
      style={{ backgroundColor: world.isFlipped ? '#EAEFE8' : '#F6F0E6' }}
    >
      {/* แสงบรรยากาศด้านล่าง */}
      <div
        className="pointer-events-none absolute inset-0 z-0 transition-all duration-1000"
        style={{
          background: world.isFlipped
            ? 'radial-gradient(circle at 18% 48%, rgba(196, 118, 108, 0.24), transparent 44%), radial-gradient(circle at 82% 48%, rgba(56, 152, 102, 0.32), transparent 48%), radial-gradient(circle at 50% 52%, rgba(255, 250, 210, 0.28), transparent 42%)'
            : 'radial-gradient(circle at 18% 48%, rgba(42, 165, 155, 0.28), transparent 46%), radial-gradient(circle at 82% 48%, rgba(205, 138, 86, 0.24), transparent 46%), radial-gradient(circle at 50% 50%, rgba(255, 244, 214, 0.48), transparent 44%)'
        }}
      />

      <AtmosphereCanvas isFlipped={world.isFlipped} layer="back" enabled={particlesEnabled} />

      <AnimatePresence>
        {banner && (
          <motion.div
            initial={{ opacity: 0, y: -24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.95 }}
            className={`fixed top-3 z-50 max-w-md px-5 py-2 rounded-2xl backdrop-blur-md border shadow-xl text-center pointer-events-none ${
              banner.tone === 'bonk'
                ? 'bg-rose-50/95 border-rose-200 text-rose-900'
                : banner.tone === 'warp'
                  ? 'bg-violet-50/95 border-violet-200 text-violet-900'
                  : banner.tone === 'flip'
                    ? 'bg-emerald-50/95 border-emerald-200 text-emerald-900'
                    : 'bg-white/94 border-white text-[#3B312B]'
            }`}
          >
            <div className="text-xs font-bold">{banner.headline}</div>
            {banner.detail && <div className="text-[11px] opacity-85 mt-0.5">{banner.detail}</div>}
          </motion.div>
        )}
      </AnimatePresence>

      <PlayerHud
        currentPlayer={currentPlayer}
        rules={rules}
        dbConnected={dbConnected}
        socketConnected={socketConnected}
        onlineUsers={onlineUsers}
        logs={logs}
        players={players}
        onOpenAuth={() => setShowAuth(true)}
        onOpenCustomize={() => setShowCustomize(true)}
        onLogout={handleLogout}
        onRegenReached={() => refreshMe()}
      />

      {/* มุมขวาล่าง: ตัวนับหลุมดำ + กับดักบนกระดาน + สถานะโลก + พลิกโลก + สวิตช์หิ่งห้อย */}
      <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2">
        {(blackHoleCount > 0 || activeItemsCount > 0) && (
          <div className="flex items-center gap-1.5">
            {blackHoleCount > 0 && (
              <span
                title="บ้านที่ถูกหลุมดำกลืน รอคนเปิดเจอหลุมขาวมาระเบิดยึด!"
                className="px-2.5 py-1 rounded-full bg-[#241345]/90 text-violet-100 text-[10px] font-bold border border-violet-400/50 shadow-md"
              >
                🕳️ คลังหลุมดำ {blackHoleCount} หลัง
              </span>
            )}
            {activeItemsCount > 0 && (
              <span
                title="จำนวนกับดักและกระเป๋าตังค์หล่นที่วางอยู่บนพื้นช่อง 3D ตอนนี้"
                className="px-2.5 py-1 rounded-full bg-white/88 text-[#5B4D42] text-[10px] font-bold border border-white shadow-sm"
              >
                🍌 บนพื้น {activeItemsCount} จุด
              </span>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2">
          <div className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-white/80 backdrop-blur-md border border-white shadow-md text-xs">
            <span
              className={`inline-flex items-center gap-1 font-bold ${
                world.isFlipped ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {world.isFlipped ? <Trees className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {world.isFlipped ? 'ป่าแห่งความร่มเย็น' : 'เกาะชายหาดสวรรค์'}
              </span>
            </span>
            <span className="text-[10px] font-semibold text-[#7D6C5E] bg-[#F5EFE6] px-2 py-0.5 rounded-full">
              รอบ {lapProgress}/{lapsTarget}
            </span>
            <button
              type="button"
              onClick={handleDemoFlip}
              disabled={isFlipping}
              title="ทดสอบพลิกมุม 2 & 4"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#3B312B] hover:bg-[#52443B] text-white text-[10px] font-bold transition active:scale-95 disabled:opacity-60"
            >
              <RefreshCw className={`w-3 h-3 ${isFlipping ? 'animate-spin' : ''}`} />
              พลิกโลก
            </button>
          </div>

          <button
            type="button"
            onClick={() => setParticlesEnabled((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl backdrop-blur-md border shadow-md text-xs font-semibold transition active:scale-95 ${
              particlesEnabled
                ? 'bg-amber-50/90 border-amber-200 text-amber-800'
                : 'bg-white/75 border-white text-[#7D6C5E]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span className="hidden sm:inline">{particlesEnabled ? 'หิ่งห้อย: เปิด' : 'หิ่งห้อย: ปิด'}</span>
          </button>
        </div>
      </div>

      {board.length > 0 ? (
        <GameBoard
          board={board}
          tileStateMap={tileStateMap}
          world={world}
          rules={rules}
          players={players}
          visualPositions={visualPositions}
          hopTicks={hopTicks}
          bonkingMap={bonkingMap}
          currentPlayer={currentPlayer}
          dice={dice}
          rollTick={rollTick}
          isWaitingRoll={isWaitingRoll}
          lastWasDouble={lastWasDouble}
          isRolling={isRolling}
          activeVfx={activeVfx}
          parallax={parallax}
          onSelectTile={setSelectedTile}
          onRoll={handleRoll}
          onOpenAuth={() => setShowAuth(true)}
        />
      ) : (
        <div className="z-20 text-sm font-medium text-[#7D6C5E] animate-pulse">
          กำลังจัดเตรียมกระดาน Cozy Poly...
        </div>
      )}

      <AtmosphereCanvas isFlipped={world.isFlipped} layer="front" enabled={particlesEnabled} />

      {showAuth && (
        <AuthModal
          canClose={Boolean(currentPlayer)}
          onClose={() => setShowAuth(false)}
          onSuccess={handleAuthSuccess}
        />
      )}

      {showCustomize && currentPlayer && (
        <CustomizeModal
          player={currentPlayer}
          onClose={() => setShowCustomize(false)}
          onSaved={handleCustomizeSaved}
        />
      )}

      <AnimatePresence>
        {activeEventCard && (
          <EventModal
            card={activeEventCard}
            onClose={() => setActiveEventCard(null)}
          />
        )}
      </AnimatePresence>

      {/* หน้าต่างดูข้อมูลช่อง + แสดงกับดัก/ไอเทมที่ปักอยู่บนพื้นช่อง */}
      {selectedTile && (
        <div
          onClick={() => setSelectedTile(null)}
          className="fixed inset-0 z-50 bg-black/25 backdrop-blur-[3px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-[#FFFDF9] border border-white shadow-2xl p-5 relative overflow-hidden"
          >
            {selectedState?.ownerName && (
              <div
                style={{ background: getTileOwnerPaint(selectedState, selectedTile.accent) }}
                className="absolute inset-x-0 top-0 h-2"
              />
            )}

            <button
              type="button"
              onClick={() => setSelectedTile(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-black/5 text-[#7D6C5E]"
            >
              <X className="w-4 h-4" />
            </button>

            <span
              style={{ backgroundColor: selectedTile.soft, color: selectedTile.accent }}
              className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold mt-1"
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

            {/* กล่องแจ้งเตือนกับดัก/ไอเทมที่วางอยู่บนช่องนี้ */}
            {selectedState?.boardItem?.type && (
              <div className="mt-3 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs">
                <div className="font-bold text-amber-900">
                  {ITEM_NAMES[selectedState.boardItem.type] || 'ไอเทมปริศนา'}
                </div>
                <div className="text-[11px] text-amber-800/90 mt-0.5">
                  วางโดย: {selectedState.boardItem.ownerEmoji || '✨'} {selectedState.boardItem.ownerName || 'ปริศนา'}
                  {selectedState.boardItem.amount > 0
                    ? ` • มูลค่า ${Number(selectedState.boardItem.amount).toLocaleString()} ฿`
                    : ''}
                </div>
              </div>
            )}

            <div className="mt-4 pt-3 border-t border-[#EFE7DB] grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-[#F7F1E8]">
                <div className="text-[10px] text-[#8C7A6B]">ผู้ถือครอง</div>
                <div className="font-semibold text-[#3B312B] mt-0.5 flex items-center gap-1.5">
                  {selectedState?.ownerName && (
                    <span
                      style={{ background: getTileOwnerPaint(selectedState, selectedTile.accent) }}
                      className="w-4 h-4 rounded-full inline-flex items-center justify-center text-[10px] border border-white shadow-xs"
                    >
                      {selectedState.ownerEmoji || '🏠'}
                    </span>
                  )}
                  <span>{selectedState?.ownerName || 'ยังไม่มีเจ้าของ'}</span>
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F7F1E8]">
                <div className="text-[10px] text-[#8C7A6B]">ระดับปัจจุบัน</div>
                <div className="font-semibold text-[#3B312B] mt-0.5">
                  ขั้น {selectedState?.tier || 0}
                  {selectedTile.maxTier ? ` / ${selectedTile.maxTier}` : ''}
                </div>
              </div>
              {selectedTile.type === 'corner_jackpot' && (
                <div className="col-span-2 p-2.5 rounded-xl bg-[#FEF5D6] border border-[#F0D38C]">
                  <div className="text-[10px] text-[#9A6B16] font-semibold">ยอดเงินกองกลางปัจจุบัน</div>
                  <div className="text-base font-extrabold text-[#4A3310] mt-0.5">
                    {Number(world.jackpotPot || 0).toLocaleString()} ฿
                  </div>
                </div>
              )}
              {selectedTollText && (
                <div className="col-span-2 p-2.5 rounded-xl bg-[#F7F1E8]">
                  <div className="text-[10px] text-[#8C7A6B]">เรตค่าผ่านทาง / ค่าเช่า</div>
                  <div className="font-semibold text-[#3B312B] mt-0.5">{selectedTollText}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}