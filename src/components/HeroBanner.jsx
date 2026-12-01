import { Sparkles, PlusCircle, KeyRound } from 'lucide-react';

export default function HeroBanner({ onOpenRoomModal }) {
  return (
    <section className="hero-section">
      <div className="hero-inner">
        <div className="hero-badge">
          <Sparkles size={14} />
          <span>Спільний вибір фільмів у реальному часі</span>
        </div>

        <h1 className="hero-title">
          Обирайте кіно на вечір{' '}
          <span className="hero-title-accent">разом із друзями</span>
        </h1>

        <p className="hero-subtitle">
          Створюйте приватну кімнату, додавайте улюблені фільми з каталогу та
          голосуйте за найкращий варіант без довгих суперечок у чатах.
        </p>

        <div className="hero-actions">
          <button
            type="button"
            className="hero-primary-btn"
            onClick={() => onOpenRoomModal('create')}
          >
            <PlusCircle size={18} />
            <span>Створити кімнату</span>
          </button>

          <button
            type="button"
            className="hero-secondary-btn"
            onClick={() => onOpenRoomModal('join')}
          >
            <KeyRound size={18} />
            <span>Увійти за кодом</span>
          </button>
        </div>
      </div>
    </section>
  );
}