import { useState, useEffect, useCallback } from 'react';
import { AlertCircle } from 'lucide-react';
import Navbar from './components/Navbar';
import HeroBanner from './components/HeroBanner';
import MovieShowcase from './components/MovieShowcase';
import RoomsDashboard from './components/RoomsDashboard';
import RoomWorkspace from './components/RoomWorkspace';
import AuthModal from './components/AuthModal';
import SuperAdminPanel from './components/SuperAdminPanel';
import {
  fetchCurrentUser,
  logoutUser,
  fetchUserRooms,
  createRoomOnServer,
  joinRoomByCodeOnServer,
  updateRoomStatusOnServer,
  deleteRoomOnServer,
} from './api/kinovoteApi';

// Гарантуємо наявність масивів, з якими працюють компоненти кімнат
function normalizeRoom(room) {
  return {
    ...room,
    participants: Array.isArray(room.participants) ? room.participants : [],
    movies: Array.isArray(room.movies) ? room.movies : [],
  };
}

// Додає кімнату на початок списку або замінює наявну з тим самим id
function upsertRoom(list, room) {
  return [room, ...list.filter((r) => r.id !== room.id)];
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [authMode, setAuthMode] = useState(null);
  const [authNotice, setAuthNotice] = useState('');
  const [roomModalMode, setRoomModalMode] = useState(null);
  const [roomModalError, setRoomModalError] = useState('');
  const [rooms, setRooms] = useState([]);
  const [activeRoomId, setActiveRoomId] = useState(null);
  const [isSuperAdminOpen, setIsSuperAdminOpen] = useState(false);
  const [appError, setAppError] = useState('');

  const loadUserRooms = useCallback(async (includeAll) => {
    try {
      const serverRooms = await fetchUserRooms(includeAll);
      setRooms((serverRooms || []).map(normalizeRoom));
    } catch (err) {
      setAppError(`Не вдалося завантажити кімнати: ${err.message}`);
    }
  }, []);

  // Відновлення сесії за збереженим JWT-токеном під час завантаження сторінки
  useEffect(() => {
    if (!localStorage.getItem('kinovote_access_token')) return;

    let isMounted = true;

    fetchCurrentUser()
      .then((user) => {
        if (!isMounted) return;
        setCurrentUser(user);
        loadUserRooms(user.isSuperAdmin);
      })
      .catch((err) => {
        if (!isMounted) return;
        if (err.status === 401) {
          // Токен протермінований або недійсний — завершуємо сесію
          logoutUser();
          return;
        }
        setAppError(`Не вдалося відновити сесію: ${err.message}`);
      });

    return () => {
      isMounted = false;
    };
  }, [loadUserRooms]);

  const handleOpenAuth = (mode) => {
    setAuthNotice('');
    setAuthMode(mode);
  };

  const handleOpenRoomModal = (mode) => {
    if (!currentUser) {
      setAuthNotice(
        mode === 'create'
          ? 'Увійдіть або зареєструйтесь, щоб створити приватну кімнату.'
          : 'Увійдіть або зареєструйтесь, щоб приєднатися за кодом.'
      );
      setAuthMode('login');
      return;
    }
    setRoomModalError('');
    setRoomModalMode(mode);
  };

  const handleCloseRoomModal = useCallback(() => {
    setRoomModalError('');
    setRoomModalMode(null);
  }, []);

  const handleAuthSuccess = (userData) => {
    setCurrentUser(userData);
    setAuthMode(null);
    setAuthNotice('');
    setAppError('');
    loadUserRooms(userData.isSuperAdmin);
  };

  const handleLogout = () => {
    logoutUser();
    setCurrentUser(null);
    setRooms([]);
    setActiveRoomId(null);
    setRoomModalMode(null);
    setRoomModalError('');
    setIsSuperAdminOpen(false);
    setAppError('');
  };

  const handleCreateRoom = async (roomName) => {
    setRoomModalError('');

    try {
      const createdRoom = normalizeRoom(await createRoomOnServer(roomName));
      setRooms((prev) => upsertRoom(prev, createdRoom));
      setRoomModalMode(null);
      setActiveRoomId(createdRoom.id);
      return true;
    } catch (err) {
      setRoomModalError(`Не вдалося створити кімнату: ${err.message}`);
      return false;
    }
  };

  const handleJoinRoom = async (code) => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return false;

    setRoomModalError('');

    try {
      const joinedRoom = normalizeRoom(
        await joinRoomByCodeOnServer(normalized)
      );
      setRooms((prev) => upsertRoom(prev, joinedRoom));
      setRoomModalMode(null);
      setActiveRoomId(joinedRoom.id);
      return true;
    } catch (err) {
      setRoomModalError(`Не вдалося приєднатися: ${err.message}`);
      return false;
    }
  };

  const handleUpdateRoom = async (updatedRoom) => {
    const previousRoom = rooms.find((r) => r.id === updatedRoom.id);

    setRooms((prev) =>
      prev.map((r) => (r.id === updatedRoom.id ? updatedRoom : r))
    );

    const isStatusChanged =
      previousRoom &&
      previousRoom.isVotingActive !== updatedRoom.isVotingActive;

    if (!isStatusChanged || typeof updatedRoom.id !== 'number') return;

    // Синхронізуємо статус голосування з сервером (оптимістичне оновлення)
    try {
      const serverRoom = await updateRoomStatusOnServer(
        updatedRoom.id,
        updatedRoom.isVotingActive
      );
      setRooms((prev) =>
        prev.map((r) =>
          r.id === updatedRoom.id
            ? { ...r, isVotingActive: serverRoom.isVotingActive }
            : r
        )
      );
    } catch (err) {
      // Відкат локального стану, якщо сервер відхилив зміну
      setRooms((prev) =>
        prev.map((r) =>
          r.id === updatedRoom.id
            ? { ...r, isVotingActive: previousRoom.isVotingActive }
            : r
        )
      );
      setAppError(`Не вдалося змінити статус голосування: ${err.message}`);
    }
  };

  const handleDeleteRoom = async (roomId) => {
    try {
      if (typeof roomId === 'number') {
        await deleteRoomOnServer(roomId);
      }
      setRooms((prev) => prev.filter((r) => r.id !== roomId));
      if (activeRoomId === roomId) {
        setActiveRoomId(null);
      }
    } catch (err) {
      setAppError(`Не вдалося видалити кімнату: ${err.message}`);
    }
  };

  const activeRoom = rooms.find((r) => r.id === activeRoomId) || null;
  const userRooms = currentUser
    ? rooms.filter(
        (r) =>
          r.hostEmail === currentUser.email ||
          r.participants.some((p) => p.email === currentUser.email)
      )
    : [];

  return (
    <div id="top" className="app-shell">
      <Navbar
        currentUser={currentUser}
        onOpenAuth={handleOpenAuth}
        onLogout={handleLogout}
        onGoHome={() => setActiveRoomId(null)}
        onOpenSuperAdmin={() => setIsSuperAdminOpen(true)}
      />

      <main>
        {appError && (
          <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6 lg:px-8">
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200"
            >
              <div className="flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-rose-400" />
                <span className="whitespace-pre-line">{appError}</span>
              </div>
              <button
                type="button"
                onClick={() => setAppError('')}
                className="text-xs font-bold text-rose-300 hover:text-white"
              >
                Закрити
              </button>
            </div>
          </div>
        )}

        {activeRoom && currentUser ? (
          <RoomWorkspace
            room={activeRoom}
            currentUser={currentUser}
            onUpdateRoom={handleUpdateRoom}
            onBack={() => setActiveRoomId(null)}
          />
        ) : (
          <>
            <HeroBanner onOpenRoomModal={handleOpenRoomModal} />
            <RoomsDashboard
              currentUser={currentUser}
              rooms={userRooms}
              roomModalMode={roomModalMode}
              roomModalError={roomModalError}
              onOpenAuth={handleOpenAuth}
              onOpenRoomModal={handleOpenRoomModal}
              onCloseRoomModal={handleCloseRoomModal}
              onCreateRoom={handleCreateRoom}
              onJoinRoom={handleJoinRoom}
              onSelectRoom={(roomId) => setActiveRoomId(roomId)}
            />
            <MovieShowcase />
          </>
        )}
      </main>

      <AuthModal
        mode={authMode}
        notice={authNotice}
        onSwitchMode={setAuthMode}
        onAuthSuccess={handleAuthSuccess}
        onClose={() => {
          setAuthMode(null);
          setAuthNotice('');
        }}
      />

      <SuperAdminPanel
        isOpen={isSuperAdminOpen}
        rooms={rooms}
        onDeleteRoom={handleDeleteRoom}
        onClose={() => setIsSuperAdminOpen(false)}
      />
    </div>
  );
}
