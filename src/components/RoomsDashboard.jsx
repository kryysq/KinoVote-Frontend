import { useState, useEffect } from 'react';
import {
  Users,
  Copy,
  Check,
  PlusCircle,
  KeyRound,
  LockKeyhole,
  ArrowRight,
  Sparkles,
  Film,
  Star,
  CheckCircle2,
  X,
  DoorOpen,
  Crown,
  AlertCircle,
  Loader2,
} from 'lucide-react';

export default function RoomsDashboard({
  currentUser,
  rooms,
  roomModalMode,
  roomModalError,
  onOpenAuth,
  onOpenRoomModal,
  onCloseRoomModal,
  onCreateRoom,
  onJoinRoom,
  onSelectRoom,
}) {
  const [copiedCode, setCopiedCode] = useState('');
  const [roomName, setRoomName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [isRoomSubmitting, setIsRoomSubmitting] = useState(false);

  useEffect(() => {
    if (!roomModalMode) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onCloseRoomModal();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [roomModalMode, onCloseRoomModal]);

  const handleCopy = (e, code) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 2000);
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    if (isRoomSubmitting) return;

    setIsRoomSubmitting(true);
    try {
      // Поле очищаємо лише після успішного запиту до сервера
      if (roomModalMode === 'join') {
        const isJoined = await onJoinRoom(roomCode);
        if (isJoined) setRoomCode('');
      } else {
        const isCreated = await onCreateRoom(roomName.trim());
        if (isCreated) setRoomName('');
      }
    } finally {
      setIsRoomSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-7xl border-b border-white/10 px-4 py-14 sm:px-6 lg:px-8">
      {!currentUser ? (
        <div className="rounded-2xl border border-white/15 bg-zinc-900/75 p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
            <LockKeyhole size={22} />
          </div>
          <h2 className="mt-4 text-xl font-extrabold text-white">
            Доступ до приватних кімнат обмежено
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-zinc-400">
            Зараз ви переглядаєте сторінку у ролі Гостя. Увійдіть або
            зареєструйтесь, щоб створювати ізольовані кімнати, запрошувати
            друзів за кодом та голосувати за фільми.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-rose-500"
            >
              Увійти в акаунт
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="rounded-xl border border-white/15 bg-white/[0.04] px-5 py-2.5 text-xs font-bold text-zinc-200 transition hover:border-white/30 hover:text-white"
            >
              Створити профіль
            </button>
          </div>
        </div>
      ) : (
        <div>
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-white">
                Ваші кімнати голосування
              </h2>
              <p className="mt-1 text-sm text-zinc-400">
                Кожна кімната має ізольований список кандидатів, оцінок та
                переглянутих стрічок
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onOpenRoomModal('create')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-rose-500"
              >
                <PlusCircle size={15} />
                <span>Нова кімната</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenRoomModal('join')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-bold text-zinc-200 transition hover:border-rose-500/50 hover:text-white"
              >
                <KeyRound size={15} />
                <span>Ввести код</span>
              </button>
            </div>
          </div>

          {rooms.length === 0 ? (
            <div className="room-empty-state">
              У вас поки немає кімнат. Натисніть «Нова кімната» або приєднайтеся
              за кодом друга!
            </div>
          ) : (
            <div className="vote-grid">
              {rooms.map((room) => {
                const isHost = room.hostEmail === currentUser.email;
                const candidatesCount = room.movies.filter(
                  (m) => !m.watched
                ).length;

                return (
                  <article
                    key={room.id}
                    onClick={() => onSelectRoom(room.id)}
                    className="group cursor-pointer rounded-2xl border border-white/15 bg-zinc-900/80 p-5 transition-all duration-200 hover:-translate-y-1 hover:border-rose-500/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={
                          room.isVotingActive
                            ? 'room-badge-live'
                            : 'room-badge-paused'
                        }
                      >
                        {room.isVotingActive
                          ? 'Голосування триває'
                          : 'Голосування зупинено'}
                      </span>

                      {isHost && (
                        <span className="admin-badge">
                          <Crown size={12} />
                          <span>Адмін</span>
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 text-lg font-extrabold text-white group-hover:text-rose-400">
                      {room.name}
                    </h3>

                    <div className="mt-3 flex items-center gap-4 text-xs text-zinc-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Users size={14} />
                        <span>{room.participants.length} учасн.</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Film size={14} />
                        <span>{candidatesCount} у пулі</span>
                      </span>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                      <button
                        type="button"
                        onClick={(e) => handleCopy(e, room.code)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-zinc-950 px-2.5 py-1.5 font-mono text-xs font-bold text-zinc-300 transition hover:border-rose-500/40 hover:text-white"
                        title="Скопіювати інвайт-код"
                      >
                        <span>{room.code}</span>
                        {copiedCode === room.code ? (
                          <Check size={13} className="text-emerald-400" />
                        ) : (
                          <Copy size={13} />
                        )}
                      </button>

                      <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-400 group-hover:translate-x-0.5">
                        <span>Відкрити</span>
                        <ArrowRight size={14} />
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Інформаційний блок «Як працює KinoVote» */}
      <div className="mt-14">
        <div className="mb-6 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-400">
          <Sparkles size={15} />
          <span>Як працює KinoVote</span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-600/20 text-xs font-black text-rose-400">
              1
            </div>
            <h3 className="mt-3 text-sm font-bold text-white">
              Приватна кімната
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              Створіть кімнату та надішліть друзям унікальний інвайт-код для
              входу.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-600/20 text-rose-400">
              <Film size={16} />
            </div>
            <h3 className="mt-3 text-sm font-bold text-white">
              Пошук у TMDB API
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              Додавайте фільми в спільний пул або обирайте зі списку розумних
              рекомендацій.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-600/20 text-rose-400">
              <Star size={16} />
            </div>
            <h3 className="mt-3 text-sm font-bold text-white">
              Зірки або свайпи
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              Оцінюйте кандидатів від 1 до 5 зірок або швидко свайпайте картки
              вечора.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-600/20 text-rose-400">
              <CheckCircle2 size={16} />
            </div>
            <h3 className="mt-3 text-sm font-bold text-white">
              Антиповтор-фільтр
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              Переможець переноситься у «Переглянуто» й більше не дублюється в
              рекомендаціях.
            </p>
          </div>
        </div>
      </div>

      {/* Модальне вікно створення або входу в кімнату за кодом */}
      {roomModalMode && currentUser && (
        <div className="modal-backdrop" onClick={onCloseRoomModal}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-top">
              <div className="modal-brand">
                <div className="modal-brand-icon">
                  {roomModalMode === 'join' ? (
                    <KeyRound size={19} />
                  ) : (
                    <PlusCircle size={19} />
                  )}
                </div>
                <div>
                  <h2 className="modal-title">
                    {roomModalMode === 'join'
                      ? 'Приєднатися за кодом'
                      : 'Створити кімнату'}
                  </h2>
                  <p className="modal-subtitle">
                    {roomModalMode === 'join'
                      ? 'Введіть код кімнати, який надіслав організатор'
                      : 'Ви отримаєте права Адміна кімнати'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="modal-close-btn"
                onClick={onCloseRoomModal}
              >
                <X size={17} />
              </button>
            </div>

            <div className="modal-tabs">
              <span
                className={`modal-tab-slider ${
                  roomModalMode === 'join' ? 'modal-tab-slider-right' : ''
                }`}
              />
              <button
                type="button"
                className={`modal-tab ${
                  roomModalMode === 'create' ? 'modal-tab-active' : ''
                }`}
                onClick={() => onOpenRoomModal('create')}
              >
                <PlusCircle size={14} />
                <span>Створити</span>
              </button>
              <button
                type="button"
                className={`modal-tab ${
                  roomModalMode === 'join' ? 'modal-tab-active' : ''
                }`}
                onClick={() => onOpenRoomModal('join')}
              >
                <KeyRound size={14} />
                <span>За кодом</span>
              </button>
            </div>

            {roomModalError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-xs font-medium text-rose-200"
              >
                <AlertCircle
                  size={16}
                  className="mt-px shrink-0 text-rose-400"
                />
                <span className="whitespace-pre-line">{roomModalError}</span>
              </div>
            )}

            <form className="auth-form" onSubmit={handleModalSubmit}>
              {roomModalMode === 'join' ? (
                <div className="form-group">
                  <label className="form-label" htmlFor="join-room-code">
                    Код кімнати
                  </label>
                  <div className="form-input-wrap">
                    <KeyRound size={16} />
                    <input
                      id="join-room-code"
                      type="text"
                      maxLength={9}
                      value={roomCode}
                      onChange={(e) =>
                        setRoomCode(e.target.value.toUpperCase())
                      }
                      className="form-input font-mono uppercase tracking-widest"
                      placeholder="KINO-7X2A"
                      required
                    />
                  </div>
                </div>
              ) : (
                <div className="form-group">
                  <label className="form-label" htmlFor="new-room-name">
                    Назва кімнати
                  </label>
                  <div className="form-input-wrap">
                    <Film size={16} />
                    <input
                      id="new-room-name"
                      type="text"
                      value={roomName}
                      onChange={(e) => setRoomName(e.target.value)}
                      className="form-input"
                      placeholder="Наприклад: Суботній марафон"
                      required
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="form-submit-btn disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isRoomSubmitting}
                aria-busy={isRoomSubmitting}
              >
                {isRoomSubmitting ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : roomModalMode === 'join' ? (
                  <DoorOpen size={17} />
                ) : (
                  <PlusCircle size={17} />
                )}
                <span>
                  {roomModalMode === 'join'
                    ? 'Увійти в кімнату'
                    : 'Створити кімнату'}
                </span>
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}