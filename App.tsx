
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { UserRole, User, Trajet, Emergency, Complaint } from './types';
import { MOCK_USERS, MOCK_TRAJETS, MOCK_COMPLAINTS } from './constants';
import LoginView from './views/LoginView';
import PassengerView from './views/PassengerView';
import DriverView from './views/DriverView';
import AdminView from './views/AdminView';
import SupervisorView from './views/SupervisorView';
import TermsAcceptanceView from './views/TermsAcceptanceView';
import GPSPermissionView from './views/GPSPermissionView';

const NOTIFICATION_DURATION = 8000;

interface AppNotification { id: string; message: string; type?: 'ALERT' | 'INFO'; }
interface GlobalBroadcast { message: string; senderName: string; timestamp: number; id: string; }
interface SupervisionLog { id: string; action: string; author: string; timestamp: number; }

const isMobileDevice = () => {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
};

const SplashScreen = () => (
  <div className="fixed inset-0 z-[9999] bg-[#020617] flex flex-col items-center justify-center overflow-hidden">
     <div className="absolute inset-0 z-0 opacity-40">
        <img src="https://images.unsplash.com/photo-1570125909232-eb263c188f7e?q=80&w=2071&auto=format&fit=crop" alt="Transjob" className="w-full h-full object-cover animate-[slow-zoom_10s_linear_infinite]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-[#020617]/90 to-[#020617]/30"></div>
     </div>
     <div className="relative z-10 flex flex-col items-center animate-in fade-in zoom-in duration-1000">
        <div className="w-32 h-32 bg-[#800020] rounded-[2.5rem] flex items-center justify-center text-white text-5xl font-black shadow-[0_0_60px_rgba(128,0,32,0.6)] mb-8 transform -rotate-6 border-4 border-slate-800">TJ</div>
        <h1 className="text-6xl font-black text-white tracking-tighter mb-4">TRANSJOB</h1>
        <p className="text-slate-300 font-bold uppercase tracking-[0.6em] text-xs mb-12">Voyagez Mieux • Travaillez Mieux</p>
        <div className="w-64 h-1 bg-slate-800 rounded-full overflow-hidden relative shadow-lg">
           <div className="absolute left-0 top-0 h-full bg-[#800020] animate-[loading_5s_ease-out_forwards]"></div>
        </div>
     </div>
     <style>{`@keyframes slow-zoom { 0% { transform: scale(1); } 100% { transform: scale(1.1); } } @keyframes loading { 0% { width: 0%; } 100% { width: 100%; } }`}</style>
  </div>
);

const App: React.FC = () => {
  const [showSplash, setShowSplash] = useState(true);
  const [termsAccepted, setTermsAccepted] = useState<boolean>(() => localStorage.getItem('tj_terms_accepted') === 'true');
  const [gpsAuthorized, setGpsAuthorized] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsError, setGpsError] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>(MOCK_USERS);
  const [allTrajets, setAllTrajets] = useState<Trajet[]>(MOCK_TRAJETS.map(t => ({...t, scannedToday: [], isInterrupted: false, currentPos: { x: 10, y: 50 }})));
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [emergencies, setEmergencies] = useState<Emergency[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>(MOCK_COMPLAINTS);
  const [globalBroadcast, setGlobalBroadcast] = useState<GlobalBroadcast | null>(null);
  const [supervisionLogs, setSupervisionLogs] = useState<SupervisionLog[]>([
    { id: 'l1', action: 'Validation du chauffeur Koffi Antoine', author: 'Responsable Logistique', timestamp: Date.now() - 3600000 },
    { id: 'l2', action: 'Modification tarif ligne Yopougon', author: 'Responsable Logistique', timestamp: Date.now() - 86400000 }
  ]);

  const isMobile = useMemo(() => isMobileDevice(), []);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 5000);
    return () => clearTimeout(timer);
  }, []);

  const addNotification = useCallback((message: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setNotifications(prev => [...prev, { id, message }]);
    setTimeout(() => setNotifications(prev => prev.filter(n => n.id !== id)), NOTIFICATION_DURATION);
  }, []);

  const triggerEmergency = useCallback((emergency: Emergency) => {
    setEmergencies(prev => [emergency, ...prev]);
    setAllTrajets(prev => prev.map(t => {
      if (t.id === emergency.trajetId || t.driverId === emergency.driverId) {
        return { ...t, isInterrupted: true };
      }
      return t;
    }));
    addNotification(`ALERTE CRITIQUE: ${emergency.driverName} signale une indisponibilité.`);
  }, [addNotification]);

  const sendPushNotification = useCallback((message: string, targetTrajetId?: string) => {
    if (targetTrajetId === 'ALL' || !targetTrajetId) {
      setGlobalBroadcast({ message, senderName: currentUser?.firstName || 'Admin', timestamp: Date.now(), id: Math.random().toString(36).substring(2, 9) });
    } else {
      setAllTrajets(prev => prev.map(t => t.id === targetTrajetId ? { ...t, broadcastMessage: message, broadcastEndTime: Date.now() + 5 * 60000 } : t));
    }
  }, [currentUser]);

  if (showSplash) return <SplashScreen />;
  if (!termsAccepted) return <TermsAcceptanceView onAccept={() => setTermsAccepted(true)} onDecline={() => { setTermsAccepted(false); window.location.reload(); }} />;
  if (isMobile && !gpsAuthorized) return <GPSPermissionView onAuthorized={(pos) => setGpsAuthorized(pos)} onDenied={() => { alert("GPS obligatoire sur mobile."); window.location.reload(); }} />;
  if (!currentUser) return <LoginView onLogin={(phone, role) => {
    const user = allUsers.find(u => u.phone === phone && u.role === role);
    if (user) {
      if (user.status === 'SUSPENDED') return alert("Compte suspendu.");
      localStorage.setItem('tj_terms_accepted', 'true');
      setTermsAccepted(true);
      setCurrentUser(user);
    } else alert("Identifiants incorrects.");
  }} />;

  const liveUser = allUsers.find(u => u.id === currentUser.id) || currentUser;

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100 flex flex-col relative">
      <div className="fixed top-24 right-6 z-[2000] flex flex-col gap-3 w-80 pointer-events-none">
        {notifications.map(n => (
          <div key={n.id} className="bg-slate-900/95 border-l-4 border-[#800020] p-4 rounded-xl shadow-2xl animate-in slide-in-from-right duration-300 pointer-events-auto backdrop-blur-md">
             <p className="text-[10px] font-black text-[#800020] uppercase tracking-widest mb-1">Système TJ</p>
             <p className="text-xs font-bold text-white">{n.message}</p>
          </div>
        ))}
      </div>

      <nav className="bg-slate-900/80 backdrop-blur-md border-b border-slate-800 px-6 py-4 flex justify-between items-center sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#800020] rounded-xl flex items-center justify-center text-white font-black text-xl shadow-lg transform -rotate-3">TJ</div>
          <div>
            <span className="font-black text-xl text-white tracking-[0.15em] block leading-none">TRANSJOB</span>
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Mobilité Entreprise</span>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <button onClick={() => setCurrentUser(null)} className="w-10 h-10 rounded-xl bg-slate-800 text-slate-400 hover:text-[#800020] flex items-center justify-center transition-all"><i className="fas fa-power-off"></i></button>
        </div>
      </nav>

      <main className="flex-1 overflow-auto">
        {liveUser.role === UserRole.PASSAGER && <PassengerView user={liveUser} trajets={allTrajets} users={allUsers} />}
        {liveUser.role === UserRole.CHAUFFEUR && <DriverView user={liveUser} trajets={allTrajets} setTrajets={setAllTrajets} notify={addNotification} onTriggerEmergency={triggerEmergency} />}
        {liveUser.role === UserRole.ADMINISTRATEUR && (
          <AdminView 
            user={liveUser} 
            trajets={allTrajets} 
            setTrajets={setAllTrajets} 
            users={allUsers} 
            setUsers={setAllUsers} 
            sendBroadcast={sendPushNotification}
            complaints={complaints}
            emergencies={emergencies}
            supervisionLogs={supervisionLogs}
          />
        )}
        {liveUser.role === UserRole.SUPERVISEUR && <SupervisorView user={liveUser} trajets={allTrajets} setTrajets={setAllTrajets} users={allUsers} setUsers={setAllUsers} sendBroadcast={sendPushNotification} />}
      </main>
    </div>
  );
};

export default App;
