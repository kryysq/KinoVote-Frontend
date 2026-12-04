import { useState, useEffect, useCallback } from 'react';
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
  AlertCircle,
} from 'lucide-react';
import {
  searchTMDBMovies,
  fetchTMDBRecommendations,
  fetchRoomMovies,
  addMovieToRoomPool,
  removeMovieFromRoomPool,
  voteForRoomMovie,
  markRoomMovieWatched,
  fetchRoomWatchedMovies,
  fetchRoomRecommendations,
  removeRoomParticipantOnServer,
} from '../api/kinovoteApi';

function mapPoolEntryToMovie(entry, currentUserEmail) {
  const m = entry.movie || {};
  const ratings = {};
  if (entry.user_score && currentUserEmail) {
    ratings[currentUserEmail] = entry.user_score;
  }

  return {
    id: entry.id,
    poolId: entry.id,
    tmdbId: m.tmdb_id,
    title: m.title,
    year: m.release_year || '—',
    genre: Array.isArray(m.genres) ? m.genres.slice(0, 3).join(', ') : 'Кіно',
    posterUrl: m.poster_url || '',
    overview: m.overview || '',
    tmdbRating: m.rating || null,
    addedBy: entry.added_by || null,
    averageScore: Number(entry.average_score || 0),
    votesCount: Number(entry.votes_count || 0),
    userScore: entry.user_score || 0,
    ratings,
    watched: false,
  };
}

function mapWatchedEntryToMovie(entry) {
  const m = entry.movie || {};
  return {
    id: `watched-${entry.id}`,
    watchedId: entry.id,
    tmdbId: m.tmdb_id,
    title: m.title,
    year: m.release_year || '—',
    genre: Array.isArray(m.genres) ? m.genres.slice(0, 3).join(', ') : 'Кіно',
    posterUrl: m.poster_url || '',
    overview: m.overview || '',
    tmdbRating: m.rating || null,
    averageScore: Number(m.rating || 0),
    votesCount: 0,
    userScore: 0,
    ratings: {},
    watched: true,
  };
}

export default function RoomWorkspace({
  room,
  currentUser,
  onUpdateRoom,
  onBack,
}) {
  const [activeTab, setActiveTab] = useState('candidates');
  const [voteMode, setVoteMode] = useState('grid');
  const [swipeIndex, setSwipeIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [recommendations, setRecommendations] = useState([]);
  const [isLoadingRecs, setIsLoadingRecs] = useState(false);
  const [isSyncingRoom, setIsSyncingRoom] = useState(false);
  const [actionError, setActionError] = useState('');
  const [copied, setCopied] = useState(false);

  const isHost = room.hostEmail === currentUser.email;
  const hasToken = Boolean(localStorage.getItem('kinovote_access_token'));
  const isBackendRoom = hasToken && typeof room.id === 'number';

  const syncBackendRoomData = useCallback(async () => {
    if (!isBackendRoom) return;
    setIsSyncingRoom(true);
    setActionError('');

    try {
      const [poolData, watchedData, recsData] = await Promise.all([
        fetchRoomMovies(room.id),
        fetchRoomWatchedMovies(room.id),
        fetchRoomRecommendations(room.id),
      ]);

      const mappedPool = (poolData || []).map((entry) =>
        mapPoolEntryToMovie(entry, currentUser.email)
      );
      const mappedWatched = (watchedData || []).map(mapWatchedEntryToMovie);

      onUpdateRoom({
        ...room,
        movies: [...mappedPool, ...mappedWatched],
      });
      setRecommendations(recsData || []);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setIsSyncingRoom(false);
    }
  }, [isBackendRoom, room.id, currentUser.email]);

  useEffect(() => {
    if (isBackendRoom) {
      syncBackendRoomData();
    }
  }, [isBackendRoom, syncBackendRoomData]);

  const excludeIdsKey = room.movies
    .map((m) => m.tmdbId || m.tmdb_id)
    .filter(Boolean)
    .sort((a, b) => a - b)
    .join(',');

  useEffect(() => {
    if (isBackendRoom) return;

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
  }, [isBackendRoom, excludeIdsKey]);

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

  const handleVote = async (movie, score) => {
    if (!room.isVotingActive) return;
    setActionError('');

    if (isBackendRoom) {
      try {
        const updatedEntry = await voteForRoomMovie(
          room.id,
          movie.poolId || movie.id,
          score
        );
        const mapped = mapPoolEntryToMovie(updatedEntry, currentUser.email);
        const updatedMovies = room.movies.map((item) =>
          item.id === movie.id ? mapped : item
        );
        onUpdateRoom({ ...room, movies: updatedMovies });
      } catch (err) {
        setActionError(err.message);
      }
      return;
    }

    const updatedMovies = room.movies.map((item) => {
      if (item.id !== movie.id) return item;
      return {
        ...item,
        ratings: {
          ...item.ratings,
          [currentUser.email]: score,
        },
      };
    });

    onUpdateRoom({ ...room, movies: updatedMovies });
  };

  const handleToggleWatched = async (movie) => {
    if (!isHost) return;
    setActionError('');

    if (isBackendRoom && !movie.watched) {
      try {
        const watchedEntry = await markRoomMovieWatched(
          room.id,
          movie.poolId || movie.id
        );
        const mappedWatched = mapWatchedEntryToMovie(watchedEntry);
        const remainingMovies = room.movies.filter(
          (item) => item.id !== movie.id
        );
        onUpdateRoom({
          ...room,
          movies: [...remainingMovies, mappedWatched],
        });
        const freshRecs = await fetchRoomRecommendations(room.id);
        setRecommendations(freshRecs);
      } catch (err) {
        setActionError(err.message);
      }
      return;
    }

    const updatedMovies = room.movies.map((item) =>
      item.id === movie.id ? { ...item, watched: !item.watched } : item
    );
    onUpdateRoom({ ...room, movies: updatedMovies });
  };

  const handleAddMovie = async (item) => {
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

    setActionError('');

    if (isBackendRoom && tmdbId) {
      try {
        const createdEntry = await addMovieToRoomPool(room.id, tmdbId);
        const mappedMovie = mapPoolEntryToMovie(
          createdEntry,
          currentUser.email
        );
        onUpdateRoom({
          ...room,
          movies: [mappedMovie, ...room.movies],
        });
        setSearchQuery('');
        setSearchResults([]);
        setActiveTab('candidates');
        const freshRecs = await fetchRoomRecommendations(room.id);
        setRecommendations(freshRecs);
      } catch (err) {
        setActionError(err.message);
      }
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

  const handleRemoveMovie = async (movie) => {
    setActionError('');

    if (isBackendRoom) {
      try {
        await removeMovieFromRoomPool(room.id, movie.poolId || movie.id);
        onUpdateRoom({
          ...room,
          movies: room.movies.filter((item) => item.id !== movie.id),
        });
        const freshRecs = await fetchRoomRecommendations(room.id);
        setRecommendations(freshRecs);
      } catch (err) {
        setActionError(err.message);
      }
      return;
    }

    onUpdateRoom({
      ...room,
      movies: room.movies.filter((item) => item.id !== movie.id),
    });
  };

  const handleRemoveParticipant = async (person) => {
    if (!isHost || person.email === currentUser.email) return;
    setActionError('');

    // Для серверних кімнат спершу видаляємо учасника в базі даних
    if (isBackendRoom && person.id) {
      try {
        await removeRoomParticipantOnServer(room.id, person.id);
      } catch (err) {
        setActionError(`Не вдалося видалити учасника: ${err.message}`);
        return;
      }
    }

    onUpdateRoom({
      ...room,
      participants: room.participants.filter(
        (p) => p.email !== person.email
      ),
    });
  };

  const getAverageRating = (movie) => {
    if (isBackendRoom && typeof movie.averageScore === 'number') {
      return movie.averageScore.toFixed(1);
    }
    const values = Object.values(movie.ratings || {});
    if (!values.length) return '0.0';
    const sum = values.reduce((acc, v) => acc + v, 0);
    return (sum / values.length).toFixed(1);
  };

  const candidates = room.movies.filter((m) => !m.watched);
  const watchedList = room.movies.filter((m) => m.watched);

  const leaderMovie = candidates.reduce((best, movie) => {
    const score = Number(getAverageRating(movie));
    if (score === 0) return best;
    if (!best) return movie;
    return score > Number(getAverageRating(best)) ? movie : best;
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
    <section className="room-section">
      <button type="button" onClick={onBack} className="room-back-btn">
        <ArrowLeft size={15} />
        <span>До списку кімнат</span>
      </button>

      {actionError && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0 text-rose-400" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError('')}
            className="text-xs font-bold text-rose-300 hover:text-white"
          >
            Закрити
          </button>
        </div>
      )}

      {/* Шапка кімнати та панель керування Адміна */}
      <div className="room-header-card">
        <div className="room-header-top">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={
                  room.isVotingActive ? 'room-badge-live' : 'room-badge-paused'
                }
              >
                {room.isVotingActive
                  ? 'Голосування відкрито'
                  : 'Голосування на паузі'}
              </span>

              {isHost && (
                <span className="admin-badge">
                  <Crown size={12} />
                  <span>Ви Адмін кімнати</span>
                </span>
              )}

              {isSyncingRoom && (
                <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
                  <Loader2 size={12} className="animate-spin" />
                  <span>Синхронізація...</span>
                </span>
              )}
            </div>

            <h1 className="room-title">{room.name}</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyCode}
              className="room-code-btn"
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

        {/* Блок поточного лідера вечора */}
        {leaderMovie && (
          <div className="mt-5 flex flex-col justify-between gap-4 rounded-xl border border-amber-400/35 bg-gradient-to-r from-amber-500/15 via-rose-500/10 to-transparent p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
                <Trophy size={20} />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  Поточний лідер вечора · ★ {getAverageRating(leaderMovie)}
                </span>
                <h2 className="text-base font-extrabold text-white">
                  {leaderMovie.title} ({leaderMovie.year})
                </h2>
              </div>
            </div>

            {isHost && (
              <button
                type="button"
                onClick={() => handleToggleWatched(leaderMovie)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-500"
              >
                <CheckCircle2 size={15} />
                <span>Зафіксувати переможця в «Переглянуто»</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Живий пошук TMDB та антиповтор-рекомендації */}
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
            <div className="room-search-dropdown">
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
                    <div key={item.tmdb_id} className="room-search-item">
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
                          <p className="room-search-item-title">{item.title}</p>
                          <p className="room-search-item-meta">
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
                        className="room-search-add-btn"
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
        <div className="room-tabs">
          <button
            type="button"
            onClick={() => setActiveTab('candidates')}
            className={`room-tab-btn ${
              activeTab === 'candidates' ? 'room-tab-btn-active' : ''
            }`}
          >
            <span>Кандидати ({candidates.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('watched')}
            className={`room-tab-btn ${
              activeTab === 'watched' ? 'room-tab-btn-active' : ''
            }`}
          >
            <span>Переглянуто ({watchedList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('participants')}
            className={`room-tab-btn ${
              activeTab === 'participants' ? 'room-tab-btn-active' : ''
            }`}
          >
            <Users size={13} />
            <span>Учасники ({room.participants.length})</span>
          </button>
        </div>

        {activeTab === 'candidates' && candidates.length > 0 && (
          <div className="room-tabs">
            <button
              type="button"
              onClick={() => setVoteMode('grid')}
              className={`room-tab-btn ${
                voteMode === 'grid' ? 'bg-white/15 text-white' : ''
              }`}
            >
              <LayoutGrid size={14} />
              <span>Сітка (1–5 ★)</span>
            </button>
            <button
              type="button"
              onClick={() => setVoteMode('swipe')}
              className={`room-tab-btn ${
                voteMode === 'swipe' ? 'bg-white/15 text-white' : ''
              }`}
            >
              <Layers size={14} />
              <span>Картки-свайпи</span>
            </button>
          </div>
        )}
      </div>

      {/* Вкладка: Учасники */}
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
                  onClick={() => handleRemoveParticipant(person)}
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

      {/* Вкладка: Переглянуто */}
      {activeTab === 'watched' && (
        <>
          {watchedList.length === 0 ? (
            <div className="room-empty-state">
              У цій кімнаті ще немає переглянутих фільмів.
            </div>
          ) : (
            <div className="vote-grid">
              {watchedList.map((movie) => (
                <article key={movie.id} className="vote-card">
                  <div className="flex items-center justify-between">
                    <span className="room-badge-live">Переглянуто</span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-400">
                      <Star size={13} className="fill-amber-400" />
                      <span>{getAverageRating(movie)}</span>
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
                      <h3 className="vote-movie-title">{movie.title}</h3>
                      <p className="vote-movie-meta">
                        {movie.genre} · {movie.year}
                      </p>
                    </div>
                  </div>

                  {isHost && !isBackendRoom && (
                    <div className="vote-card-actions">
                      <button
                        type="button"
                        onClick={() => handleToggleWatched(movie)}
                        className="vote-restore-btn"
                      >
                        <RotateCcw size={13} />
                        <span>Повернути в кандидати</span>
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {/* Вкладка: Кандидати */}
      {activeTab === 'candidates' && (
        <>
          {candidates.length === 0 ? (
            <div className="room-empty-state">
              Список кандидатів порожній. Додайте фільм через пошук або
              рекомендації вище!
            </div>
          ) : voteMode === 'swipe' && currentSwipeMovie ? (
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
                <div className="vote-poster-box mt-4">
                  <Film size={32} className="text-rose-500" />
                  <span className="mt-2 text-xs text-zinc-500">
                    Постер TMDB
                  </span>
                </div>
              )}

              <h3 className="mt-4 text-xl font-extrabold text-white">
                {currentSwipeMovie.title}
              </h3>
              <p className="vote-movie-meta">
                {currentSwipeMovie.genre} · {currentSwipeMovie.year}
              </p>
              <p className="mt-2 text-xs font-bold text-amber-400">
                Середня оцінка: ★ {getAverageRating(currentSwipeMovie)}
              </p>

              <div className="mt-6 flex items-center justify-center gap-4">
                <button
                  type="button"
                  disabled={!room.isVotingActive}
                  onClick={() => {
                    handleVote(currentSwipeMovie, 1);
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
                    handleVote(currentSwipeMovie, 5);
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
            <div className="vote-grid">
              {candidates.map((movie) => {
                const avg = getAverageRating(movie);
                const myScore =
                  movie.userScore || movie.ratings?.[currentUser.email] || 0;
                const isLeader = leaderMovie?.id === movie.id;
                const canRemove =
                  isHost ||
                  (movie.addedBy && movie.addedBy === currentUser.name);

                return (
                  <article
                    key={movie.id}
                    className={`vote-card ${
                      isLeader ? 'vote-card-leader' : ''
                    }`}
                  >
                    <div
                      className={
                        movie.posterUrl ? 'vote-poster-frame' : 'vote-poster-box'
                      }
                    >
                      {isLeader && (
                        <span className="vote-leader-badge">
                          <Trophy size={11} />
                          <span>Лідер</span>
                        </span>
                      )}

                      <span className="vote-rating-pill">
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

                    <div className="vote-card-body">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="vote-movie-title">{movie.title}</h3>
                        {canRemove && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMovie(movie)}
                            className="shrink-0 rounded-lg p-1 text-zinc-500 transition hover:bg-rose-500/15 hover:text-rose-400"
                            title="Прибрати з пулу"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>

                      <p className="vote-movie-meta">
                        {movie.genre} · {movie.year}
                      </p>

                      <div className="vote-stars-block">
                        <span className="vote-stars-label">
                          {myScore
                            ? `Ваша оцінка: ${myScore}/5`
                            : room.isVotingActive
                            ? 'Оцініть фільм:'
                            : 'Голосування призупинено'}
                        </span>

                        <div className="vote-stars-row">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              disabled={!room.isVotingActive}
                              onClick={() => handleVote(movie, star)}
                              className={`vote-star-btn ${
                                myScore >= star ? 'vote-star-active' : ''
                              }`}
                            >
                              <Star size={18} />
                            </button>
                          ))}
                        </div>
                      </div>

                      {isHost && (
                        <div className="vote-card-actions">
                          <button
                            type="button"
                            onClick={() => handleToggleWatched(movie)}
                            className="vote-watched-btn"
                          >
                            <CheckCircle2 size={14} />
                            <span>Позначити як «Переглянуто»</span>
                          </button>
                        </div>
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