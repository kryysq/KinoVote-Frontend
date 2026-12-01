import { Film, User, LogOut, ShieldAlert } from 'lucide-react';

export default function Navbar({
  currentUser,
  onOpenAuth,
  onLogout,
  onGoHome,
  onOpenSuperAdmin,
}) {
  const handleCatalogClick = (event) => {
    event.preventDefault();
    onGoHome();

    setTimeout(() => {
      const catalogSection = document.getElementById('catalog');
      if (catalogSection) {
        catalogSection.scrollIntoView({ behavior: 'smooth' });
      }
    }, 50);
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="navbar-left">
          <a href="#top" className="navbar-brand" onClick={onGoHome}>
            <div className="brand-icon">
              <Film size={20} />
            </div>
            <span className="brand-title">
              Kino<span className="brand-accent">Vote</span>
            </span>
          </a>

          <nav className="navbar-links">
            <a
              href="#catalog"
              className="nav-link"
              onClick={handleCatalogClick}
            >
              Каталог
            </a>
          </nav>
        </div>

        <div className="navbar-actions">
          {currentUser ? (
            <>
              {currentUser.isSuperAdmin && (
                <button
                  type="button"
                  onClick={onOpenSuperAdmin}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-300 transition hover:bg-amber-500/20"
                >
                  <ShieldAlert size={14} />
                  <span>Адмін-панель</span>
                </button>
              )}

              <div className="nav-user-badge">
                <User size={14} className="text-rose-400" />
                <span>{currentUser.name}</span>
              </div>

              <button
                type="button"
                className="nav-logout-btn"
                onClick={onLogout}
              >
                <LogOut size={14} />
                <span>Вийти</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="nav-login-btn"
                onClick={() => onOpenAuth('login')}
              >
                Увійти
              </button>

              <button
                type="button"
                className="nav-register-btn"
                onClick={() => onOpenAuth('register')}
              >
                Реєстрація
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}