
import React, { useState } from 'react';

interface GPSPermissionViewProps {
  onAuthorized: (position: { lat: number; lng: number }) => void;
  onDenied: () => void;
}

const GPSPermissionView: React.FC<GPSPermissionViewProps> = ({ onAuthorized, onDenied }) => {
  const [isRequesting, setIsRequesting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestGPS = () => {
    setIsRequesting(true);
    setError(null);

    if (!navigator.geolocation) {
      setError("La géolocalisation n'est pas supportée par votre navigateur.");
      setIsRequesting(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onAuthorized({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude
        });
      },
      (err) => {
        setIsRequesting(false);
        if (err.code === 1) {
          setError("Accès refusé. Le GPS est obligatoire pour utiliser TRANSJOB.");
        } else {
          setError("Impossible de détecter votre position. Vérifiez que votre GPS est activé.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="min-h-screen bg-[#020617] flex items-center justify-center p-6 relative overflow-hidden">
      <div className="bg-slate-900 w-full max-w-md rounded-[50px] p-10 border border-slate-800 shadow-2xl text-center relative z-10 animate-in zoom-in duration-500">
        <div className="w-24 h-24 bg-blue-900/20 rounded-full flex items-center justify-center text-blue-500 text-4xl mx-auto mb-8 animate-pulse">
          <i className="fas fa-location-dot"></i>
        </div>
        
        <h2 className="text-2xl font-black text-white uppercase tracking-tighter mb-4">Activation du GPS</h2>
        <p className="text-slate-400 text-sm font-bold leading-relaxed mb-8 uppercase tracking-wide">
          Pour garantir la sécurité des trajets et la précision du ramassage, TRANSJOB nécessite un accès continu à votre position géographique.
        </p>

        {error && (
          <div className="bg-red-900/20 border border-red-800 p-4 rounded-2xl mb-8 text-red-500 text-[10px] font-black uppercase tracking-widest">
            <i className="fas fa-triangle-exclamation mr-2"></i> {error}
          </div>
        )}

        <div className="space-y-4">
          <button 
            onClick={requestGPS}
            disabled={isRequesting}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white py-5 rounded-2xl font-black uppercase text-[11px] tracking-widest shadow-xl transition-all transform active:scale-95 flex items-center justify-center gap-3"
          >
            {isRequesting ? <i className="fas fa-circle-notch animate-spin"></i> : <i className="fas fa-satellite"></i>}
            Autoriser la localisation
          </button>
          <button 
            onClick={onDenied}
            className="w-full py-4 text-slate-500 font-black uppercase text-[10px] tracking-widest hover:text-white"
          >
            Plus tard
          </button>
        </div>
      </div>
    </div>
  );
};

export default GPSPermissionView;
