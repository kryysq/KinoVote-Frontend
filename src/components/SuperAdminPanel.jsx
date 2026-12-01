import { useEffect } from 'react';
import {
  X,
  ShieldAlert,
  Users,
  Film,
  Trash2,
  CheckCircle2,
} from 'lucide-react';

export default function SuperAdminPanel({
  isOpen,
  rooms,
  onDeleteRoom,
  onClose,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totalParticipants = rooms.reduce(
    (sum, r) => sum + r.participants.length,
    0
  );
  const totalMovies = rooms.reduce((sum, r) => sum + r.movies.length, 0);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="w-full max-w-2xl rounded-2xl border border-amber-500/30 bg-zinc-900 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-top">
          <div className="modal-brand">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
              <ShieldAlert size={20} />
            </div>
            <div>
              <h2 className="modal-title">
                Панель Суперадміністратора (Django Staff)
              </h2>
              <p className="modal-subtitle">
                Глобальний моніторинг активних кімнат та примусова модерація
              </p>
            </div>
          </div>

          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Закрити панель"
          >
            <X size={17} />
          </button>
        </div>

        {/* Загальна статистика платформи */}
        <div className="mt-5 grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-white/10 bg-zinc-950 p-3">
            <span className="text-[11px] text-zinc-400">Активних кімнат</span>
            <p className="mt-1 text-xl font-black text-white">{rooms.length}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-zinc-950 p-3">
            <span className="text-[11px] text-zinc-400">Учасників у пулах</span>
            <p className="mt-1 text-xl font-black text-white">
              {totalParticipants}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-zinc-950 p-3">
            <span className="text-[11px] text-zinc-400">Фільмів у кімнатах</span>
            <p className="mt-1 text-xl font-black text-white">{totalMovies}</p>
          </div>
        </div>

        {/* Список усіх кімнат на платформі */}
        <div className="mt-5 max-h-80 space-y-2.5 overflow-y-auto pr-1">
          {rooms.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 p-8 text-center text-xs text-zinc-400">
              На платформі зараз немає активних кімнат.
            </div>
          ) : (
            rooms.map((room) => (
              <div
                key={room.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-zinc-950/90 p-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-rose-400">
                      {room.code}
                    </span>
                    <span className="text-sm font-bold text-white">
                      {room.name}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-zinc-400">
                    <span>Хост: {room.hostEmail}</span>
                    <span className="inline-flex items-center gap-1">
                      <Users size={12} /> {room.participants.length}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Film size={12} /> {room.movies.length}
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-400">
                      <CheckCircle2 size={12} />{' '}
                      {room.isVotingActive ? 'Активна' : 'Пауза'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteRoom(room.id)}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-300 transition hover:bg-rose-600 hover:text-white"
                >
                  <Trash2 size={13} />
                  <span>Видалити кімнату</span>
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}