
import React, { useState } from 'react';
import { UserRole } from '../types';

interface LoginViewProps {
  onLogin: (phone: string, role: UserRole) => void;
}

const LoginView: React.FC<LoginViewProps> = ({ onLogin }) => {
  const [phone, setPhone] = useState('+225');
  const [role, setRole] = useState<UserRole>(UserRole.PASSAGER);

  return (
    <div className="min-h-screen bg-[#020617] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* FILIGRANE DE FOND : BUS ET VILLE */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden">
        <i className="fas fa-bus text-[60vh] text-slate-800 opacity-[0.03] absolute -right-20 -bottom-20 transform rotate-12"></i>
        <i className="fas fa-city text-[40vh] text-slate-800 opacity-[0.03] absolute -left-10 top-0"></i>
      </div>

      {/* Decorative Blur Elements */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-[#800020] opacity-10 rounded-full blur-[120px]"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-900 opacity-10 rounded-full blur-[100px]"></div>

      {/* EN-TÊTE PROÉMINENT HORS CARTE */}
      <div className="mb-12 text-center z-20 animate-in fade-in slide-in-from-top duration-1000 ease-out">
        <div className="relative inline-block mb-6 group">
          {/* Effet de lueur derrière le logo */}
          <div className="absolute inset-0 bg-[#800020] rounded-[2.5rem] blur-2xl opacity-40 group-hover:opacity-60 transition-opacity animate-pulse"></div>
          
          <div className="relative w-28 h-28 bg-[#800020] rounded-[2.5rem] flex items-center justify-center text-white font-black text-5xl shadow-[0_20px_50px_rgba(128,0,32,0.5)] transform -rotate-6 border-4 border-slate-900/50 transition-transform group-hover:rotate-0 duration-500">
            TJ
          </div>
        </div>
        
        <h1 className="text-6xl font-black text-white tracking-[0.2em] uppercase mb-2 animate-in fade-in slide-in-from-bottom delay-300 duration-1000">
          TRANSJOB
        </h1>
        
        <div className="flex items-center justify-center gap-4 animate-in fade-in delay-700 duration-1000">
          <div className="h-[1px] w-12 bg-gradient-to-r from-transparent to-slate-700"></div>
          <p className="text-slate-400 font-bold uppercase text-[11px] tracking-[0.5em]">Excellence Mobilité</p>
          <div className="h-[1px] w-12 bg-gradient-to-l from-transparent to-slate-700"></div>
        </div>
      </div>

      {/* CARTE DE CONNEXION */}
      <div className="bg-slate-900/90 w-full max-w-md rounded-[40px] shadow-2xl overflow-hidden p-10 relative z-10 border border-slate-800 backdrop-blur-md animate-in fade-in zoom-in delay-500 duration-1000">
        <div className="space-y-8">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4 px-1">Choisir votre profil</label>
            <div className="grid grid-cols-2 gap-3">
              {Object.values(UserRole).map((r) => (
                <button
                  key={r}
                  onClick={() => setRole(r)}
                  className={`py-3 px-3 rounded-2xl text-[10px] font-bold border uppercase tracking-tighter transition-all font-roboto-gras ${
                    role === r 
                      ? 'bg-[#800020] border-[#800020] text-white shadow-xl scale-105' 
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="relative group">
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4 px-1">Numéro de Téléphone</label>
            <div className="relative">
              <span className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-[#800020] transition-colors"><i className="fas fa-phone"></i></span>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+225 -- -- -- -- --"
                className="w-full pl-14 pr-6 py-5 bg-slate-800 border border-slate-800 rounded-[20px] focus:ring-4 focus:ring-[#800020]/20 focus:border-[#800020] outline-none transition-all font-bold text-white placeholder-slate-600"
              />
            </div>
          </div>

          <button
            onClick={() => onLogin(phone, role)}
            className="w-full bg-[#800020] hover:bg-[#600018] text-white font-bold py-5 rounded-[20px] shadow-2xl transition-all transform active:scale-95 uppercase tracking-widest text-sm mt-4 border-b-4 border-red-950 font-roboto-gras"
          >
            Se Connecter
          </button>
        </div>

        <p className="text-center text-[10px] text-slate-600 mt-12 font-bold tracking-widest uppercase">
          Accès Réservé • Serveur Sécurisé
        </p>
      </div>

      {/* Footer minimaliste */}
      <div className="mt-12 text-slate-600 text-[9px] font-black uppercase tracking-[0.3em] z-10 animate-in fade-in delay-1000">
        © 2024 TRANSJOB Côte d'Ivoire • Tous Droits Réservés
      </div>
    </div>
  );
};

export default LoginView;
