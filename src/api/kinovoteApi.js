export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

function getAuthHeaders() {
  const token = localStorage.getItem('kinovote_access_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.detail || `Помилка запиту (${response.status})`);
  }

  return data;
}

// --- Публічні ендпоінти TMDB ---

export async function fetchTrendingMovies() {
  const data = await apiRequest('/tmdb/trending/');
  return data.results || [];
}

export async function searchTMDBMovies(query) {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const data = await apiRequest(
    `/tmdb/search/?q=${encodeURIComponent(trimmed)}`
  );
  return data.results || [];
}

export async function fetchTMDBRecommendations(excludeTmdbIds = []) {
  const cleanIds = excludeTmdbIds.filter(Boolean);
  const query = cleanIds.length
    ? `?exclude_ids=${encodeURIComponent(cleanIds.join(','))}`
    : '';
  const data = await apiRequest(`/tmdb/recommendations/${query}`);
  return data.results || [];
}

// --- Авторизовані ендпоінти пулу кімнати, голосування та переглянутого ---

export function fetchRoomMovies(roomId) {
  return apiRequest(`/rooms/${roomId}/movies/`);
}

export function addMovieToRoomPool(roomId, tmdbId) {
  return apiRequest(`/rooms/${roomId}/movies/`, {
    method: 'POST',
    body: JSON.stringify({ tmdb_id: tmdbId }),
  });
}

export function removeMovieFromRoomPool(roomId, poolId) {
  return apiRequest(`/rooms/${roomId}/movies/${poolId}/`, {
    method: 'DELETE',
  });
}

export function voteForRoomMovie(roomId, poolId, score) {
  return apiRequest(`/rooms/${roomId}/movies/${poolId}/vote/`, {
    method: 'POST',
    body: JSON.stringify({ score }),
  });
}

export function markRoomMovieWatched(roomId, poolId) {
  return apiRequest(`/rooms/${roomId}/movies/${poolId}/watch/`, {
    method: 'POST',
  });
}

export function fetchRoomWatchedMovies(roomId) {
  return apiRequest(`/rooms/${roomId}/watched/`);
}

export async function fetchRoomRecommendations(roomId) {
  const data = await apiRequest(`/rooms/${roomId}/recommendations/`);
  return data.results || [];
}