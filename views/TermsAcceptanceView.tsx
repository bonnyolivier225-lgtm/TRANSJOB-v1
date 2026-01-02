
import React, { useState } from 'react';

interface TermsAcceptanceViewProps {
  onAccept: () => void;
  onDecline: () => void;
}

const TermsAcceptanceView: React.FC<TermsAcceptanceViewProps> = ({ onAccept, onDecline }) => {
  const [isChecked, setIsChecked] = useState(false);

  return (
    <div className="min-h-screen bg-[#020617] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Effets de fond */}
      <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-[#800020] opacity-5 rounded-full blur-[120px]"></div>
      <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-900 opacity-5 rounded-full blur-[120px]"></div>

      <div className="bg-slate-900 w-full max-w-2xl rounded-[60px] shadow-2xl border border-slate-800 p-8 md:p-12 relative z-10 flex flex-col max-h-[90vh] animate-in zoom-in duration-500">
        
        <header className="text-center mb-8">
          <div className="w-20 h-20 bg-slate-800 rounded-3xl flex items-center justify-center text-[#800020] text-3xl mx-auto mb-6 border border-slate-700 shadow-xl">
            <i className="fas fa-shield-halved"></i>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tighter uppercase">Clauses & Confidentialité</h1>
          <p className="text-slate-500 font-bold uppercase text-[9px] tracking-[0.3em] mt-2">Engagement Transjob V1.1</p>
        </header>

        <div className="flex-1 overflow-y-auto pr-4 space-y-8 custom-scrollbar mb-8">
          <section>
            <h3 className="text-[#800020] font-black uppercase text-xs tracking-widest mb-3">1. Utilisation des Données GPS</h3>
            <p className="text-slate-400 text-sm leading-relaxed font-medium">
              TRANSJOB collecte votre position géographique en temps réel uniquement lors des trajets de ramassage actifs. Cette donnée est cruciale pour l'optimisation des itinéraires et la sécurité.
            </p>
          </section>

          <section>
            <h3 className="text-[#800020] font-black uppercase text-xs tracking-widest mb-3">2. Identification du Matériel</h3>
            <p className="text-slate-400 text-sm leading-relaxed font-medium">
              Pour des raisons de sécurité et de lutte contre l'usurpation d'identité, TRANSJOB identifie et stocke le type, le modèle de votre équipement ainsi que ses identifiants de connexion lors de chaque session.
            </p>
          </section>

          <section>
            <h3 className="text-[#800020] font-black uppercase text-xs tracking-widest mb-3">3. Confidentialité des Informations</h3>
            <p className="text-slate-400 text-sm leading-relaxed font-medium">
              Vos informations personnelles et techniques sont stockées de manière sécurisée et ne sont accessibles qu'aux administrateurs habilités pour la gestion logistique.
            </p>
          </section>

          <section className="bg-slate-800/50 p-6 rounded-3xl border border-slate-700">
            <p className="text-slate-300 text-xs font-bold leading-relaxed italic">
              "En acceptant, vous consentez à l'identification de votre appareil et au suivi GPS obligatoire durant le service."
            </p>
          </section>
        </div>

        <footer className="space-y-6">
          <label className="flex items-center gap-4 cursor-pointer group">
            <div className={`w-8 h-8 rounded-xl border-2 transition-all flex items-center justify-center ${isChecked ? 'bg-[#800020] border-[#800020] shadow-[0_0_15px_rgba(128,0,32,0.4)]' : 'bg-slate-800 border-slate-700 group-hover:border-slate-500'}`}>
              <input type="checkbox" className="hidden" checked={isChecked} onChange={() => setIsChecked(!isChecked)} />
              {isChecked && <i className="fas fa-check text-white text-sm"></i>}
            </div>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover:text-white transition-colors">Accepter les clauses de traçabilité</span>
          </label>

          <div className="flex gap-4">
            <button onClick={onDecline} className="flex-1 py-5 text-slate-500 font-black uppercase text-[10px] tracking-widest hover:text-white">Refuser</button>
            <button disabled={!isChecked} onClick={onAccept} className={`flex-1 py-5 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-2xl transition-all transform active:scale-95 ${isChecked ? 'bg-[#800020] text-white border-b-4 border-red-950' : 'bg-slate-800 text-slate-600 cursor-not-allowed'}`}>Accepter et Continuer</button>
          </div>
        </footer>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #334155; border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default TermsAcceptanceView;
