import { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Copy,
  Check,
  Users,
  Star,
  Film,
  Plus,
  Search,
  CheckCircle2,
  RotateCcw,
  Trophy,
  Crown,
  Play,
  Pause,
  LayoutGrid,
  Layers,
  Heart,
  ThumbsDown,
  Sparkles,
  Trash2,
  Loader2,
} from 'lucide-react';
import {
  searchTMDBMovies,
  fetchTMDBRecommendations,
} from '../api/kinovoteApi';

export default function RoomWorkspace({
  room,
  currentUser,
  onUpdateRoom,
  onBack,
}) {
  const [activeTab, setActiveTab] = useState('candidates');
  const [voteMode, setVoteMode] = useState('grid'); // 'grid' | 'swipe'
  const [swipeIndex, setSwipeIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [recommendations, setRecommendations] = useState([]);
  const [isLoadingRecs, setIsLoadingRecs] = useState(false);
  const [copied, setCopied] = useState(false);

  const isHost = room.hostEmail === currentUser.email;

  // Стабільний ключ TMDB ID усіх фільмів кімнати (кандидати + переглянуті) для антиповтору
  const excludeIdsKey = room.movies
    .map((m) => m.tmdbId || m.tmdb_id)
    .filter(Boolean)
    .sort((a, b) => a - b)
    .join(',');

  // Завантаження антиповтор-рекомендацій з TMDB API
  useEffect(() => {
    let isMounted = true;
    setIsLoadingRecs(true);

    const excludeIds = excludeIdsKey
      ? excludeIdsKey.split(',').map(Number)
      : [];

    fetchTMDBRecommendations(excludeIds)
      .then((results) => {
        if (isMounted) {
          setRecommendations(results);
          setIsLoadingRecs(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setRecommendations([]);
          setIsLoadingRecs(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [excludeIdsKey]);

  // Живий пошук фільмів у TMDB із затримкою 350 мс під час введення
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setSearchError('');
      setIsSearching(false);
      return;
    }

    let isMounted = true;
    setIsSearching(true);
    setSearchError('');

    const timerId = setTimeout(() => {
      searchTMDBMovies(trimmed)
        .then((results) => {
          if (isMounted) {
            setSearchResults(results);
            setIsSearching(false);
          }
        })
        .catch((err) => {
          if (isMounted) {
            setSearchError(err.message);
            setSearchResults([]);
            setIsSearching(false);
          }
        });
    }, 350);

    return () => {
      isMounted = false;
      clearTimeout(timerId);
    };
  }, [searchQuery]);

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(room.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleToggleVotingStatus = () => {
    if (!isHost) return;
    onUpdateRoom({
      ...room,
      isVotingActive: !room.isVotingActive,
    });
  };

  const handleVote = (movieId, score) => {
    if (!room.isVotingActive) return;

    const updatedMovies = room.movies.map((movie) => {
      if (movie.id !== movieId) return movie;
      return {
        ...movie,
        ratings: {
          ...movie.ratings,
          [currentUser.email]: score,
        },
      };
    });

    onUpdateRoom({ ...room, movies: updatedMovies });
  };

  const handleToggleWatched = (movieId) => {
    if (!isHost) return;
    const updatedMovies = room.movies.map((movie) =>
      movie.id === movieId ? { ...movie, watched: !movie.watched } : movie
    );
    onUpdateRoom({ ...room, movies: updatedMovies });
  };

  const handleAddMovie = (item) => {
    const tmdbId = item.tmdb_id || item.id;
    const exists = room.movies.some(
      (m) =>
        (tmdbId && (m.tmdbId === tmdbId || m.tmdb_id === tmdbId)) ||
        m.title.toLowerCase() === item.title.toLowerCase()
    );

    if (exists) {
      setSearchQuery('');
      setSearchResults([]);
      return;
    }

    const formattedGenre = Array.isArray(item.genres)
      ? item.genres.slice(0, 3).join(', ')
      : item.genre || 'Кіно';

    const newMovie = {
      id: Date.now(),
      tmdbId,
      title: item.title,
      year: item.release_year || item.year || '—',
      genre: formattedGenre,
      posterUrl: item.poster_url || '',
      overview: item.overview || '',
      tmdbRating: item.rating || null,
      ratings: {},
      watched: false,
    };

    onUpdateRoom({
      ...room,
      movies: [newMovie, ...room.movies],
    });
    setSearchQuery('');
    setSearchResults([]);
    setActiveTab('candidates');
  };

  const handleRemoveParticipant = (participantEmail) => {
    if (!isHost || participantEmail === currentUser.email) return;
    onUpdateRoom({
      ...room,
      participants: room.participants.filter(
        (p) => p.email !== participantEmail
      ),
    });
  };

  const getAverageRating = (ratingsObj) => {
    const values = Object.values(ratingsObj || {});
    if (!values.length) return '0.0';
    const sum = values.reduce((acc, v) => acc + v, 0);
    return (sum / values.length).toFixed(1);
  };

  const candidates = room.movies.filter((m) => !m.watched);
  const watchedList = room.movies.filter((m) => m.watched);

  // Поточний лідер за середнім балом
  const leaderMovie = candidates.reduce((best, movie) => {
    const score = Number(getAverageRating(movie.ratings));
    if (score === 0) return best;
    if (!best) return movie;
    return score > Number(getAverageRating(best.ratings)) ? movie : best;
  }, null);

  const existingTmdbIds = new Set(
    room.movies.map((m) => m.tmdbId || m.tmdb_id).filter(Boolean)
  );
  const existingTitles = new Set(
    room.movies.map((m) => m.title.toLowerCase())
  );

  const smartRecommendations = recommendations
    .filter(
      (item) =>
        !existingTmdbIds.has(item.tmdb_id) &&
        !existingTitles.has(item.title.toLowerCase())
    )
    .slice(0, 4);

  const currentSwipeMovie =
    candidates.length > 0 ? candidates[swipeIndex % candidates.length] : null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onBack}
        className="mb-5 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-bold text-zinc-300 transition hover:border-rose-500/50 hover:text-white"
      >
        <ArrowLeft size={15} />
        <span>До списку кімнат</span>
      </button>

      {/* 1. Шапка кімнати та панель керування Адміна */}
      <div className="rounded-2xl border border-white/15 bg-zinc-900/80 p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                  room.isVotingActive
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                }`}
              >
                {room.isVotingActive
                  ? 'Голосування відкрито'
                  : 'Голосування на паузі'}
              </span>

              {isHost && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                  <Crown size={12} />
                  <span>Ви Адмін кімнати</span>
                </span>
              )}
            </div>

            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {room.name}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-500/20 hover:text-white"
            >
              <span className="font-mono tracking-widest">{room.code}</span>
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>

            {isHost && (
              <button
                type="button"
                onClick={handleToggleVotingStatus}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white transition ${
                  room.isVotingActive
                    ? 'bg-amber-600 hover:bg-amber-500'
                    : 'bg-emerald-600 hover:bg-emerald-500'
                }`}
              >
                {room.isVotingActive ? (
                  <>
                    <Pause size={14} />
                    <span>Зупинити голосування</span>
                  </>
                ) : (
                  <>
                    <Play size={14} />
                    <span>Відновити голосування</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* 4. Блок поточного лідера вечора */}
        {leaderMovie && (
          <div className="mt-5 flex flex-col justify-between gap-4 rounded-xl border border-amber-400/35 bg-gradient-to-r from-amber-500/15 via-rose-500/10 to-transparent p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
                <Trophy size={20} />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  Поточний лідер вечора · ★{' '}
                  {getAverageRating(leaderMovie.ratings)}
                </span>
                <h2 className="text-base font-extrabold text-white">
                  {leaderMovie.title} ({leaderMovie.year})
                </h2>
              </div>
            </div>

            {isHost && (
              <button
                type="button"
                onClick={() => handleToggleWatched(leaderMovie.id)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-500"
              >
                <CheckCircle2 size={15} />
                <span>Зафіксувати переможця в «Переглянуто»</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* 2. Живий пошук TMDB та розумні рекомендації (без переглянутих) */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="relative lg:col-span-5">
          <div className="form-input-wrap">
            {isSearching ? (
              <Loader2 size={16} className="animate-spin text-rose-400" />
            ) : (
              <Search size={16} />
            )}
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-input"
              placeholder="Пошук будь-якого фільму в TMDB..."
            />
          </div>

          {searchQuery.trim() && (
            <div className="absolute left-0 right-0 top-full z-30 mt-2 max-h-80 overflow-y-auto rounded-xl border border-white/15 bg-zinc-950 p-1.5 shadow-2xl">
              {isSearching ? (
                <div className="px-3 py-4 text-center text-xs text-zinc-400">
                  Шукаємо в базі TMDB...
                </div>
              ) : searchError ? (
                <div className="px-3 py-3 text-xs text-amber-300">
                  {searchError}
                </div>
              ) : searchResults.length === 0 ? (
                <div className="px-3 py-4 text-center text-xs text-zinc-400">
                  Нічого не знайдено за запитом «{searchQuery.trim()}»
                </div>
              ) : (
                searchResults.map((item) => {
                  const alreadyAdded =
                    existingTmdbIds.has(item.tmdb_id) ||
                    existingTitles.has(item.title.toLowerCase());

                  return (
                    <div
                      key={item.tmdb_id}
                      className="flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 hover:bg-white/[0.05]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {item.poster_url ? (
                          <img
                            src={item.poster_url}
                            alt={item.title}
                            className="h-11 w-8 shrink-0 rounded object-cover"
                          />
                        ) : (
                          <div className="flex h-11 w-8 shrink-0 items-center justify-center rounded bg-zinc-900 text-zinc-500">
                            <Film size={14} />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-white">
                            {item.title}
                          </p>
                          <p className="truncate text-[11px] text-zinc-400">
                            {item.genres?.slice(0, 2).join(', ') || 'Кіно'} ·{' '}
                            {item.release_year || '—'} · ★{' '}
                            {Number(item.rating || 0).toFixed(1)}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={alreadyAdded}
                        onClick={() => handleAddMovie(item)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-rose-500 disabled:opacity-40"
                      >
                        <Plus size={13} />
                        <span>{alreadyAdded ? 'У списку' : 'Додати'}</span>
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:col-span-7 lg:justify-end">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-400">
            <Sparkles size={14} className="text-rose-400" />
            <span>Рекомендації (без переглянутих):</span>
          </span>

          {isLoadingRecs ? (
            <span className="text-xs text-zinc-500">Оновлення добірки...</span>
          ) : (
            smartRecommendations.map((rec) => (
              <button
                key={rec.tmdb_id}
                type="button"
                onClick={() => handleAddMovie(rec)}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-rose-500/50 hover:text-white"
              >
                <Plus size={12} className="text-rose-400" />
                <span>{rec.title}</span>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Навігація вкладок кімнати та перемикач режиму голосування */}
      <div className="my-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="inline-flex self-start rounded-xl border border-white/10 bg-zinc-900 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('candidates')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
              activeTab === 'candidates'
                ? 'bg-rose-600 text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <span>Кандидати ({candidates.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('watched')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
              activeTab === 'watched'
                ? 'bg-rose-600 text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <span>Переглянуто ({watchedList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('participants')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
              activeTab === 'participants'
                ? 'bg-rose-600 text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Users size={13} />
            <span>Учасники ({room.participants.length})</span>
          </button>
        </div>

        {activeTab === 'candidates' && candidates.length > 0 && (
          <div className="inline-flex self-start rounded-xl border border-white/10 bg-zinc-900 p-1">
            <button
              type="button"
              onClick={() => setVoteMode('grid')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                voteMode === 'grid'
                  ? 'bg-white/15 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <LayoutGrid size={14} />
              <span>Сітка (1–5 ★)</span>
            </button>
            <button
              type="button"
              onClick={() => setVoteMode('swipe')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                voteMode === 'swipe'
                  ? 'bg-white/15 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Layers size={14} />
              <span>Картки-свайпи</span>
            </button>
          </div>
        )}
      </div>

      {/* Вміст активної вкладки */}
      {activeTab === 'participants' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {room.participants.map((person) => (
            <div
              key={person.email}
              className="flex items-center justify-between rounded-xl border border-white/10 bg-zinc-900/80 p-4"
            >
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-white">
                    {person.name}
                    {person.email === currentUser.email ? ' (Ви)' : ''}
                  </span>
                  {person.isHost && (
                    <Crown size={14} className="text-amber-400" />
                  )}
                </div>
                <p className="text-xs text-zinc-400">
                  {person.isHost ? 'Адмін кімнати' : 'Учасник голосування'}
                </p>
              </div>

              {isHost && person.email !== currentUser.email && (
                <button
                  type="button"
                  onClick={() => handleRemoveParticipant(person.email)}
                  className="rounded-lg p-2 text-zinc-400 transition hover:bg-rose-500/15 hover:text-rose-400"
                  title="Видалити учасника"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'watched' && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {watchedList.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-dashed border-white/15 bg-zinc-900/40 p-10 text-center text-sm text-zinc-400">
              У цій кімнаті ще немає переглянутих фільмів.
            </div>
          ) : (
            watchedList.map((movie) => (
              <article
                key={movie.id}
                className="flex flex-col justify-between rounded-2xl border border-white/15 bg-zinc-900/75 p-4"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                      Переглянуто
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-400">
                      <Star size={13} className="fill-amber-400" />
                      <span>{getAverageRating(movie.ratings)}</span>
                    </span>
                  </div>

                  <div className="mt-3 flex items-start gap-3">
                    {movie.posterUrl && (
                      <img
                        src={movie.posterUrl}
                        alt={movie.title}
                        className="h-16 w-11 shrink-0 rounded-lg object-cover"
                      />
                    )}
                    <div>
                      <h3 className="text-base font-extrabold text-white">
                        {movie.title}
                      </h3>
                      <p className="mt-1 text-xs text-zinc-400">
                        {movie.genre} · {movie.year}
                      </p>
                    </div>
                  </div>
                </div>

                {isHost && (
                  <button
                    type="button"
                    onClick={() => handleToggleWatched(movie.id)}
                    className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] py-2 text-xs font-bold text-zinc-300 transition hover:border-rose-500/40 hover:text-white"
                  >
                    <RotateCcw size={13} />
                    <span>Повернути в кандидати</span>
                  </button>
                )}
              </article>
            ))
          )}
        </div>
      )}

      {activeTab === 'candidates' && (
        <>
          {candidates.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-zinc-900/40 p-12 text-center text-sm text-zinc-400">
              Список кандидатів порожній. Додайте фільм через пошук або
              рекомендації вище!
            </div>
          ) : voteMode === 'swipe' && currentSwipeMovie ? (
            /* 3б. Режим інтерактивних карток-свайпів */
            <div className="mx-auto max-w-md rounded-2xl border border-white/15 bg-zinc-900 p-6 text-center shadow-2xl">
              <span className="text-xs font-bold text-zinc-400">
                Картка {(swipeIndex % candidates.length) + 1} з{' '}
                {candidates.length}
              </span>

              {currentSwipeMovie.posterUrl ? (
                <div className="mx-auto mt-4 aspect-[2/3] max-h-72 overflow-hidden rounded-xl border border-white/10 bg-zinc-950">
                  <img
                    src={currentSwipeMovie.posterUrl}
                    alt={currentSwipeMovie.title}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="mt-4 flex aspect-[16/10] flex-col items-center justify-center rounded-xl border border-dashed border-zinc-700 bg-zinc-950 p-4">
                  <Film size={32} className="text-rose-500" />
                  <span className="mt-2 text-xs text-zinc-500">
                    Постер TMDB
                  </span>
                </div>
              )}

              <h3 className="mt-4 text-xl font-extrabold text-white">
                {currentSwipeMovie.title}
              </h3>
              <p className="mt-1 text-xs text-zinc-400">
                {currentSwipeMovie.genre} · {currentSwipeMovie.year}
              </p>
              <p className="mt-2 text-xs font-bold text-amber-400">
                Середня оцінка: ★ {getAverageRating(currentSwipeMovie.ratings)}
              </p>

              <div className="mt-6 flex items-center justify-center gap-4">
                <button
                  type="button"
                  disabled={!room.isVotingActive}
                  onClick={() => {
                    handleVote(currentSwipeMovie.id, 1);
                    setSwipeIndex((prev) => prev + 1);
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-zinc-950 py-3 text-xs font-bold text-zinc-300 transition hover:border-rose-500 hover:text-rose-400 disabled:opacity-40"
                >
                  <ThumbsDown size={16} />
                  <span>Пропустити (1 ★)</span>
                </button>

                <button
                  type="button"
                  disabled={!room.isVotingActive}
                  onClick={() => {
                    handleVote(currentSwipeMovie.id, 5);
                    setSwipeIndex((prev) => prev + 1);
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 py-3 text-xs font-bold text-white transition hover:bg-rose-500 disabled:opacity-40"
                >
                  <Heart size={16} />
                  <span>Хочу дивитись (5 ★)</span>
                </button>
              </div>
            </div>
          ) : (
            /* 3а. Режим сітки з оцінками 1–5 зірок */
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {candidates.map((movie) => {
                const avg = getAverageRating(movie.ratings);
                const myScore = movie.ratings?.[currentUser.email] || 0;
                const isLeader = leaderMovie?.id === movie.id;

                return (
                  <article
                    key={movie.id}
                    className={`flex flex-col rounded-2xl border bg-zinc-900/85 p-3.5 transition ${
                      isLeader ? 'border-amber-400/50' : 'border-white/15'
                    }`}
                  >
                    <div
                      className={`relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-zinc-950 ${
                        movie.posterUrl
                          ? ''
                          : 'flex flex-col items-center justify-center border border-dashed border-zinc-700 p-4'
                      }`}
                    >
                      {isLeader && (
                        <span className="absolute left-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-black/80 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                          <Trophy size={11} />
                          <span>Лідер</span>
                        </span>
                      )}

                      <span className="absolute right-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/80 px-2 py-0.5 text-xs font-extrabold text-white">
                        <Star
                          size={12}
                          className="fill-amber-400 text-amber-400"
                        />
                        <span>{avg}</span>
                      </span>

                      {movie.posterUrl ? (
                        <img
                          src={movie.posterUrl}
                          alt={movie.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                        />
                      ) : (
                        <>
                          <Film size={26} className="text-zinc-500" />
                          <span className="mt-1.5 text-[11px] text-zinc-500">
                            Постер TMDB
                          </span>
                        </>
                      )}
                    </div>

                    <div className="mt-3 flex flex-1 flex-col">
                      <h3 className="text-base font-extrabold text-white">
                        {movie.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-zinc-400">
                        {movie.genre} · {movie.year}
                      </p>

                      <div className="mt-4 rounded-xl border border-white/10 bg-zinc-950/80 p-3">
                        <span className="block text-[11px] font-semibold text-zinc-400">
                          {myScore
                            ? `Ваша оцінка: ${myScore}/5`
                            : room.isVotingActive
                            ? 'Оцініть фільм:'
                            : 'Голосування призупинено'}
                        </span>

                        <div className="mt-2 flex items-center gap-1.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              disabled={!room.isVotingActive}
                              onClick={() => handleVote(movie.id, star)}
                              className="rounded-lg p-1 text-zinc-600 transition hover:scale-110 hover:text-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Star
                                size={18}
                                className={
                                  myScore >= star
                                    ? 'fill-amber-400 text-amber-400'
                                    : ''
                                }
                              />
                            </button>
                          ))}
                        </div>
                      </div>

                      {isHost && (
                        <button
                          type="button"
                          onClick={() => handleToggleWatched(movie.id)}
                          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] py-2 text-xs font-bold text-zinc-300 transition hover:border-emerald-500/40 hover:bg-emerald-500/10 hover:text-emerald-300"
                        >
                          <CheckCircle2 size={14} />
                          <span>Позначити як «Переглянуто»</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}