import React, { useEffect, useRef, useState } from 'react';
import {
  Database,
  Flame,
  LogOut,
  Palette,
  Shield,
  Ticket,
  UserPlus,
  Wifi,
  Zap
} from 'lucide-react';
import { getPlayerPaint } from '../../utils/colorTheme';

function formatCountdown(targetIso, nowMs) {
  if (!targetIso) return null;
  const diff = Math.max(0, new Date(targetIso).getTime() - nowMs);
  if (diff < 60000) {
    return `${Math.ceil(diff / 1000)} วิ`;
  }
  const mins = Math.floor(diff / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function PlayerHud({
  currentPlayer,
  rules,
  dbConnected,
  socketConnected,
  onlineUsers,
  logs,
  players,
  onOpenAuth,
  onOpenCustomize,
  onLogout,
  onRegenReached
}) {
  const [nowMs, setNowMs] = useState(Date.now());
  const lastReqRef = useRef({ iso: null, at: 0 });

  useEffect(() => {
    const timer = setInterval(() => {
      const t = Date.now();
      setNowMs(t);
      const nextIso = currentPlayer?.nextRegenAt;
      if (!nextIso) return;

      const targetMs = new Date(nextIso).getTime();
      const alreadyRequested =
        lastReqRef.current.iso === nextIso && t - lastReqRef.current.at < 2500;

      if (t >= targetMs + 80 && !alreadyRequested) {
        lastReqRef.current = { iso: nextIso, at: t };
        onRegenReached();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [currentPlayer?.nextRegenAt, onRegenReached]);

  const maxEnergy = rules?.maxRollEnergy || 10;
  const bonkTarget = rules?.bonksForFreeRoll || 3;
  const countdown = formatCountdown(currentPlayer?.nextRegenAt, nowMs);
  const myPaint = getPlayerPaint(currentPlayer);

  return (
    <>
      {/* มุมซ้ายบน: โปรไฟล์ตัวเอง + ปุ่มแต่งเฉดสี + พลังงานเต๋า */}
      <div className="fixed top-4 left-4 z-40 w-[268px] flex flex-col gap-2">
        <div className="px-4 py-3 rounded-2xl bg-white/82 backdrop-blur-md border border-white/95 shadow-sm overflow-hidden relative">
          {/* แถบเฉดไล่สีประจำตัวด้านบนสุดของการ์ดโปรไฟล์ */}
          {currentPlayer && (
            <div
              style={{ background: myPaint }}
              className="absolute inset-x-0 top-0 h-1.5"
            />
          )}

          <div className="flex items-center justify-between mt-0.5">
            <h1 className="text-sm font-bold text-[#3B312B] leading-none">Cozy Poly</h1>
            <div className="flex items-center gap-2 text-[10px]">
              <span className={`inline-flex items-center gap-1 font-medium ${dbConnected ? 'text-emerald-600' : 'text-amber-600'}`}>
                <Database className="w-3 h-3" />
                {dbConnected ? 'DB' : 'Mem'}
              </span>
              <span className={`inline-flex items-center gap-1 font-medium ${socketConnected ? 'text-sky-600' : 'text-rose-500'}`}>
                <Wifi className="w-3 h-3" />
                {onlineUsers}
              </span>
            </div>
          </div>

          {currentPlayer ? (
            <div className="mt-2.5 pt-2.5 border-t border-[#EFE7DB]">
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={onOpenCustomize}
                    title="คลิกเพื่อปรับเฉดไล่สีและอวตาร"
                    style={{ background: myPaint }}
                    className="w-9 h-9 rounded-full flex items-center justify-center text-lg border-2 border-white shadow-sm shrink-0 hover:scale-105 transition"
                  >
                    {currentPlayer.avatarEmoji}
                  </button>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#3B312B] truncate">
                      {currentPlayer.username}
                    </div>
                    <div
                      className={`text-xs font-bold ${
                        currentPlayer.money < 0 ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      {currentPlayer.money < 0 ? 'หนี้ ' : ''}
                      {Number(currentPlayer.money || 0).toLocaleString()} ฿
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={onOpenCustomize}
                    title="ปรับเฉดไล่สีของฉัน"
                    className="p-1.5 rounded-xl hover:bg-black/5 text-[#7D6C5E]"
                  >
                    <Palette className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onLogout}
                    title="สลับบัญชี"
                    className="p-1.5 rounded-xl hover:bg-black/5 text-[#7D6C5E]"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* หลอดพลังงานลูกเต๋าอิงตามเฉดไล่สีของเรา */}
              <div className="mt-2.5">
                <div className="flex items-center justify-between text-[10px] font-semibold text-[#6E5D50]">
                  <span className="inline-flex items-center gap-1 text-amber-700">
                    <Zap className="w-3 h-3" />
                    เต๋า {currentPlayer.rollEnergy}/{maxEnergy}
                  </span>
                  <span>{countdown ? `รีเจนใน ${countdown}` : 'เต็มพร้อมลุย'}</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[#EAE0D2] mt-1 overflow-hidden">
                  <div
                    style={{
                      width: `${Math.min(100, (currentPlayer.rollEnergy / maxEnergy) * 100)}%`,
                      background: myPaint
                    }}
                    className="h-full rounded-full transition-all duration-300"
                  />
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between text-[10px] font-semibold text-[#6E5D50]">
                <span className="inline-flex items-center gap-1" title="แต้มหัวโขก ครบ 3 รับเต๋าฟรี +1">
                  <Flame className="w-3 h-3 text-rose-500" />
                  หัวโขก {currentPlayer.bonkCount || 0}/{bonkTarget}
                </span>
                <span className="inline-flex items-center gap-1" title="ตั๋วเที่ยวฟรี">
                  <Ticket className="w-3 h-3 text-amber-600" />
                  {currentPlayer.freeTravelTickets || 0}
                </span>
                <span className="inline-flex items-center gap-1" title="โล่กันฟ้องศาล">
                  <Shield className="w-3 h-3 text-emerald-600" />
                  {currentPlayer.shields || 0}
                </span>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#3B312B] hover:bg-[#52443B] text-white text-xs font-semibold transition"
            >
              <UserPlus className="w-3.5 h-3.5" />
              เลือกบัญชี / เข้าเมือง
            </button>
          )}
        </div>
      </div>

      {/* มุมขวาบน: อันดับพลเมืองพร้อมจุดเฉดสี */}
      {players.length > 0 && (
        <div className="hidden md:block fixed top-4 right-4 z-40 w-[225px] px-3.5 py-3 rounded-2xl bg-white/78 backdrop-blur-md border border-white/95 shadow-sm">
          <div className="text-[11px] font-bold text-[#3B312B] mb-2">
            พลเมือง ({players.length} คน)
          </div>
          <div className="space-y-1.5 max-h-[165px] overflow-y-auto pr-1">
            {players.slice(0, 8).map((p, idx) => (
              <div key={p._id} className="flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1.5 truncate">
                  <span className="text-[10px] text-[#8C7A6B] w-3">{idx + 1}.</span>
                  <span
                    style={{ background: getPlayerPaint(p) }}
                    className="w-4 h-4 rounded-full inline-flex items-center justify-center text-[10px] border border-white shadow-xs shrink-0"
                  >
                    {p.avatarEmoji}
                  </span>
                  <span className={`truncate ${currentPlayer?._id === p._id ? 'font-bold text-[#3B312B]' : 'text-[#5B4D42]'}`}>
                    {p.username}
                  </span>
                </span>
                <span className={`font-semibold shrink-0 ml-2 ${p.money < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                  {Number(p.money).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* มุมซ้ายล่าง: ฟีดเหตุการณ์สด */}
      <div className="hidden sm:block fixed bottom-4 left-4 z-40 w-[290px] px-3.5 py-3 rounded-2xl bg-white/78 backdrop-blur-md border border-white/95 shadow-sm">
        <div className="text-[11px] font-bold text-[#3B312B] mb-1.5">ข่าวสดประจำเมือง</div>
        <div className="space-y-1.5 max-h-[125px] overflow-y-auto pr-1">
          {logs.length === 0 ? (
            <div className="text-[11px] text-[#8C7A6B]">ยังไม่มีเหตุการณ์ ลองคลิกลูกเต๋า 3D ดูสิ!</div>
          ) : (
            logs.slice(0, 10).map((log, i) => (
              <div
                key={log._id || i}
                className="text-[11px] leading-snug text-[#5B4D42] bg-white/65 px-2.5 py-1.5 rounded-xl border border-white"
              >
                {log.message}
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}