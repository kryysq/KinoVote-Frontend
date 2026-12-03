import { useState, useEffect } from 'react';
import { Film, Star, Sparkles, AlertCircle } from 'lucide-react';
import { fetchTrendingMovies } from '../api/kinovoteApi';

export default function MovieShowcase() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    fetchTrendingMovies()
      .then((results) => {
        if (isMounted) {
          setMovies(results);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.message);
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section id="catalog" className="library-section">
      <div className="library-header">
        <div>
          <h2 className="library-title">Популярне зараз у TMDB</h2>
          <p className="library-subtitle">
            Актуальна добірка тижня — додавайте будь-яку стрічку у свою кімнату
            голосування
          </p>
        </div>

        <div className="library-status-pill">
          <Sparkles size={14} className="text-rose-400" />
          <span>TMDB Live API</span>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs font-medium text-amber-200">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error} (перевір, чи запущений Django на порту 8000)</span>
        </div>
      )}

      <div className="movies-grid">
        {loading
          ? Array.from({ length: 8 }).map((_, idx) => (
              <article key={idx} className="movie-frame-card animate-pulse">
                <div className="movie-frame-poster">
                  <div className="poster-icon-ring">
                    <Film size={24} />
                  </div>
                  <span className="poster-slot-caption">Завантаження...</span>
                </div>
                <div className="movie-frame-footer">
                  <div className="skeleton-title" />
                  <div className="skeleton-meta-row">
                    <div className="skeleton-genre" />
                    <div className="skeleton-year" />
                  </div>
                </div>
              </article>
            ))
          : movies.map((movie) => (
              <article key={movie.tmdb_id} className="movie-frame-card">
                <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-zinc-950">
                  <span className="poster-badge-slot z-10">
                    <Star size={12} className="fill-amber-400 text-amber-400" />
                    <span>{Number(movie.rating || 0).toFixed(1)}</span>
                  </span>

                  {movie.poster_url ? (
                    <img
                      src={movie.poster_url}
                      alt={movie.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center p-4 text-center">
                      <Film size={28} className="text-zinc-500" />
                      <span className="mt-2 text-xs text-zinc-500">
                        Немає постера
                      </span>
                    </div>
                  )}
                </div>

                <div className="movie-frame-footer">
                  <h3 className="line-clamp-1 text-sm font-extrabold text-white">
                    {movie.title}
                  </h3>
                  <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                    <span className="line-clamp-1">
                      {movie.genres?.slice(0, 2).join(', ') || 'Кіно'}
                    </span>
                    <span className="shrink-0 font-semibold text-zinc-300">
                      {movie.release_year || '—'}
                    </span>
                  </div>
                </div>
              </article>
            ))}
      </div>
    </section>
  );
}