
import React, { useState, useMemo } from 'react';
import { User, Trajet, UserRole, Emergency } from '../types';
import MapView from '../components/MapView';
import { GoogleGenAI } from "@google/genai";

interface SupervisorViewProps {
  user: User;
  trajets: Trajet[];
  setTrajets: React.Dispatch<React.SetStateAction<Trajet[]>>;
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  sendBroadcast: (msg: string, targetId?: string) => void;
}

const SupervisorView: React.FC<SupervisorViewProps> = ({ user, trajets, setTrajets, users = [], setUsers, sendBroadcast }) => {
  const [activeView, setActiveView] = useState<'MAP' | 'TRAJETS' | 'DRIVERS'>('MAP');
  const [selectedTrajetId, setSelectedTrajetId] = useState<string>(trajets[0]?.id || '');
  const [localSearchTerm, setLocalSearchTerm] = useState('');
  const [viewingDocsUser, setViewingDocsUser] = useState<User | null>(null);

  const activeTrajet = trajets.find(t => t.id === selectedTrajetId);

  const filteredTrajets = useMemo(() => {
    if (!localSearchTerm) return trajets;
    const s = localSearchTerm.toLowerCase();
    return trajets.filter(t => t.name.toLowerCase().includes(s) || t.startPoint.toLowerCase().includes(s));
  }, [trajets, localSearchTerm]);

  const checkExpiryStatus = (dateStr: string) => {
    if (!dateStr) return 'text-slate-500';
    const diff = new Date(dateStr).getTime() - new Date().getTime();
    const days = Math.ceil(diff / (1000 * 3600 * 24));
    if (days < 0) return 'text-red-500 font-black';
    if (days <= 15) return 'text-orange-500 font-black';
    return 'text-green-500';
  };

  return (
    <div className="relative p-4 md:p-8 max-w-7xl mx-auto space-y-8 pb-20 font-roboto min-h-[calc(100vh-80px)] overflow-hidden">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-white uppercase tracking-tighter">Console de <span className="text-[#800020]">Supervision</span></h2>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.3em] mt-1">Secteur Logistique • {user.firstName}</p>
        </div>
        <div className="flex gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800">
          {['MAP', 'TRAJETS', 'DRIVERS'].map(v => (
            <button 
              key={v} 
              onClick={() => setActiveView(v as any)} 
              className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeView === v ? 'bg-[#800020] text-white shadow-lg' : 'text-slate-500 hover:text-white'}`}
            >
              {v === 'MAP' ? 'Suivi Live' : v === 'TRAJETS' ? 'Performance Lignes' : 'Effectifs'}
            </button>
          ))}
        </div>
      </div>

      {activeView === 'TRAJETS' && (
         <div className="bg-slate-900 rounded-[40px] border border-slate-800 overflow-hidden animate-in slide-in-from-bottom shadow-2xl">
            <div className="p-8 border-b border-slate-800 flex justify-between items-center bg-slate-950/20">
               <h3 className="text-xl font-black text-white uppercase tracking-tighter">Analyse de la Rentabilité</h3>
               <div className="relative">
                  <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 text-xs"></i>
                  <input value={localSearchTerm} onChange={e => setLocalSearchTerm(e.target.value)} placeholder="Rechercher une ligne..." className="bg-slate-950 border border-slate-800 rounded-xl py-2 pl-10 pr-4 text-[10px] font-bold text-white uppercase" />
               </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-950 text-[9px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-800">
                  <tr>
                    <th className="px-8 py-5">Ligne</th>
                    <th className="px-8 py-5">Itinéraire</th>
                    <th className="px-8 py-5 text-center">Taux Remplissage</th>
                    <th className="px-8 py-5 text-right">Revenu Est.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filteredTrajets.map(t => {
                    const occupancy = (t.passengers.length / 18) * 100;
                    return (
                      <tr key={t.id} className="hover:bg-slate-800 transition-colors">
                        <td className="px-8 py-6 font-black text-white text-sm uppercase">{t.name}</td>
                        <td className="px-8 py-6">
                           <p className="text-[10px] font-bold text-slate-400 uppercase">{t.startPoint} <i className="fas fa-long-arrow-alt-right mx-1 text-[#800020]"></i> {t.endPoint}</p>
                        </td>
                        <td className="px-8 py-6 text-center">
                           <span className={`px-4 py-1 rounded-full text-[9px] font-black uppercase ${occupancy > 80 ? 'bg-green-900/20 text-green-500' : 'bg-orange-900/20 text-orange-500'}`}>
                              {occupancy.toFixed(0)}% ({t.passengers.length}/18)
                           </span>
                        </td>
                        <td className="px-8 py-6 text-right font-black text-white">
                           {(t.price * t.passengers.length).toLocaleString()} FCFA
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
         </div>
      )}

      {activeView === 'MAP' && (
         <div className="bg-slate-900 p-8 rounded-[40px] border border-slate-800 animate-in fade-in">
            <div className="flex gap-4 mb-8 overflow-x-auto pb-2">
               {trajets.map(t => (
                 <button 
                   key={t.id} 
                   onClick={() => setSelectedTrajetId(t.id)}
                   className={`px-6 py-4 rounded-2xl border transition-all whitespace-nowrap ${selectedTrajetId === t.id ? 'bg-[#800020] border-[#800020] text-white shadow-xl' : 'bg-slate-950 border-slate-800 text-slate-500'}`}
                 >
                    <p className="text-[10px] font-black uppercase tracking-widest">{t.name}</p>
                    <p className="text-[8px] font-bold uppercase mt-1 opacity-70">{t.status === 'ACTIVE' ? 'En Route' : 'Hors Service'}</p>
                 </button>
               ))}
            </div>
            <MapView busActive={activeTrajet?.status === 'ACTIVE'} busPosition={activeTrajet?.currentPos} />
         </div>
      )}

      {/* Visionneuse Docs Chauffeur (Identique Admin pour cohérence) */}
      {viewingDocsUser && (
        <div className="fixed inset-0 bg-black/95 z-[300] flex items-center justify-center p-4">
           <div className="bg-slate-900 w-full max-w-4xl rounded-[40px] p-10 border border-slate-700 animate-in zoom-in">
              <button onClick={() => setViewingDocsUser(null)} className="absolute top-8 right-8 text-white"><i className="fas fa-times text-xl"></i></button>
              <h3 className="text-xl font-black text-white uppercase tracking-tighter mb-8">Dossier Chauffeur</h3>
              <div className="grid grid-cols-2 gap-10">
                 <div className="space-y-4">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-800 pb-2">Documents du Permis</p>
                    <div className="grid grid-cols-2 gap-4">
                       <img src={viewingDocsUser.licenseRectoUrl} className="w-full aspect-video rounded-2xl object-cover border border-slate-800" />
                       <img src={viewingDocsUser.licenseVersoUrl} className="w-full aspect-video rounded-2xl object-cover border border-slate-800" />
                    </div>
                 </div>
                 <div className="space-y-4">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-800 pb-2">État Car ({viewingDocsUser.vehicleInfo?.plate})</p>
                    <div className="grid grid-cols-2 gap-4">
                       <img src={viewingDocsUser.vehicleInfo?.carFrontUrl} className="w-full aspect-video rounded-2xl object-cover border border-slate-800" />
                       <img src={viewingDocsUser.vehicleInfo?.carInteriorUrl} className="w-full aspect-video rounded-2xl object-cover border border-slate-800" />
                    </div>
                 </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default SupervisorView;
