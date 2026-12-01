import { useState } from 'react';
import Navbar from './components/Navbar';
import HeroBanner from './components/HeroBanner';
import MovieShowcase from './components/MovieShowcase';
import RoomsDashboard from './components/RoomsDashboard';
import RoomWorkspace from './components/RoomWorkspace';
import AuthModal from './components/AuthModal';
import SuperAdminPanel from './components/SuperAdminPanel';

const INITIAL_ROOMS = [
  {
    id: 'room-1',
    name: 'П’ятничний кіновечір',
    code: 'KINO-7X2A',
    hostEmail: 'kristina@kinovote.ua',
    isVotingActive: true,
    participants: [
      { name: 'Крістіна', email: 'kristina@kinovote.ua', isHost: true },
      { name: 'Богдан', email: 'bohdan@kinovote.ua', isHost: false },
      { name: 'Олена', email: 'olena@kinovote.ua', isHost: false },
    ],
    movies: [
      {
        id: 1,
        title: 'Дюна: Частина друга',
        year: 2024,
        genre: 'Фантастика, Пригоди',
        ratings: { 'bohdan@kinovote.ua': 5, 'olena@kinovote.ua': 4 },
        watched: false,
      },
      {
        id: 2,
        title: 'Оппенгеймер',
        year: 2023,
        genre: 'Біографія, Драма',
        ratings: { 'bohdan@kinovote.ua': 4, 'olena@kinovote.ua': 5 },
        watched: false,
      },
      {
        id: 3,
        title: 'Інтерстеллар',
        year: 2014,
        genre: 'Фантастика, Драма',
        ratings: { 'bohdan@kinovote.ua': 5, 'olena@kinovote.ua': 5 },
        watched: true,
      },
    ],
  },
];

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [authMode, setAuthMode] = useState(null);
  const [authNotice, setAuthNotice] = useState('');
  const [roomModalMode, setRoomModalMode] = useState(null);
  const [rooms, setRooms] = useState(INITIAL_ROOMS);
  const [activeRoomId, setActiveRoomId] = useState(null);
  const [isSuperAdminOpen, setIsSuperAdminOpen] = useState(false);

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
    setRoomModalMode(mode);
  };

  const handleAuthSuccess = (userData) => {
    setCurrentUser(userData);
    setAuthMode(null);
    setAuthNotice('');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setActiveRoomId(null);
    setRoomModalMode(null);
    setIsSuperAdminOpen(false);
  };

  const handleCreateRoom = (roomName) => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suffix = '';
    for (let i = 0; i < 4; i += 1) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }

    const newRoom = {
      id: `room-${Date.now()}`,
      name: roomName,
      code: `KINO-${suffix}`,
      hostEmail: currentUser.email,
      isVotingActive: true,
      participants: [
        { name: currentUser.name, email: currentUser.email, isHost: true },
      ],
      movies: [],
    };

    setRooms((prev) => [newRoom, ...prev]);
    setRoomModalMode(null);
    setActiveRoomId(newRoom.id);
  };

  const handleJoinRoom = (code) => {
    const normalized = code.trim().toUpperCase();
    const existing = rooms.find((r) => r.code === normalized);

    if (existing) {
      const alreadyInRoom = existing.participants.some(
        (p) => p.email === currentUser.email
      );

      if (!alreadyInRoom) {
        setRooms((prev) =>
          prev.map((r) =>
            r.id === existing.id
              ? {
                  ...r,
                  participants: [
                    ...r.participants,
                    {
                      name: currentUser.name,
                      email: currentUser.email,
                      isHost: false,
                    },
                  ],
                }
              : r
          )
        );
      }

      setRoomModalMode(null);
      setActiveRoomId(existing.id);
      return;
    }

    const joinedRoom = {
      id: `room-${Date.now()}`,
      name: `Кімната ${normalized}`,
      code: normalized,
      hostEmail: 'host@kinovote.ua',
      isVotingActive: true,
      participants: [
        { name: 'Богдан', email: 'host@kinovote.ua', isHost: true },
        { name: currentUser.name, email: currentUser.email, isHost: false },
      ],
      movies: [
        {
          id: 101,
          title: 'Початок (Inception)',
          year: 2010,
          genre: 'Фантастика, Трилер',
          ratings: { 'host@kinovote.ua': 5 },
          watched: false,
        },
      ],
    };

    setRooms((prev) => [joinedRoom, ...prev]);
    setRoomModalMode(null);
    setActiveRoomId(joinedRoom.id);
  };

  const handleUpdateRoom = (updatedRoom) => {
    setRooms((prev) =>
      prev.map((r) => (r.id === updatedRoom.id ? updatedRoom : r))
    );
  };

  const handleDeleteRoom = (roomId) => {
    setRooms((prev) => prev.filter((r) => r.id !== roomId));
    if (activeRoomId === roomId) {
      setActiveRoomId(null);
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
              onOpenAuth={handleOpenAuth}
              onOpenRoomModal={handleOpenRoomModal}
              onCloseRoomModal={() => setRoomModalMode(null)}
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