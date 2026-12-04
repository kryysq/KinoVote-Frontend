export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

const ACCESS_TOKEN_KEY = 'kinovote_access_token';
const REFRESH_TOKEN_KEY = 'kinovote_refresh_token';

function getAuthHeaders() {
  const token = localStorage.getItem(ACCESS_TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// --- Форматування помилок DRF українською мовою ---

// Зрозумілі назви полів, які повертає бекенд у помилках валідації
const FIELD_LABELS = {
  username: "Ім'я користувача",
  email: 'Електронна пошта',
  password: 'Пароль',
  password2: 'Підтвердження пароля',
  name: 'Назва кімнати',
  code: 'Код кімнати',
  isVotingActive: 'Статус голосування',
  status: 'Статус кімнати',
  tmdb_id: 'Фільм',
  score: 'Оцінка',
};

// Переклад типових англомовних повідомлень Django / DRF / SimpleJWT
const MESSAGE_TRANSLATIONS = [
  [
    /no active account found/i,
    'Невірний email (логін) або пароль.',
  ],
  [
    /token not valid|token is invalid|token is expired/i,
    'Сесія завершилась. Увійдіть в акаунт повторно.',
  ],
  [
    /authentication credentials were not provided/i,
    'Потрібна авторизація. Увійдіть в акаунт.',
  ],
  [
    /do not have permission/i,
    'У вас немає прав для виконання цієї дії.',
  ],
  [/this field is required/i, "Це поле обов'язкове."],
  [/may not be blank/i, 'Поле не може бути порожнім.'],
  [/may not be null/i, 'Поле не може бути порожнім.'],
  [
    /user with (that|this) username already exists/i,
    'Користувач із таким іменем уже існує.',
  ],
  [
    /user with (that|this) email already exists/i,
    'Користувач із такою електронною поштою вже існує.',
  ],
  [/passwords do not match/i, 'Паролі не збігаються.'],
  [/valid email address/i, 'Введіть коректну електронну адресу.'],
  [/valid username/i, "Ім'я може містити лише літери, цифри та символи @ . + - _"],
  [/password is too common/i, 'Пароль занадто простий і поширений.'],
  [/password is entirely numeric/i, 'Пароль не може складатися лише з цифр.'],
  [/password is too similar/i, 'Пароль занадто схожий на ваші особисті дані.'],
  [/not found|no .* matches the given query/i, 'Запитаний ресурс не знайдено.'],
];

function translateMessage(message) {
  const text = String(message).trim();

  // Окремий випадок: короткий пароль з мінімальною довжиною
  const shortPassword = text.match(/too short.*?at least (\d+)/i);
  if (shortPassword) {
    return `Пароль занадто короткий: мінімум ${shortPassword[1]} символів.`;
  }

  const match = MESSAGE_TRANSLATIONS.find(([pattern]) => pattern.test(text));
  return match ? match[1] : text;
}

// Розгортає значення помилки (рядок, масив або вкладений об'єкт) у список рядків
function flattenErrorMessages(value) {
  if (value == null) return [];
  if (Array.isArray(value)) return value.flatMap(flattenErrorMessages);
  if (typeof value === 'object') {
    return Object.values(value).flatMap(flattenErrorMessages);
  }
  return [translateMessage(value)];
}

function formatApiError(data, status) {
  if (typeof data === 'string' && data.trim()) {
    return translateMessage(data);
  }

  if (Array.isArray(data) && data.length) {
    return flattenErrorMessages(data).join(' ');
  }

  if (data && typeof data === 'object') {
    if (data.detail) {
      return translateMessage(data.detail);
    }

    // Словник помилок валідації полів: { email: [...], password: [...] }
    const lines = Object.entries(data)
      .map(([field, value]) => {
        const messages = flattenErrorMessages(value).join(' ');
        if (!messages) return '';
        const isGeneral =
          field === 'non_field_errors' || field === '__all__';
        const label = FIELD_LABELS[field] || field;
        return isGeneral ? messages : `${label}: ${messages}`;
      })
      .filter(Boolean);

    if (lines.length) return lines.join('\n');
  }

  if (status === 401) return 'Потрібна авторизація. Увійдіть в акаунт.';
  if (status === 403) return 'У вас немає прав для виконання цієї дії.';
  if (status === 404) return 'Запитаний ресурс не знайдено.';
  if (status >= 500) return 'Помилка сервера. Спробуйте пізніше.';
  return `Помилка запиту (${status})`;
}

async function apiRequest(endpoint, options = {}) {
  // auth: false — не додавати JWT (вхід / реєстрація), щоб протермінований
  // токен у localStorage не спричиняв помилку 401 на публічних ендпоінтах
  const { auth = true, headers = {}, ...fetchOptions } = options;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...fetchOptions,
      headers: {
        'Content-Type': 'application/json',
        ...(auth ? getAuthHeaders() : {}),
        ...headers,
      },
    });
  } catch {
    throw new Error(
      "Не вдалося з'єднатися із сервером. Перевірте, чи запущено бекенд."
    );
  }

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(formatApiError(data, response.status));
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

// --- Авторизація та профіль користувача ---

export function fetchCurrentUser() {
  return apiRequest('/auth/me/');
}

export async function loginUser({ email, password }) {
  // Бекенд приймає як email, так і username у полі username
  const data = await apiRequest('/token/', {
    method: 'POST',
    auth: false,
    body: JSON.stringify({ username: email.trim(), password }),
  });

  localStorage.setItem(ACCESS_TOKEN_KEY, data.access);
  localStorage.setItem(REFRESH_TOKEN_KEY, data.refresh);

  return fetchCurrentUser();
}

export async function registerUser({ username, email, password }) {
  await apiRequest('/auth/register/', {
    method: 'POST',
    auth: false,
    body: JSON.stringify({
      username: username.trim(),
      email: email.trim().toLowerCase(),
      password,
      password2: password,
    }),
  });

  // Одразу входимо, щоб користувач отримав JWT-токен без повторного вводу
  return loginUser({ email: username.trim(), password });
}

export function logoutUser() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

// --- Керування кімнатами ---

export function fetchUserRooms(includeAll = false) {
  return apiRequest(`/rooms/${includeAll ? '?all=true' : ''}`);
}

export function createRoomOnServer(name) {
  return apiRequest('/rooms/', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
}

export function joinRoomByCodeOnServer(code) {
  return apiRequest('/rooms/join/', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export function updateRoomStatusOnServer(roomId, isVotingActive) {
  return apiRequest(`/rooms/${roomId}/`, {
    method: 'PATCH',
    body: JSON.stringify({ isVotingActive }),
  });
}

export function deleteRoomOnServer(roomId) {
  return apiRequest(`/rooms/${roomId}/`, {
    method: 'DELETE',
  });
}

export function removeRoomParticipantOnServer(roomId, userId) {
  return apiRequest(`/rooms/${roomId}/participants/${userId}/`, {
    method: 'DELETE',
  });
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