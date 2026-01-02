
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { User, Trajet, Emergency } from '../types';
import MapView from '../components/MapView';
import { MOCK_COMPLAINTS, MOCK_USERS } from '../constants';

interface DriverViewProps {
  user: User;
  trajets: Trajet[];
  setTrajets: React.Dispatch<React.SetStateAction<Trajet[]>>;
  notify: (msg: string) => void;
  onTriggerEmergency: (e: Emergency) => void;
}

const CAPACITY = 18; 
const ACTIVE_GPS_INTERVAL = 90 * 1000; // 90 secondes
const INACTIVE_GPS_INTERVAL = 60 * 60 * 1000; // 1 heure

const DriverView: React.FC<DriverViewProps> = ({ user, trajets, setTrajets, notify, onTriggerEmergency }) => {
  const [activeTripId, setActiveTripId] = useState<string | null>(null);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [cameraPermissionError, setCameraPermissionError] = useState<string | null>(null);
  const [emergencyText, setEmergencyText] = useState('');
  const [activeSection, setActiveSection] = useState<'MAP' | 'PASSENGERS' | 'COMPLAINTS'>('MAP');
  const [lastScanResult, setLastScanResult] = useState<{ success: boolean; message: string } | null>(null);
  
  // États pour le suivi GPS
  const [lastGpsPing, setLastGpsPing] = useState<Date | null>(null);
  const [isGpsTransmitting, setIsGpsTransmitting] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const myTrajet = trajets.find(t => t.driverId === user.id);
  const scannedPassengerIds = useMemo(() => myTrajet?.scannedToday || [], [myTrajet]);

  const assignedPassengers = useMemo(() => {
    if (!myTrajet) return [];
    return MOCK_USERS.filter(u => myTrajet.passengers.includes(u.id));
  }, [myTrajet]);

  const boardedPassengers = assignedPassengers.filter(p => scannedPassengerIds.includes(p.id));
  const absentPassengers = assignedPassengers.filter(p => !scannedPassengerIds.includes(p.id));
  const remainingSeats = CAPACITY - scannedPassengerIds.length;

  // Filtrage des plaintes anonymes pour ce chauffeur
  const myComplaints = useMemo(() => {
    return MOCK_COMPLAINTS.filter(c => c.driverId === user.id);
  }, [user.id]);

  // --- LOGIQUE GPS AUTOMATIQUE ---
  useEffect(() => {
    const transmitGps = () => {
      if (!myTrajet) return;

      setIsGpsTransmitting(true);
      
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setTrajets(prev => prev.map(t => {
            if (t.id === myTrajet.id) {
              const currentX = t.currentPos?.x || 10;
              const nextX = t.status === 'ACTIVE' ? (currentX + 0.2) % 100 : currentX;
              return { 
                ...t, 
                currentPos: { x: nextX, y: t.currentPos?.y || 50 } 
              };
            }
            return t;
          }));
          
          setLastGpsPing(new Date());
          setTimeout(() => setIsGpsTransmitting(false), 2000); 
        },
        (error) => {
          console.error("Erreur GPS:", error);
          setIsGpsTransmitting(false);
        },
        { enableHighAccuracy: true }
      );
    };

    transmitGps();
    const intervalTime = myTrajet?.status === 'ACTIVE' ? ACTIVE_GPS_INTERVAL : INACTIVE_GPS_INTERVAL;
    const intervalId = setInterval(transmitGps, intervalTime);
    return () => clearInterval(intervalId);
  }, [myTrajet?.status, myTrajet?.id, setTrajets]);

  useEffect(() => {
    if (showScanner) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })
        .then(stream => {
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
          setCameraPermissionError(null);
        })
        .catch(err => {
          console.error("Error accessing camera:", err);
          setCameraPermissionError("Accès caméra refusé ou impossible.");
        });
    } else {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
    }
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, [showScanner]);

  const handleScanAction = (passenger: User) => {
    setTrajets(prev => prev.map(t => {
        if (t.id === myTrajet?.id) {
          const updatedScans = t.scannedToday ? [...new Set([...t.scannedToday, passenger.id])] : [passenger.id];
          return { ...t, scannedToday: updatedScans };
        }
        return t;
    }));
    setLastScanResult({ success: true, message: `Bienvenue, ${passenger.firstName} !` });
    notify(`VALIDÉ : ${passenger.firstName} est à bord.`);
    setTimeout(() => setLastScanResult(null), 3000);
  };

  const handleTriggerEmergency = () => {
    if (!myTrajet) return;
    const emergency: Emergency = {
      id: `em-${Date.now()}`,
      driverId: user.id,
      driverName: `${user.firstName} ${user.lastName}`,
      trajetId: myTrajet.id,
      type: 'BREAKDOWN',
      message: emergencyText || "Indisponibilité ou Panne signalée par le chauffeur.",
      timestamp: Date.now(),
      active: true
    };
    onTriggerEmergency(emergency);
    setShowEmergencyModal(false);
    setEmergencyText('');
    notify("ALERTE ENVOYÉE : Le car est signalé indisponible.");
  };

  const startTrip = () => {
    if (!myTrajet) return;
    setActiveTripId(myTrajet.id);
    setTrajets(prev => prev.map(t => t.id === myTrajet.id ? { 
      ...t, 
      status: 'ACTIVE', 
      isInterrupted: false,
      currentPos: { x: 10, y: 50 },
      broadcastMessage: `🚀 DÉPART : Le chauffeur ${user.firstName} a démarré la course ${t.name}.`,
      broadcastEndTime: Date.now() + 30000 
    } : t));
    notify(`DÉPART : La navette ${myTrajet.name} est en route.`);
  };

  const endTrip = () => {
    if (!myTrajet) return;
    setActiveTripId(null);
    setTrajets(prev => prev.map(t => t.id === myTrajet.id ? { 
      ...t, 
      status: 'COMPLETED', 
      currentPos: t.currentPos, 
      broadcastMessage: undefined,
      broadcastEndTime: undefined
    } : t));
    notify(`ARRIVÉE : Le car est arrivé à destination.`);
  };

  return (
    <div className="relative p-4 md:p-8 max-w-5xl mx-auto space-y-6 pb-24 font-roboto min-h-[calc(100vh-80px)] overflow-hidden">
      <div className="absolute inset-0 pointer-events-none select-none opacity-[0.04] z-0">
        <i className="fas fa-dharmachakra text-[50vh] text-white absolute -left-20 -bottom-20 rotate-45"></i>
        <i className="fas fa-route text-[30vh] text-white absolute right-20 top-20 -rotate-12"></i>
      </div>

      <div className="relative z-10 space-y-6">
        <header className="bg-slate-900/80 backdrop-blur-md p-8 rounded-[40px] shadow-sm border border-slate-800 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-4 text-center md:text-left">
            {activeSection !== 'MAP' && (
              <button 
                onClick={() => setActiveSection('MAP')}
                className="w-10 h-10 bg-slate-800 rounded-full flex items-center justify-center text-white shadow-md border border-slate-700 hover:bg-slate-700 transition-all animate-in slide-in-from-left"
              >
                <i className="fas fa-chevron-left"></i>
              </button>
            )}
            <div className="relative">
              <h2 className="text-3xl font-black text-white tracking-tighter uppercase font-roboto-gras">Chauffeur: <span className="text-[#800020]">{user.firstName}</span></h2>
              <div className="flex items-center gap-2 mt-2">
                <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">{myTrajet?.name || 'Aucun trajet'} {myTrajet?.isInterrupted && <span className="text-red-600 animate-pulse ml-2 font-black">● INDISPONIBLE</span>}</p>
                <div className="flex items-center gap-2 ml-4 bg-slate-950/50 px-3 py-1 rounded-full border border-slate-800">
                   <span className={`w-1.5 h-1.5 rounded-full ${isGpsTransmitting ? 'bg-green-500 animate-ping' : 'bg-green-900'}`}></span>
                   <span className="text-[8px] font-black text-slate-500 uppercase tracking-tighter">
                    GPS {lastGpsPing ? `OK (${lastGpsPing.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})})` : 'Recherche...'}
                   </span>
                </div>
              </div>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="bg-slate-800 px-6 py-4 rounded-3xl border border-slate-700 flex flex-col items-center justify-center min-w-[120px]">
               <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">Places Restantes</span>
               <span className={`text-2xl font-black mt-1 ${remainingSeats <= 3 ? 'text-red-500' : 'text-[#800020]'}`}>{remainingSeats}</span>
            </div>
            <button onClick={() => setShowScanner(true)} className="bg-[#800020] text-white px-8 py-5 rounded-3xl font-black text-[11px] shadow-xl border-b-4 border-red-950 uppercase tracking-widest flex items-center gap-3 active:scale-95 transition-transform hover:bg-[#600018]">
              <i className="fas fa-qrcode text-lg"></i> SCANNER
            </button>
          </div>
        </header>

        <nav className="flex bg-slate-900 p-1.5 rounded-[24px] border border-slate-800">
          {[
            { id: 'MAP', label: 'Trajet' },
            { id: 'PASSENGERS', label: 'Passagers' },
            { id: 'COMPLAINTS', label: 'Plaintes' }
          ].map(s => (
            <button 
              key={s.id} 
              onClick={() => setActiveSection(s.id as any)} 
              className={`flex-1 py-4 rounded-[18px] font-black text-[10px] uppercase tracking-widest transition-all ${activeSection === s.id ? 'bg-[#800020] text-white shadow-lg' : 'text-slate-500 hover:text-white'}`}
            >
              {s.label}
            </button>
          ))}
        </nav>

        {activeSection === 'PASSENGERS' && (
          <div className="grid md:grid-cols-2 gap-8 animate-in fade-in duration-300">
            <div className="bg-slate-900 rounded-[40px] shadow-sm border border-slate-800 overflow-hidden">
              <div className="bg-[#800020] p-6 text-white flex justify-between items-center">
                <h3 className="font-bold uppercase text-[10px] tracking-widest">En attente ({absentPassengers.length})</h3>
              </div>
              <div className="divide-y divide-slate-800 max-h-[400px] overflow-auto">
                {absentPassengers.map(p => (
                  <div key={p.id} className="p-6 flex justify-between items-center hover:bg-slate-800">
                    <div className="font-bold text-slate-200">{p.firstName} {p.lastName}</div>
                    <button onClick={() => handleScanAction(p)} className="text-[9px] font-black text-[#800020] bg-red-900/20 px-4 py-2 rounded-xl uppercase hover:bg-red-900/40">Simulation Scan</button>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-slate-900 rounded-[40px] shadow-sm border border-slate-800 overflow-hidden">
              <div className="bg-slate-800 p-6 text-white flex justify-between items-center">
                <h3 className="font-bold uppercase text-[10px] tracking-widest">À bord ({boardedPassengers.length})</h3>
              </div>
              <div className="divide-y divide-slate-800 max-h-[400px] overflow-auto">
                {boardedPassengers.map(p => (
                  <div key={p.id} className="p-6 flex justify-between items-center bg-green-900/10">
                    <div className="font-bold text-slate-200">{p.firstName} {p.lastName}</div>
                    <i className="fas fa-check-circle text-green-500"></i>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeSection === 'COMPLAINTS' && (
          <div className="bg-slate-900 p-8 rounded-[40px] border border-slate-800 animate-in slide-in-from-bottom duration-500">
             <div className="flex justify-between items-center mb-8">
                <h3 className="text-xl font-black text-white uppercase tracking-tighter">Retour des Passagers (Anonyme)</h3>
                <span className="bg-red-900/20 text-[#800020] px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest">
                   {myComplaints.length} Signalement(s)
                </span>
             </div>

             {myComplaints.length > 0 ? (
               <div className="space-y-4">
                 {myComplaints.map((c) => (
                   <div key={c.id} className="p-6 bg-slate-950/50 rounded-3xl border border-slate-800 hover:border-red-900/50 transition-all flex gap-5 items-start">
                      <div className="w-10 h-10 bg-slate-800 rounded-2xl flex items-center justify-center text-red-600 shadow-lg">
                         <i className="fas fa-comment-dots"></i>
                      </div>
                      <div className="flex-1">
                         <div className="flex justify-between items-center mb-2">
                            <p className="text-[9px] font-black text-[#800020] uppercase tracking-widest">Passager Anonyme</p>
                            <p className="text-[8px] font-bold text-slate-500 uppercase">{c.date}</p>
                         </div>
                         <p className="text-slate-300 text-sm font-medium leading-relaxed italic">"{c.message}"</p>
                      </div>
                   </div>
                 ))}
               </div>
             ) : (
               <div className="py-20 text-center">
                  <div className="w-20 h-20 bg-green-900/10 rounded-full flex items-center justify-center text-green-500 text-3xl mx-auto mb-6">
                     <i className="fas fa-star"></i>
                  </div>
                  <h4 className="text-white font-black uppercase tracking-tighter text-lg">Service Exemplaire</h4>
                  <p className="text-slate-500 font-bold text-[10px] uppercase tracking-widest mt-2">Aucune plainte enregistrée pour le moment.</p>
               </div>
             )}
          </div>
        )}

        {activeSection === 'MAP' && (
          <div className="bg-slate-900 p-6 rounded-[40px] shadow-sm border border-slate-800 relative animate-in fade-in duration-300">
             <div className="absolute top-10 left-10 z-20">
                <h3 className="text-xl font-black text-white drop-shadow-md">NAVIGATION</h3>
                <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest bg-black/50 px-2 py-1 rounded-md backdrop-blur-md inline-block mt-1">
                   {myTrajet?.status === 'ACTIVE' ? 'Mode Guidage Actif' : myTrajet?.status === 'COMPLETED' ? 'Terminus Atteint' : 'En Attente de Départ'}
                </p>
             </div>

             <div className="absolute top-10 right-10 z-20 flex flex-col gap-2">
                <button className="w-12 h-12 bg-slate-900 text-white rounded-2xl shadow-lg border border-slate-700 flex items-center justify-center hover:bg-slate-800 transition-all">
                   <i className="fas fa-crosshairs"></i>
                </button>
             </div>

             <MapView busActive={myTrajet?.status === 'ACTIVE' || myTrajet?.status === 'COMPLETED'} busPosition={myTrajet?.currentPos} />
             
             <div className="mt-8 flex flex-col gap-4">
                {myTrajet?.status === 'INACTIVE' || !myTrajet ? (
                   <>
                     <button onClick={startTrip} className="w-full bg-[#800020] text-white font-black py-6 rounded-3xl text-xl shadow-xl border-b-4 border-red-950 uppercase tracking-widest hover:bg-[#900025] transition-all">
                        DÉMARRER RAMASSAGE
                     </button>
                     <button onClick={() => setShowEmergencyModal(true)} className="w-full bg-red-600 text-white font-black py-5 rounded-2xl text-xs shadow-xl border-b-4 border-red-950 uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-red-700 transition-all">
                        <i className="fas fa-exclamation-triangle"></i> INDISPONIBLE / PANNE
                     </button>
                   </>
                ) : myTrajet.status === 'ACTIVE' ? (
                  <>
                     <button onClick={endTrip} className="w-full bg-green-600 text-white font-black py-6 rounded-3xl text-xl shadow-xl border-b-4 border-green-900 uppercase tracking-widest hover:bg-green-700 transition-all">
                        ARRIVÉE FIN DE TRAJET
                     </button>
                     <button onClick={() => notify("Signalement trafic envoyé")} className="w-full bg-slate-800 text-white font-bold py-5 rounded-2xl text-xs uppercase tracking-widest border border-slate-700 hover:bg-slate-700">
                        <i className="fas fa-comment-alt mr-2"></i> Signaler Trafic
                     </button>
                     <button onClick={() => setShowEmergencyModal(true)} className="w-full bg-red-600 text-white font-black py-5 rounded-2xl text-xs shadow-xl border-b-4 border-red-950 uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-red-700 transition-all">
                        <i className="fas fa-exclamation-triangle"></i> INDISPONIBLE / PANNE
                     </button>
                  </>
                ) : (
                  <>
                     <div className="w-full bg-slate-800/80 p-8 rounded-[32px] border-2 border-green-500/30 text-center animate-in zoom-in">
                        <i className="fas fa-check-circle text-green-500 text-4xl mb-4"></i>
                        <p className="text-white font-black text-lg uppercase tracking-tight">Arrivée Confirmée</p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase mt-2 tracking-widest">Suivi GPS actif pour la supervision</p>
                     </div>
                     <button onClick={() => setShowEmergencyModal(true)} className="w-full bg-red-600 text-white font-black py-5 rounded-2xl text-xs shadow-xl border-b-4 border-red-950 uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-red-700 transition-all">
                        <i className="fas fa-exclamation-triangle"></i> INDISPONIBLE / PANNE
                     </button>
                  </>
                )}
             </div>
          </div>
        )}
      </div>

      {/* MODAL URGENCE / INDISPONIBILITÉ */}
      {showEmergencyModal && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-[300] flex items-center justify-center p-6">
           <div className="bg-slate-900 w-full max-w-lg rounded-[60px] p-12 shadow-2xl animate-in zoom-in border-4 border-red-600/30">
              <div className="text-center mb-8">
                 <div className="w-20 h-20 bg-red-600/20 rounded-full flex items-center justify-center text-red-600 text-4xl mx-auto mb-6 animate-pulse">
                    <i className="fas fa-exclamation-triangle"></i>
                 </div>
                 <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Signaler une Indisponibilité</h3>
                 <p className="text-slate-500 font-bold uppercase text-[9px] tracking-widest mt-2 px-8">Cette action alertera immédiatement les passagers, les superviseurs et l'administration.</p>
              </div>
              <div className="space-y-6">
                 <textarea 
                    value={emergencyText}
                    onChange={(e) => setEmergencyText(e.target.value)}
                    className="w-full h-32 bg-slate-800 text-white rounded-3xl p-6 font-bold text-sm border-none focus:ring-2 focus:ring-red-600/50 resize-none"
                    placeholder="Décrivez brièvement le problème (Panne moteur, indisponibilité chauffeur, etc...)"
                 />
                 <div className="flex gap-4">
                    <button 
                      onClick={() => setShowEmergencyModal(false)}
                      className="flex-1 py-5 font-black text-slate-500 uppercase text-[10px] tracking-widest bg-slate-800 rounded-2xl hover:text-white"
                    >
                      Annuler
                    </button>
                    <button 
                      onClick={handleTriggerEmergency}
                      className="flex-1 bg-red-600 text-white py-5 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl border-b-4 border-red-900 active:scale-95 transition-all"
                    >
                      DÉCLARER L'URGENCE
                    </button>
                 </div>
              </div>
           </div>
        </div>
      )}

      {/* MODAL SCANNER */}
      {showScanner && (
        <div className="fixed inset-0 bg-black z-[200] flex flex-col animate-in slide-in-from-bottom duration-300">
          <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-center z-20 bg-gradient-to-b from-black/80 to-transparent">
             <button onClick={() => setShowScanner(false)} className="w-12 h-12 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center text-white"><i className="fas fa-times text-xl"></i></button>
             <p className="text-white font-black uppercase tracking-widest text-sm">Scanner QR</p>
             <div className="w-12"></div>
          </div>
          <div className="flex-1 relative bg-black flex items-center justify-center">
             {cameraPermissionError ? (
                <div className="text-center p-8">
                   <p className="text-white font-bold">{cameraPermissionError}</p>
                   <button onClick={() => setShowScanner(false)} className="mt-4 bg-slate-800 text-white px-6 py-3 rounded-xl">Fermer</button>
                </div>
             ) : (
                <>
                  <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 w-full h-full object-cover" />
                  <div className="absolute inset-0 z-10 flex items-center justify-center">
                     <div className="w-64 h-64 border-2 border-white/30 rounded-[30px] relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-10 h-10 border-t-4 border-l-4 border-[#800020] rounded-tl-[20px]"></div>
                        <div className="absolute top-0 right-0 w-10 h-10 border-t-4 border-r-4 border-[#800020] rounded-tr-[20px]"></div>
                        <div className="absolute bottom-0 left-0 w-10 h-10 border-b-4 border-l-4 border-[#800020] rounded-bl-[20px]"></div>
                        <div className="absolute bottom-0 right-0 w-10 h-10 border-b-4 border-r-4 border-[#800020] rounded-br-[20px]"></div>
                        <div className="absolute left-2 right-2 h-0.5 bg-red-500 shadow-[0_0_15px_rgba(220,38,38,1)] animate-[scan_2s_ease-in-out_infinite]"></div>
                     </div>
                  </div>
                  <button onClick={() => {
                     const validPassengers = assignedPassengers.filter(p => !scannedPassengerIds.includes(p.id));
                     if (validPassengers.length > 0) {
                        handleScanAction(validPassengers[0]);
                        setShowScanner(false);
                     }
                  }} className="absolute bottom-12 z-20 bg-[#800020] text-white px-8 py-4 rounded-2xl font-black uppercase text-xs tracking-widest animate-bounce">
                    <i className="fas fa-magic mr-2"></i> Simuler Scan
                  </button>
                </>
             )}
          </div>
          <style>{`@keyframes scan { 0% { top: 15%; opacity: 0; } 20% { opacity: 1; } 80% { opacity: 1; } 100% { top: 85%; opacity: 0; } }`}</style>
        </div>
      )}
    </div>
  );
};

export default DriverView;
