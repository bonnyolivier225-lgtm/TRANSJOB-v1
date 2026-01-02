
import React from 'react';

interface MapViewProps {
  busActive?: boolean;
  busPosition?: { x: number; y: number };
  passengerPositions?: { id: string; x: number; y: number }[];
}

const MapView: React.FC<MapViewProps> = ({ busActive, busPosition, passengerPositions }) => {
  // Coordonnées pour l'affichage (fallback si undefined)
  const busX = busPosition?.x || 10;
  const busY = busPosition?.y || 50;

  return (
    <div className="relative w-full h-[500px] bg-[#0f172a] rounded-[32px] overflow-hidden shadow-2xl group border-4 border-slate-800">
      {/* --- COUCHE CARTOGRAPHIQUE SVG (Style Navigation Nuit) --- */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1e293b" strokeWidth="0.5" />
          </pattern>
          <linearGradient id="roadGradient" x1="0%" y1="0%" x2="100%" y2="0%">
             <stop offset="0%" stopColor="#334155" />
             <stop offset="100%" stopColor="#475569" />
          </linearGradient>
        </defs>

        {/* Fond quadrillé */}
        <rect width="100%" height="100%" fill="url(#grid)" />

        {/* --- RIVIÈRE / LAGUNE (Décor) --- */}
        <path d="M 0 100 Q 150 150 300 120 T 600 180 T 900 140 L 900 200 L 0 200 Z" fill="#1e293b" opacity="0.5" />

        {/* --- ROUTES SECONDAIRES (Abstrait) --- */}
        <path d="M 100 0 L 100 500" stroke="#1e293b" strokeWidth="8" />
        <path d="M 300 0 L 300 500" stroke="#1e293b" strokeWidth="8" />
        <path d="M 500 0 L 500 500" stroke="#1e293b" strokeWidth="8" />
        <path d="M 0 150 L 900 150" stroke="#1e293b" strokeWidth="8" />
        <path d="M 0 350 L 900 350" stroke="#1e293b" strokeWidth="8" />

        {/* --- ROUTE PRINCIPALE (Ligne de trajet) --- */}
        {/* La route suit l'axe Y=50% (approx 250px) où le bus se déplace */}
        <rect x="0" y="48%" width="100%" height="24" fill="url(#roadGradient)" stroke="#020617" strokeWidth="2" />
        
        {/* Ligne médiane de la route */}
        <line x1="0" y1="50%" x2="100%" y2="50%" stroke="#64748b" strokeWidth="2" strokeDasharray="10,10" />

        {/* --- TRACÉ GPS (Ligne Bordeaux) --- */}
        {busActive && (
          <line x1={`${busX}%`} y1="50%" x2="100%" y2="50%" stroke="#800020" strokeWidth="6" strokeLinecap="round" className="animate-pulse" />
        )}
      </svg>

      {/* --- BÂTIMENTS 3D (Décor CSS) --- */}
      <div className="absolute top-10 left-10 w-16 h-24 bg-slate-800 border-t border-l border-slate-600 rounded-sm skew-y-12 opacity-60"></div>
      <div className="absolute top-20 right-20 w-24 h-20 bg-slate-800 border-t border-l border-slate-600 rounded-sm -skew-y-6 opacity-60"></div>
      <div className="absolute bottom-20 left-1/4 w-12 h-32 bg-slate-800 border-t border-l border-slate-600 rounded-sm skew-y-6 opacity-60"></div>

      {/* --- HUD DE NAVIGATION --- */}
      <div className="absolute top-4 left-4 right-4 flex justify-between items-start z-30">
        <div className="bg-slate-900/90 backdrop-blur-md px-4 py-3 rounded-xl border border-slate-700 shadow-xl flex items-center gap-3">
          <div className="bg-[#800020] w-8 h-8 rounded-lg flex items-center justify-center text-white">
            <i className="fas fa-arrow-up text-lg animate-bounce"></i>
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Prochaine étape</p>
            <p className="text-sm font-black text-white uppercase mt-1">Bd de la République</p>
          </div>
        </div>
        
        <div className="bg-black/40 backdrop-blur-sm p-2 rounded-full border border-white/10">
          <div className="w-10 h-10 bg-slate-800 rounded-full flex items-center justify-center text-white shadow-lg border border-slate-600 font-black text-[10px]">
            N
          </div>
        </div>
      </div>

      {/* --- LE BUS (Curseur) --- */}
      {busActive && (
        <div 
          className="absolute z-20 transition-all duration-1000 ease-linear flex flex-col items-center justify-center transform -translate-x-1/2 -translate-y-1/2"
          style={{ top: `${busY}%`, left: `${busX}%` }}
        >
          {/* Phare avant (Cone de lumière) */}
          <div className="absolute left-full top-1/2 -translate-y-1/2 w-24 h-16 bg-gradient-to-r from-yellow-200/20 to-transparent blur-md clip-path-cone transform -rotate-0"></div>

          {/* Corps du bus */}
          <div className="w-14 h-8 bg-[#800020] rounded-lg shadow-[0_0_20px_rgba(128,0,32,0.8)] border-2 border-white/20 relative flex items-center justify-between px-1">
             <div className="w-1 h-6 bg-black/30 rounded-full"></div> {/* Pare-brise arrière */}
             <div className="flex gap-1">
                <span className="w-1 h-1 bg-red-500 rounded-full animate-pulse"></span>
             </div>
             <div className="w-2 h-6 bg-blue-300/40 rounded-r-sm border-l border-white/10"></div> {/* Pare-brise avant */}
          </div>
          
          {/* Label Flottant */}
          <div className="absolute -top-8 bg-white text-[#800020] px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest shadow-lg whitespace-nowrap">
             Moi (Chauffeur)
          </div>
        </div>
      )}

      {/* --- PASSAGERS SUR LA CARTE --- */}
      {passengerPositions?.map((p) => (
        <div 
          key={p.id}
          className="absolute w-8 h-8 -ml-4 -mt-4 bg-white rounded-full flex items-center justify-center text-slate-900 shadow-xl z-10 border-2 border-slate-200"
          style={{ top: `${p.y}%`, left: `${p.x}%` }}
        >
          <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${p.id}`} className="w-6 h-6 rounded-full" alt="Passager" />
          <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border border-white"></div>
        </div>
      ))}

      {/* --- FOOTER INFO TRAFIC --- */}
      <div className="absolute bottom-4 left-4 right-4 z-30 flex justify-between items-end">
         <div className="bg-slate-900/90 backdrop-blur-md px-4 py-2 rounded-xl border border-slate-700 shadow-xl">
            <div className="flex items-center gap-2">
               <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
               <span className="text-[10px] font-black text-white uppercase tracking-widest">Trafic Fluide</span>
            </div>
         </div>
         <div className="text-[9px] font-bold text-slate-500 bg-black/20 px-2 py-1 rounded-lg backdrop-blur-sm">
            GPS v2.4 • Abidjan
         </div>
      </div>

      <style>{`
        .clip-path-cone {
          clip-path: polygon(0 40%, 100% 0, 100% 100%, 0 60%);
        }
      `}</style>
    </div>
  );
};

export default MapView;
