import { useState, useEffect } from 'react';
import {
  X,
  Film,
  LogIn,
  UserPlus,
  User,
  Mail,
  Lock,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';

export default function AuthModal({
  mode,
  notice,
  onSwitchMode,
  onAuthSuccess,
  onClose,
}) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useEffect(() => {
    if (!mode) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mode, onClose]);

  if (!mode) return null;

  const isRegister = mode === 'register';

  const handleSubmit = (event) => {
    event.preventDefault();

    const cleanEmail = email.trim().toLowerCase();
    const fallbackName = cleanEmail.split('@')[0] || 'Користувач';
    const displayName = isRegister
      ? username.trim() || fallbackName
      : fallbackName;

    onAuthSuccess({
      name: displayName,
      email: cleanEmail,
      isSuperAdmin: isSuperAdmin || cleanEmail.includes('admin'),
    });

    setUsername('');
    setEmail('');
    setPassword('');
    setIsSuperAdmin(false);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-top">
          <div className="modal-brand">
            <div className="modal-brand-icon">
              <Film size={19} />
            </div>
            <div>
              <h2 className="modal-title">
                {isRegister ? 'Створення акаунту' : 'Вхід у KinoVote'}
              </h2>
              <p className="modal-subtitle">
                {isRegister
                  ? 'Зареєструйтесь, щоб створювати кімнати та голосувати'
                  : 'Увійдіть, щоб повернутися до своїх кіновечорів'}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Закрити вікно"
          >
            <X size={17} />
          </button>
        </div>

        <div className="modal-tabs">
          <span
            className={`modal-tab-slider ${
              isRegister ? 'modal-tab-slider-right' : ''
            }`}
          />

          <button
            type="button"
            className={`modal-tab ${!isRegister ? 'modal-tab-active' : ''}`}
            onClick={() => onSwitchMode('login')}
          >
            <LogIn size={14} />
            <span>Вхід</span>
          </button>

          <button
            type="button"
            className={`modal-tab ${isRegister ? 'modal-tab-active' : ''}`}
            onClick={() => onSwitchMode('register')}
          >
            <UserPlus size={14} />
            <span>Реєстрація</span>
          </button>
        </div>

        {notice && (
          <div className="auth-notice">
            <AlertCircle size={16} className="shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          {isRegister && (
            <div className="form-group">
              <label className="form-label" htmlFor="auth-username">
                Ім’я або нікнейм
              </label>
              <div className="form-input-wrap">
                <User size={16} />
                <input
                  id="auth-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="form-input"
                  placeholder="Наприклад: Крістіна"
                  required
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="auth-email">
              Електронна пошта
            </label>
            <div className="form-input-wrap">
              <Mail size={16} />
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="form-input"
                placeholder="name@example.com"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="auth-password">
              Пароль
            </label>
            <div className="form-input-wrap">
              <Lock size={16} />
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="form-input"
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-zinc-950/70 px-3 py-2 text-xs text-zinc-400 hover:text-zinc-200">
            <input
              type="checkbox"
              checked={isSuperAdmin}
              onChange={(e) => setIsSuperAdmin(e.target.checked)}
              className="accent-rose-600"
            />
            <ShieldCheck size={14} className="text-amber-400" />
            <span>Увійти з правами Суперадміністратора (Django Staff)</span>
          </label>

          <button type="submit" className="form-submit-btn">
            {isRegister ? <UserPlus size={17} /> : <LogIn size={17} />}
            <span>{isRegister ? 'Зареєструватися' : 'Увійти'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}