import React, { useEffect, useRef, useState } from 'react';
import { Check, KeyRound, Sparkles, UserPlus, Users, X } from 'lucide-react';
import GradientPicker from './GradientPicker';
import { getPlayerPaint } from '../../utils/colorTheme';

export default function AuthModal({ onClose, onSuccess, canClose }) {
  const [accounts, setAccounts] = useState([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [tab, setTab] = useState('existing'); // 'existing' | 'new'

  // โหมดเข้าบัญชีเดิม
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [loginPin, setLoginPin] = useState('');

  // โหมดสร้างบัญชีใหม่
  const [username, setUsername] = useState('');
  const [registerPin, setRegisterPin] = useState('');
  const [avatarEmoji, setAvatarEmoji] = useState('🦊');
  const [color1, setColor1] = useState('#D98A4E');
  const [color2, setColor2] = useState('#E85D75');
  const [angle, setAngle] = useState(135);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const pinInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/accounts')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        const list = data.accounts || [];
        setAccounts(list);
        if (list.length > 0) {
          setTab('existing');
          setSelectedAccount(list[0]);
        } else {
          setTab('new');
        }
      })
      .catch(() => {
        if (active) setTab('new');
      })
      .finally(() => {
        if (active) setLoadingAccounts(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSelectAccount = (acc) => {
    setSelectedAccount(acc);
    setLoginPin('');
    setError('');
    setTimeout(() => pinInputRef.current?.focus(), 60);
  };

  const handleExistingLogin = async (e) => {
    e.preventDefault();
    if (!selectedAccount) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/enter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'login',
          playerId: selectedAccount._id,
          username: selectedAccount.username,
          pin: loginPin
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'รหัส PIN ไม่ถูกต้อง');
        return;
      }
      onSuccess(data.player);
    } catch {
      setError('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/enter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'register',
          username,
          pin: registerPin,
          avatarEmoji,
          avatarColor: color1,
          avatarColor2: color2,
          avatarAngle: angle
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'ไม่สามารถสร้างบัญชีได้');
        return;
      }
      onSuccess(data.player);
    } catch {
      setError('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={() => canClose && onClose()}
      className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[3px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl bg-[#FFFDF9] border border-white shadow-2xl p-5 sm:p-6 relative"
      >
        {canClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-black/5 text-[#7D6C5E]"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="flex items-center gap-2 text-[#D98A4E] text-xs font-bold">
          <Sparkles className="w-4 h-4" />
          COZY POLY TOWN HALL
        </div>
        <h2 className="text-xl font-bold text-[#3B312B] mt-1">เข้าสู่เมือง Cozy Poly</h2>

        {/* แท็บสลับ บัญชีเดิม / สร้างบัญชีใหม่ */}
        <div className="mt-3.5 grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#F3ECE2]">
          <button
            type="button"
            onClick={() => {
              setTab('existing');
              setError('');
            }}
            className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition ${
              tab === 'existing'
                ? 'bg-white text-[#3B312B] shadow-sm'
                : 'text-[#7D6C5E] hover:text-[#3B312B]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            บัญชีที่มีอยู่ ({accounts.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('new');
              setError('');
            }}
            className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition ${
              tab === 'new'
                ? 'bg-white text-[#3B312B] shadow-sm'
                : 'text-[#7D6C5E] hover:text-[#3B312B]'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            สร้างบัญชีใหม่
          </button>
        </div>

        {/* ==========================================
            TAB 1: บัญชีเดิมทั้งหมด (คลิกชื่อ -> กรอก PIN 4 หลัก)
        ========================================== */}
        {tab === 'existing' && (
          <div className="mt-4">
            {loadingAccounts ? (
              <div className="py-8 text-center text-xs text-[#8C7A6B] animate-pulse">
                กำลังโหลดรายชื่อพลเมือง...
              </div>
            ) : accounts.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <p className="text-xs text-[#7D6C5E]">ยังไม่มีบัญชีในเมืองนี้เลย</p>
                <button
                  type="button"
                  onClick={() => setTab('new')}
                  className="px-4 py-2 rounded-xl bg-[#3B312B] text-white text-xs font-bold"
                >
                  สร้างบัญชีแรกเลย
                </button>
              </div>
            ) : (
              <form onSubmit={handleExistingLogin} className="space-y-4">
                <div>
                  <div className="text-[11px] font-semibold text-[#6E5D50] mb-2">
                    แตะเลือกบัญชีของคุณ ({accounts.length} บัญชี)
                  </div>
                  <div className="grid grid-cols-2 gap-2 max-h-[210px] overflow-y-auto pr-1">
                    {accounts.map((acc) => {
                      const isSelected = selectedAccount?._id === acc._id;
                      const paint = getPlayerPaint(acc);
                      return (
                        <button
                          key={acc._id}
                          type="button"
                          onClick={() => handleSelectAccount(acc)}
                          className={`relative flex items-center gap-2.5 p-2.5 rounded-2xl border-2 text-left transition ${
                            isSelected
                              ? 'bg-[#FFF9F0] border-[#D98A4E] shadow-sm'
                              : 'bg-white border-[#EFE7DB] hover:border-[#DECBB0]'
                          }`}
                        >
                          <div
                            style={{ background: paint }}
                            className="w-9 h-9 rounded-full flex items-center justify-center text-lg border-2 border-white shadow-sm shrink-0"
                          >
                            {acc.avatarEmoji}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-[#3B312B] truncate">
                              {acc.username}
                            </div>
                            <div
                              className={`text-[10px] font-semibold ${
                                acc.money < 0 ? 'text-rose-600' : 'text-emerald-700'
                              }`}
                            >
                              {Number(acc.money || 0).toLocaleString()} ฿
                            </div>
                          </div>
                          {isSelected && (
                            <span className="w-4 h-4 rounded-full bg-[#D98A4E] text-white flex items-center justify-center shrink-0">
                              <Check className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* กล่องกรอก PIN 4 หลักสำหรับบัญชีที่เลือก */}
                {selectedAccount && (
                  <div className="p-3.5 rounded-2xl bg-[#F7F1E8] border border-[#EAE0D2] space-y-2.5">
                    <div className="flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-[#D98A4E]" />
                      <span className="text-xs font-bold text-[#3B312B]">
                        กรอกรหัส PIN 4 หลักของ {selectedAccount.username}
                      </span>
                    </div>
                    <input
                      ref={pinInputRef}
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      required
                      autoFocus
                      value={loginPin}
                      onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="••••"
                      className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5DAC8] text-center text-lg font-bold tracking-[0.6em] focus:outline-none focus:border-[#D98A4E]"
                    />
                  </div>
                )}

                {error && (
                  <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || !selectedAccount || loginPin.length !== 4}
                  className="w-full py-2.5 rounded-2xl bg-[#3B312B] hover:bg-[#52443B] text-white text-sm font-bold shadow-md transition active:scale-95 disabled:opacity-50"
                >
                  {submitting
                    ? 'กำลังเข้าสู่เมือง...'
                    : selectedAccount
                      ? `เข้าเล่นในชื่อ ${selectedAccount.username}`
                      : 'เลือกบัญชีก่อนเข้าเล่น'}
                </button>
              </form>
            )}
          </div>
        )}

        {/* ==========================================
            TAB 2: สร้างบัญชีใหม่ + เลือกเฉดไล่สีอิสระ
        ========================================== */}
        {tab === 'new' && (
          <form onSubmit={handleRegister} className="mt-4 space-y-3.5">
            <div className="grid grid-cols-5 gap-2">
              <div className="col-span-3">
                <label className="block text-[11px] font-semibold text-[#5B4D42] mb-1">
                  ชื่อผู้เล่น
                </label>
                <input
                  type="text"
                  maxLength={16}
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="เช่น มะลิ, Nimures"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5DAC8] text-xs font-medium focus:outline-none focus:border-[#D98A4E]"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-[11px] font-semibold text-[#5B4D42] mb-1">
                  PIN 4 หลัก
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  required
                  value={registerPin}
                  onChange={(e) => setRegisterPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="••••"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5DAC8] text-xs font-bold text-center tracking-[0.35em] focus:outline-none focus:border-[#D98A4E]"
                />
              </div>
            </div>

            <GradientPicker
              emoji={avatarEmoji}
              color1={color1}
              color2={color2}
              angle={angle}
              previewName={username.trim()}
              onChangeEmoji={setAvatarEmoji}
              onChangeColor1={setColor1}
              onChangeColor2={setColor2}
              onChangeAngle={setAngle}
            />

            {error && (
              <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-2xl bg-[#3B312B] hover:bg-[#52443B] text-white text-sm font-bold shadow-md transition active:scale-95 disabled:opacity-60"
            >
              {submitting ? 'กำลังสร้างตัวละคร...' : 'สร้างบัญชีและเข้าเมือง'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}