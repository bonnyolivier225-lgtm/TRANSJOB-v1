
import React, { useState, useMemo, useEffect } from 'react';
import { User, Trajet } from '../types';
import MapView from '../components/MapView';
import { GoogleGenAI } from "@google/genai";

interface PassengerViewProps {
  user: User;
  trajets: Trajet[];
  users: User[];
}

const PassengerView: React.FC<PassengerViewProps> = ({ user, trajets, users }) => {
  const [showQR, setShowQR] = useState(false);
  const [showAiStudio, setShowAiStudio] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [editedImage, setEditedImage] = useState<string | null>(null);
  const [showBroadcast, setShowBroadcast] = useState(false);

  const myTrajet = trajets.find(t => t.passengers.includes(user.id));
  const myDriver = useMemo(() => {
    if (!myTrajet || !myTrajet.driverId) return null;
    return users.find(u => u.id === myTrajet.driverId);
  }, [myTrajet, users]);

  const isTripActive = myTrajet?.status === 'ACTIVE';
  const isSuspended = user.status === 'SUSPENDED';
  const isBroken = myTrajet?.isInterrupted;

  // Gestion de l'affichage du message temporaire (Broadcast)
  useEffect(() => {
    if (myTrajet?.broadcastMessage && myTrajet.broadcastEndTime) {
      const now = Date.now();
      if (now < myTrajet.broadcastEndTime) {
        setShowBroadcast(true);
        const timeLeft = myTrajet.broadcastEndTime - now;
        const timer = setTimeout(() => setShowBroadcast(false), timeLeft);
        return () => clearTimeout(timer);
      } else {
        setShowBroadcast(false);
      }
    } else {
      setShowBroadcast(false);
    }
  }, [myTrajet?.broadcastMessage, myTrajet?.broadcastEndTime]);


  // Calcul d'ETA simulé
  const passengerPos = { x: 70, y: 50 };
  const eta = useMemo(() => {
    if (!isTripActive || isBroken || !myTrajet?.currentPos) return null;
    const dx = passengerPos.x - myTrajet.currentPos.x;
    const dy = passengerPos.y - myTrajet.currentPos.y;
    const distance = Math.sqrt(dx*dx + dy*dy);
    
    if (myTrajet.currentPos.x > passengerPos.x) return 0; // Déjà passé

    // Facteur arbitraire pour convertir la distance map en minutes
    const minutes = Math.ceil(distance / 2);
    return minutes;
  }, [isTripActive, isBroken, myTrajet?.currentPos]);

  const handleEditImage = async () => {
    if (!prompt.trim()) return;
    setIsProcessing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const base64Data = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg=="; 
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            { inlineData: { data: base64Data, mimeType: 'image/png' } },
            { text: `Édite cette photo de profil pour un passager de transport d'entreprise : ${prompt}. Rends le résultat professionnel et élégant.` }
          ]
        }
      });

      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          setEditedImage(`data:image/png;base64,${part.inlineData.data}`);
          break;
        }
      }
    } catch (err) {
      console.error("Erreur IA:", err);
      alert("La génération d'image a échoué. Vérifiez votre clé API.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="relative p-4 md:p-10 max-w-5xl mx-auto space-y-8 font-roboto min-h-[calc(100vh-80px)] overflow-hidden">
      <style>{`
        @keyframes marquee {
          0% { transform: translateX(100%); }
          100% { transform: translateX(-100%); }
        }
        .animate-marquee {
          animation: marquee 15s linear infinite;
        }
      `}</style>

      {/* BANNIÈRE DE NOTIFICATION PUSH DÉFILANTE */}
      {showBroadcast && myTrajet?.broadcastMessage && (
        <div className="fixed top-20 left-0 w-full bg-slate-900 border-y-2 border-[#800020] z-[100] py-3 shadow-[0_10px_40px_rgba(0,0,0,0.5)] overflow-hidden pointer-events-none">
           <div className="animate-marquee whitespace-nowrap">
              <span className="text-white font-black text-lg uppercase tracking-widest px-8">
                 <i className="fas fa-bullhorn text-[#800020] mr-4 animate-pulse"></i>
                 {myTrajet.broadcastMessage}
                 <i className="fas fa-bullhorn text-[#800020] ml-4 animate-pulse"></i>
              </span>
           </div>
        </div>
      )}

      {/* FILIGRANE : PONCTUALITÉ ET USAGERS */}
      <div className="absolute inset-0 pointer-events-none select-none opacity-[0.03] z-0">
        <i className="fas fa-clock text-[40vh] text-white absolute -left-20 top-40 rotate-12"></i>
        <i className="fas fa-users-line text-[50vh] text-white absolute -right-40 bottom-20 -rotate-12"></i>
      </div>

      <div className="relative z-10 space-y-8">
        {/* Alerte Panne Contextuelle */}
        {isBroken && (
          <div className="bg-red-900/50 border border-red-700 text-white p-6 rounded-[32px] shadow-xl flex items-center justify-between animate-pulse-fast">
            <div className="flex items-center gap-4">
              <i className="fas fa-tools text-2xl"></i>
              <div>
                <p className="font-black uppercase text-xs tracking-tighter">Incident sur votre ligne</p>
                <p className="text-[11px] font-bold opacity-90 uppercase">Une panne a été signalée sur la navette {myTrajet?.name}. Nos équipes travaillent sur une solution.</p>
              </div>
            </div>
          </div>
        )}

        <header className="bg-slate-900/80 backdrop-blur-md p-10 rounded-[48px] shadow-sm border border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-8 relative overflow-hidden">
          <div className="flex items-center gap-6">
            <div className="relative group cursor-pointer" onClick={() => setShowAiStudio(true)}>
               <div className="w-20 h-20 rounded-3xl bg-slate-800 flex items-center justify-center text-3xl text-[#800020] border-2 border-slate-700 shadow-xl overflow-hidden">
                  {editedImage ? <img src={editedImage} alt="Profil" className="w-full h-full object-cover" /> : <i className="fas fa-user"></i>}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <i className="fas fa-magic text-white text-sm"></i>
                  </div>
               </div>
            </div>
            <div>
              <h2 className="text-4xl font-bold text-white tracking-tighter font-roboto-gras">
                Bonjour, <span className="text-[#800020]">{user.firstName}</span>
              </h2>
              <p className="text-slate-400 font-bold uppercase text-[11px] tracking-[0.4em] mt-3 font-roboto-gras">Votre accès au service</p>
            </div>
          </div>
          <button 
            onClick={() => isSuspended ? alert("Votre compte est suspendu. Contactez la gestion.") : setShowQR(true)}
            className={`px-10 py-5 rounded-[24px] font-bold flex items-center gap-4 shadow-2xl transition-all transform active:scale-95 uppercase text-xs tracking-widest border-b-4 font-roboto-gras ${isSuspended ? 'bg-slate-800 text-slate-500 border-slate-700' : 'bg-[#800020] text-white border-red-950'}`}
          >
            <i className="fas fa-qrcode text-xl"></i> {isSuspended ? 'ACCÈS REFUSÉ' : 'MON CODE QR'}
          </button>
        </header>

        {myTrajet ? (
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <div className="bg-slate-900 p-8 rounded-[48px] shadow-sm border border-slate-800">
                <div className="flex justify-between items-center mb-8">
                  <div>
                    <h3 className="font-bold text-white uppercase text-[11px] tracking-[0.2em] font-roboto-gras">Suivi Temps Réel</h3>
                    <p className="text-[10px] font-bold text-slate-400 mt-1 font-roboto-gras">{myTrajet.name}</p>
                  </div>
                  <div className={`px-5 py-2 rounded-2xl text-[10px] font-bold uppercase tracking-widest font-roboto-gras ${isBroken ? 'bg-red-900/20 text-red-400' : (isTripActive ? 'bg-green-900/20 text-green-400' : 'bg-slate-800 text-slate-500')}`}>
                    {isBroken ? 'PANNE SIGNALÉE' : (isTripActive ? 'CAR EN ROUTE' : 'HORS TRAJET')}
                  </div>
                </div>
                <MapView busActive={isTripActive && !isBroken} busPosition={myTrajet.currentPos} passengerPositions={[ { id: 'me', ...passengerPos } ]} />
                
                {isTripActive && eta !== null && eta > 0 && (
                  <div className="mt-6 p-6 bg-[#800020] rounded-[32px] text-white flex items-center justify-between shadow-xl animate-in fade-in slide-in-from-bottom duration-500">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
                        <i className="fas fa-clock"></i>
                      </div>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest opacity-70">Arrivée estimée à votre arrêt</p>
                        <p className="text-2xl font-black tracking-tighter">~ {eta} minutes</p>
                      </div>
                    </div>
                    <i className="fas fa-chevron-right opacity-30"></i>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-8">
              <div className="bg-slate-900 p-8 rounded-[40px] shadow-inner border border-slate-800">
                <h3 className="font-bold text-white uppercase text-[10px] tracking-widest mb-6 font-roboto-gras">Votre Ligne</h3>
                <div className="space-y-4">
                  {/* CARTE TRAJET ET CHAUFFEUR COMBINÉS */}
                  <div className="p-6 bg-slate-950/50 rounded-3xl border border-slate-800">
                    <div className="flex justify-between items-center mb-2">
                       <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest font-roboto-gras">Trajet assigné</p>
                       <p className="text-[9px] font-black text-[#800020] uppercase tracking-widest font-roboto-gras flex items-center gap-2">
                          <i className="fas fa-id-badge text-[10px]"></i>
                          {myDriver ? `${myDriver.firstName} ${myDriver.lastName}` : 'SANS CHAUFFEUR'}
                       </p>
                    </div>
                    <p className="font-bold text-white text-lg tracking-tighter font-roboto-gras">{myTrajet.name}</p>
                  </div>

                  <div className="p-6 bg-slate-950/50 rounded-3xl border border-slate-800">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-2 font-roboto-gras">Prix mensuel</p>
                    <p className="font-bold text-[#800020] text-lg tracking-tighter font-roboto-gras">{myTrajet.price.toLocaleString()} FCFA</p>
                  </div>

                  <div className="p-6 bg-slate-950/50 rounded-3xl border border-slate-800 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-slate-800 flex items-center justify-center text-[#800020] text-sm">
                      <i className="fas fa-shield-check"></i>
                    </div>
                    <div>
                       <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none">Statut Abonnement</p>
                       <p className="text-[10px] font-black text-green-500 uppercase mt-1">Actif • En règle</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-[#800020] p-10 rounded-[40px] text-white shadow-2xl relative overflow-hidden group">
                <div className="relative z-10">
                  <h3 className="font-bold text-2xl mb-3 tracking-tighter uppercase leading-none font-roboto-gras">Assistance</h3>
                  <p className="text-[11px] opacity-70 mb-8 font-bold uppercase tracking-widest leading-relaxed">Une question ? Un incident ?</p>
                  <button className="w-full bg-white text-[#800020] font-bold py-4 rounded-2xl text-[11px] uppercase tracking-widest shadow-xl font-roboto-gras">Envoyer Ticket</button>
                </div>
                <i className="fas fa-headset absolute -right-6 -bottom-6 text-[100px] opacity-10 rotate-12 transition-transform group-hover:scale-110"></i>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-slate-900 p-24 rounded-[48px] text-center border-4 border-dashed border-slate-800">
            <i className="fas fa-bus-simple text-slate-700 text-7xl mb-8 block opacity-30"></i>
            <h3 className="text-2xl font-bold text-slate-600 uppercase tracking-widest font-roboto-gras">Aucune ligne active</h3>
          </div>
        )}
      </div>

      {/* MODAL STUDIO PHOTO IA */}
      {showAiStudio && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-[100] flex items-center justify-center p-6">
           <div className="bg-slate-900 w-full max-w-lg rounded-[60px] p-12 shadow-2xl animate-in zoom-in border border-slate-700">
              <div className="flex justify-between items-center mb-8">
                 <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Studio Photo IA</h3>
                 <button onClick={() => setShowAiStudio(false)} className="text-slate-400 hover:text-red-600"><i className="fas fa-times text-xl"></i></button>
              </div>
              <div className="space-y-6">
                 <div className="w-40 h-40 bg-slate-800 rounded-[40px] mx-auto border-4 border-slate-700 shadow-xl flex items-center justify-center overflow-hidden">
                    {editedImage ? <img src={editedImage} className="w-full h-full object-cover" /> : <i className="fas fa-user-circle text-6xl text-slate-600"></i>}
                 </div>
                 <p className="text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest">Décrivez comment personnaliser votre photo</p>
                 <textarea 
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    className="w-full h-24 bg-slate-800 text-white rounded-2xl p-4 font-bold text-sm border-none focus:ring-2 focus:ring-[#800020]/50"
                    placeholder="Ex: 'Ajoute un filtre vintage' ou 'Mets un costume cravate'..."
                 />
                 <button 
                    disabled={isProcessing}
                    onClick={handleEditImage}
                    className="w-full bg-[#800020] text-white py-4 rounded-2xl font-black uppercase text-[11px] tracking-widest shadow-xl flex items-center justify-center gap-3 disabled:opacity-50"
                 >
                    {isProcessing ? <i className="fas fa-circle-notch animate-spin"></i> : <i className="fas fa-wand-magic-sparkles"></i>}
                    GÉNÉRER MON LOOK TJ
                 </button>
              </div>
           </div>
        </div>
      )}

      {showQR && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-6">
          <div className="bg-slate-900 w-full max-w-sm rounded-[60px] overflow-hidden shadow-[0_40px_120px_rgba(0,0,0,0.6)] animate-in zoom-in duration-300 p-10 relative border border-slate-700">
            <button onClick={() => setShowQR(false)} className="absolute top-8 right-8 w-12 h-12 bg-slate-800 rounded-2xl text-slate-400 hover:text-[#800020] transition-colors"><i className="fas fa-times text-xl"></i></button>
            <div className="text-center mb-10">
              <span className="font-bold text-[10px] uppercase tracking-[0.5em] text-slate-400 font-roboto-gras">BADGE TJ</span>
              <div className="mt-8 relative inline-block">
                <div className="relative w-56 h-56 bg-white rounded-[40px] flex items-center justify-center border-4 border-white shadow-inner overflow-hidden">
                  <div className="absolute inset-0 flex items-center justify-center">
                     <i className="fas fa-qrcode text-[120px] text-black"></i>
                  </div>
                </div>
              </div>
            </div>
            <div className="text-center">
              <p className="font-bold text-white text-2xl uppercase tracking-tighter font-roboto-gras">{user.firstName} {user.lastName}</p>
              <div className="mt-4 inline-block bg-slate-800 px-5 py-2 rounded-xl">
                 <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest leading-none font-roboto-gras">{myTrajet?.name || 'SANS LIGNE'}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PassengerView;
