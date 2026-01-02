
import React, { useState, useMemo } from 'react';
import { User, Trajet, UserRole, Complaint, Emergency, GPSPoint } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, 
  PieChart, Pie, Legend, LineChart, Line, CartesianGrid 
} from 'recharts';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

interface AdminViewProps {
  user: User;
  trajets: Trajet[];
  setTrajets: React.Dispatch<React.SetStateAction<Trajet[]>>;
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  sendBroadcast: (msg: string, targetId?: string) => void;
  complaints?: Complaint[];
  emergencies?: Emergency[];
  supervisionLogs?: any[];
}

const AdminView: React.FC<AdminViewProps> = ({ 
  trajets, setTrajets, users, setUsers, sendBroadcast, 
  complaints = [], emergencies = []
}) => {
  const [activeTab, setActiveTab] = useState<'DASHBOARD' | 'USERS' | 'TRAJETS' | 'FINANCE'>('DASHBOARD');
  
  // --- ÉTATS MODALS ---
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [isTrajetModalOpen, setIsTrajetModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editingTrajet, setEditingTrajet] = useState<Trajet | null>(null);
  const [viewingUser, setViewingUser] = useState<User | null>(null);

  // --- FORMULAIRES ---
  const [userFormData, setUserFormData] = useState<Partial<User>>({});
  const [trajetFormData, setTrajetFormData] = useState<Partial<Trajet>>({
    startGPS: { lat: 5.3096, lng: -4.0127 },
    endGPS: { lat: 5.3484, lng: -3.9783 },
    price: 35000
  });

  // --- FINANCE DATA ---
  const financialStats = useMemo(() => {
    const monthlyTotal = trajets.reduce((acc, t) => acc + (t.price * t.passengers.length), 0);
    return {
      monthlyTotal,
      semiannualProjected: monthlyTotal * 6,
      history: [
        { m: 'Oct', v: monthlyTotal * 0.8 },
        { m: 'Nov', v: monthlyTotal * 0.9 },
        { m: 'Dec', v: monthlyTotal * 0.7 },
        { m: 'Jan', v: monthlyTotal * 1.1 },
        { m: 'Fev', v: monthlyTotal * 1.05 },
        { m: 'Mar', v: monthlyTotal }
      ]
    };
  }, [trajets]);

  // --- ACTIONS UTILISATEURS ---
  const handleOpenAddUser = () => {
    setEditingUser(null);
    setUserFormData({ role: UserRole.PASSAGER, status: 'VALIDATED' });
    setIsUserModalOpen(true);
  };

  const handleSaveUser = () => {
    if (!userFormData.lastName || !userFormData.phone) return alert("Nom et Téléphone requis");
    if (editingUser) {
      setUsers(prev => prev.map(u => u.id === editingUser.id ? { ...u, ...userFormData } as User : u));
    } else {
      const newUser = { ...userFormData, id: `u-${Date.now()}` } as User;
      setUsers(prev => [...prev, newUser]);
    }
    setIsUserModalOpen(false);
  };

  // Fix: Implémentation de handleToggleStatus
  const handleToggleStatus = (u: User) => {
    const newStatus = u.status === 'VALIDATED' ? 'SUSPENDED' : 'VALIDATED';
    setUsers(prev => prev.map(usr => usr.id === u.id ? { ...usr, status: newStatus as any } : usr));
  };

  // --- ACTIONS TRAJETS (LIGNES) ---
  const handleOpenAddTrajet = () => {
    setEditingTrajet(null);
    setTrajetFormData({ name: '', startPoint: '', endPoint: '', price: 0, passengers: [], status: 'INACTIVE', startGPS: {lat:0, lng:0}, endGPS: {lat:0, lng:0} });
    setIsTrajetModalOpen(true);
  };

  const handleEditTrajet = (t: Trajet) => {
    setEditingTrajet(t);
    setTrajetFormData(t);
    setIsTrajetModalOpen(true);
  };

  const handleSaveTrajet = () => {
    if (!trajetFormData.name || !trajetFormData.price) return alert("Nom et Prix requis");
    if (editingTrajet) {
      setTrajets(prev => prev.map(t => t.id === editingTrajet.id ? { ...t, ...trajetFormData } as Trajet : t));
    } else {
      const newTrajet = { ...trajetFormData, id: `t-${Date.now()}` } as Trajet;
      setTrajets(prev => [...prev, newTrajet]);
    }
    setIsTrajetModalOpen(false);
  };

  const handleDeleteTrajet = (id: string) => {
    if (confirm("Supprimer cette ligne définitivement ?")) {
      setTrajets(prev => prev.filter(t => t.id !== id));
    }
  };

  // --- EXPORT PDF ---
  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFillColor(128, 0, 32);
    doc.rect(0, 0, 210, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.text('TRANSJOB - RAPPORT FINANCIER', 15, 25);
    
    autoTable(doc, {
      startY: 50,
      head: [['Ligne', 'Départ', 'Arrivée', 'CA Mensuel (CFA)']],
      body: trajets.map(t => [t.name, t.startPoint, t.endPoint, (t.price * t.passengers.length).toLocaleString()]),
      headStyles: { fillColor: [128, 0, 32] }
    });

    doc.save('TRANSJOB_Reporting_Finance.pdf');
  };

  return (
    <div className="flex h-full overflow-hidden bg-[#020617]">
      {/* SIDEBAR */}
      <nav className="w-72 bg-slate-900 border-r border-slate-800 p-8 space-y-4 hidden md:block">
        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-8">Espace Administration</p>
        {[
          { id: 'DASHBOARD', label: 'Vue Globale', icon: 'fa-chart-line' },
          { id: 'FINANCE', label: 'Finances & PDF', icon: 'fa-wallet' },
          { id: 'TRAJETS', label: 'Gestion Lignes', icon: 'fa-map-marked-alt' },
          { id: 'USERS', label: 'Gestion Comptes', icon: 'fa-users-cog' }
        ].map(item => (
          <button 
            key={item.id} 
            onClick={() => setActiveTab(item.id as any)}
            className={`w-full flex items-center gap-4 px-6 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${activeTab === item.id ? 'bg-[#800020] text-white shadow-xl' : 'text-slate-400 hover:bg-slate-800'}`}
          >
            <i className={`fas ${item.icon} text-lg w-6`}></i> {item.label}
          </button>
        ))}
      </nav>

      <main className="flex-1 overflow-auto p-10 custom-scrollbar">
        {/* DASHBOARD */}
        {activeTab === 'DASHBOARD' && (
          <div className="space-y-10 animate-in fade-in duration-500">
            <h2 className="text-4xl font-black text-white uppercase tracking-tighter">Tableau de Bord</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
               <div className="bg-slate-900 p-8 rounded-[40px] border border-slate-800 shadow-lg">
                  <p className="text-[10px] font-black text-slate-500 uppercase mb-4">Revenu Mensuel</p>
                  <p className="text-4xl font-black text-[#800020]">{financialStats.monthlyTotal.toLocaleString()} <span className="text-sm">CFA</span></p>
               </div>
               <div className="bg-slate-900 p-8 rounded-[40px] border border-slate-800 shadow-lg">
                  <p className="text-[10px] font-black text-slate-500 uppercase mb-4">Total Passagers</p>
                  <p className="text-4xl font-black text-white">{users.filter(u => u.role === UserRole.PASSAGER).length}</p>
               </div>
               <div className="bg-slate-900 p-8 rounded-[40px] border border-slate-800 shadow-lg">
                  <p className="text-[10px] font-black text-slate-500 uppercase mb-4">Lignes Actives</p>
                  <p className="text-4xl font-black text-green-500">{trajets.filter(t => t.status === 'ACTIVE').length}</p>
               </div>
            </div>
          </div>
        )}

        {/* FINANCE */}
        {activeTab === 'FINANCE' && (
          <div className="space-y-10 animate-in slide-in-from-right duration-500">
            <div className="flex justify-between items-center">
               <h2 className="text-4xl font-black text-white uppercase tracking-tighter">Flux Financiers</h2>
               <button onClick={exportPDF} className="bg-[#800020] text-white px-10 py-5 rounded-3xl font-black uppercase text-[11px] tracking-widest shadow-2xl hover:scale-105 transition-all">
                  <i className="fas fa-file-pdf mr-3"></i> Exporter Rapport Semestriel
               </button>
            </div>
            <div className="bg-slate-900 p-10 rounded-[50px] border border-slate-800 shadow-2xl">
               <div className="h-96">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={financialStats.history}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis dataKey="m" stroke="#64748b" fontSize={10} axisLine={false} tickLine={false} />
                      <YAxis stroke="#64748b" fontSize={10} axisLine={false} tickLine={false} tickFormatter={(v) => `${v/1000}k`} />
                      <Tooltip contentStyle={{backgroundColor:'#0f172a', border:'none', borderRadius:'16px'}} />
                      <Line type="monotone" dataKey="v" stroke="#800020" strokeWidth={5} dot={{r:6, fill:'#800020', strokeWidth:2, stroke:'#fff'}} />
                    </LineChart>
                  </ResponsiveContainer>
               </div>
            </div>
          </div>
        )}

        {/* TRAJETS (LIGNES) */}
        {activeTab === 'TRAJETS' && (
          <div className="space-y-10 animate-in slide-in-from-bottom duration-500">
            <div className="flex justify-between items-center">
               <h2 className="text-4xl font-black text-white uppercase tracking-tighter">Réseau de Transport</h2>
               <button onClick={handleOpenAddTrajet} className="bg-[#800020] text-white px-8 py-4 rounded-2xl font-black uppercase text-[11px] tracking-widest shadow-xl border-b-4 border-red-950">
                  <i className="fas fa-plus mr-3"></i> Créer une Ligne
               </button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
               {trajets.map(t => (
                 <div key={t.id} className="bg-slate-900 p-8 rounded-[40px] border border-slate-800 hover:border-[#800020] transition-all group">
                    <div className="flex justify-between items-start mb-6">
                       <div>
                          <h3 className="text-2xl font-black text-white uppercase tracking-tighter">{t.name}</h3>
                          <p className="text-[10px] font-black text-[#800020] uppercase mt-1 tracking-widest">{t.price.toLocaleString()} CFA / MOIS</p>
                       </div>
                       <div className="flex gap-2">
                          <button onClick={() => handleEditTrajet(t)} className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center text-yellow-500 hover:bg-yellow-500 hover:text-white transition-all"><i className="fas fa-edit text-xs"></i></button>
                          <button onClick={() => handleDeleteTrajet(t.id)} className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center text-red-500 hover:bg-red-500 hover:text-white transition-all"><i className="fas fa-trash text-xs"></i></button>
                       </div>
                    </div>
                    <div className="space-y-4">
                       <div className="flex items-center gap-4 bg-slate-950/50 p-4 rounded-2xl border border-slate-800">
                          <i className="fas fa-map-marker-alt text-[#800020]"></i>
                          <div>
                             <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest leading-none">Départ : {t.startPoint}</p>
                             <p className="text-[10px] font-bold text-white mt-1">Lat: {t.startGPS.lat} / Lng: {t.startGPS.lng}</p>
                          </div>
                       </div>
                       <div className="flex items-center gap-4 bg-slate-950/50 p-4 rounded-2xl border border-slate-800">
                          <i className="fas fa-flag-checkered text-green-500"></i>
                          <div>
                             <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest leading-none">Arrivée : {t.endPoint}</p>
                             <p className="text-[10px] font-bold text-white mt-1">Lat: {t.endGPS.lat} / Lng: {t.endGPS.lng}</p>
                          </div>
                       </div>
                    </div>
                 </div>
               ))}
            </div>
          </div>
        )}

        {/* USERS */}
        {activeTab === 'USERS' && (
          <div className="space-y-10 animate-in slide-in-from-bottom duration-500">
             <div className="flex justify-between items-center">
                <h2 className="text-4xl font-black text-white uppercase tracking-tighter">Comptes Utilisateurs</h2>
                <button onClick={handleOpenAddUser} className="bg-[#800020] text-white px-8 py-4 rounded-2xl font-black uppercase text-[11px] tracking-widest shadow-xl border-b-4 border-red-950">
                   <i className="fas fa-user-plus mr-3"></i> Nouvel Utilisateur
                </button>
             </div>
             <div className="bg-slate-900 rounded-[40px] border border-slate-800 overflow-hidden shadow-2xl">
                <table className="w-full text-left">
                   <thead className="bg-slate-950 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-800">
                      <tr>
                        <th className="px-8 py-6">Identité</th>
                        <th className="px-8 py-6">Rôle</th>
                        <th className="px-8 py-6">État</th>
                        <th className="px-8 py-6 text-right">Actions</th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-slate-800">
                      {users.map(u => (
                        <tr key={u.id} className="hover:bg-slate-800/50 group transition-colors">
                           <td className="px-8 py-6">
                              <div className="flex items-center gap-4">
                                 <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center font-black text-slate-500 border border-slate-700">{u.firstName[0]}{u.lastName[0]}</div>
                                 <div>
                                    <p className="font-black text-white text-sm uppercase leading-none mb-1">{u.lastName} {u.firstName}</p>
                                    <p className="text-[10px] font-bold text-slate-500 uppercase">{u.phone}</p>
                                 </div>
                              </div>
                           </td>
                           <td className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">{u.role}</td>
                           <td className="px-8 py-6">
                              <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase ${u.status === 'VALIDATED' ? 'bg-green-900/20 text-green-500' : 'bg-red-900/20 text-red-500'}`}>
                                 {u.status === 'VALIDATED' ? 'Actif' : 'Suspendu'}
                              </span>
                           </td>
                           <td className="px-8 py-6 text-right">
                              <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                 <button onClick={() => setViewingUser(u)} className="w-9 h-9 bg-slate-800 rounded-xl text-blue-400 flex items-center justify-center hover:bg-blue-400 hover:text-white transition-all"><i className="fas fa-eye text-xs"></i></button>
                                 <button onClick={() => { setEditingUser(u); setUserFormData(u); setIsUserModalOpen(true); }} className="w-9 h-9 bg-slate-800 rounded-xl text-yellow-500 flex items-center justify-center hover:bg-yellow-500 hover:text-white transition-all"><i className="fas fa-edit text-xs"></i></button>
                                 <button onClick={() => handleToggleStatus(u)} className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${u.status === 'VALIDATED' ? 'bg-slate-800 text-orange-500 hover:bg-orange-500 hover:text-white' : 'bg-green-600 text-white'}`}><i className={`fas ${u.status === 'VALIDATED' ? 'fa-user-slash' : 'fa-user-check'} text-xs`}></i></button>
                                 <button onClick={() => setUsers(prev => prev.filter(usr => usr.id !== u.id))} className="w-9 h-9 bg-slate-800 rounded-xl text-red-500 flex items-center justify-center hover:bg-red-500 hover:text-white transition-all"><i className="fas fa-trash text-xs"></i></button>
                              </div>
                           </td>
                        </tr>
                      ))}
                   </tbody>
                </table>
             </div>
          </div>
        )}
      </main>

      {/* --- MODAL TRAJET (LIGNE) --- */}
      {isTrajetModalOpen && (
        <div className="fixed inset-0 bg-black/95 backdrop-blur-md z-[500] flex items-center justify-center p-6">
           <div className="bg-slate-900 w-full max-w-4xl rounded-[60px] p-12 border border-slate-700 shadow-2xl animate-in zoom-in">
              <div className="flex justify-between items-center mb-10">
                 <h3 className="text-3xl font-black text-white uppercase tracking-tighter">{editingTrajet ? 'Édition de Ligne' : 'Nouvelle Ligne de Transport'}</h3>
                 <button onClick={() => setIsTrajetModalOpen(false)} className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center text-slate-500 hover:text-red-500"><i className="fas fa-times text-xl"></i></button>
              </div>
              <div className="grid md:grid-cols-2 gap-10">
                 <div className="space-y-6">
                    <div>
                       <label className="text-[10px] font-black text-slate-500 uppercase ml-2 tracking-widest">Nom de la ligne</label>
                       <input value={trajetFormData.name} onChange={e => setTrajetFormData({...trajetFormData, name: e.target.value})} className="w-full bg-slate-800 text-white p-5 rounded-2xl border-none font-bold mt-2" placeholder="Ex: Plateau - Angré" />
                    </div>
                    <div>
                       <label className="text-[10px] font-black text-slate-500 uppercase ml-2 tracking-widest">Prix Mensuel (CFA)</label>
                       <input type="number" value={trajetFormData.price} onChange={e => setTrajetFormData({...trajetFormData, price: Number(e.target.value)})} className="w-full bg-slate-800 text-white p-5 rounded-2xl border-none font-bold mt-2" placeholder="35000" />
                    </div>
                    <div>
                       <label className="text-[10px] font-black text-slate-500 uppercase ml-2 tracking-widest">Heure de ramassage</label>
                       <input value={trajetFormData.pickupTime} onChange={e => setTrajetFormData({...trajetFormData, pickupTime: e.target.value})} className="w-full bg-slate-800 text-white p-5 rounded-2xl border-none font-bold mt-2" placeholder="07:15" />
                    </div>
                 </div>
                 <div className="space-y-6">
                    <div className="bg-slate-950/50 p-6 rounded-[32px] border border-slate-800 space-y-4">
                       <p className="text-[10px] font-black text-[#800020] uppercase tracking-widest">Coordonnées GPS (A -> B)</p>
                       <div className="grid grid-cols-2 gap-4">
                          <div>
                             <p className="text-[8px] font-black text-slate-500 uppercase mb-1">Départ Lat</p>
                             <input type="number" step="0.0001" value={trajetFormData.startGPS?.lat} onChange={e => setTrajetFormData({...trajetFormData, startGPS: {...trajetFormData.startGPS!, lat: Number(e.target.value)}})} className="w-full bg-slate-900 p-3 rounded-xl border-none text-xs font-bold text-white" />
                          </div>
                          <div>
                             <p className="text-[8px] font-black text-slate-500 uppercase mb-1">Départ Lng</p>
                             <input type="number" step="0.0001" value={trajetFormData.startGPS?.lng} onChange={e => setTrajetFormData({...trajetFormData, startGPS: {...trajetFormData.startGPS!, lng: Number(e.target.value)}})} className="w-full bg-slate-900 p-3 rounded-xl border-none text-xs font-bold text-white" />
                          </div>
                          <div>
                             <p className="text-[8px] font-black text-slate-500 uppercase mb-1">Arrivée Lat</p>
                             <input type="number" step="0.0001" value={trajetFormData.endGPS?.lat} onChange={e => setTrajetFormData({...trajetFormData, endGPS: {...trajetFormData.endGPS!, lat: Number(e.target.value)}})} className="w-full bg-slate-900 p-3 rounded-xl border-none text-xs font-bold text-white" />
                          </div>
                          <div>
                             <p className="text-[8px] font-black text-slate-500 uppercase mb-1">Arrivée Lng</p>
                             <input type="number" step="0.0001" value={trajetFormData.endGPS?.lng} onChange={e => setTrajetFormData({...trajetFormData, endGPS: {...trajetFormData.endGPS!, lng: Number(e.target.value)}})} className="w-full bg-slate-900 p-3 rounded-xl border-none text-xs font-bold text-white" />
                          </div>
                       </div>
                    </div>
                 </div>
              </div>
              <div className="flex gap-4 mt-12">
                 <button onClick={() => setIsTrajetModalOpen(false)} className="flex-1 py-5 font-black text-slate-500 uppercase text-[10px] tracking-widest bg-slate-800 rounded-3xl hover:text-white transition-all">Annuler</button>
                 <button onClick={handleSaveTrajet} className="flex-1 bg-[#800020] text-white py-5 rounded-3xl font-black uppercase text-[10px] tracking-widest shadow-2xl border-b-4 border-red-950 hover:bg-[#600018] transition-all">Enregistrer la Ligne</button>
              </div>
           </div>
        </div>
      )}

      {/* --- MODAL UTILISATEUR --- */}
      {isUserModalOpen && (
        <div className="fixed inset-0 bg-black/95 backdrop-blur-md z-[500] flex items-center justify-center p-6 overflow-y-auto">
           <div className="bg-slate-900 w-full max-w-4xl rounded-[60px] p-12 border border-slate-700 shadow-2xl animate-in zoom-in">
              <div className="flex justify-between items-center mb-10">
                 <h3 className="text-3xl font-black text-white uppercase tracking-tighter">{editingUser ? 'Fiche Utilisateur' : 'Enregistrement TJ'}</h3>
                 <button onClick={() => setIsUserModalOpen(false)} className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center text-slate-500 hover:text-red-500 transition-colors"><i className="fas fa-times text-xl"></i></button>
              </div>
              <div className="grid md:grid-cols-2 gap-10">
                 <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                       <div>
                          <label className="text-[10px] font-black text-slate-500 uppercase ml-2 tracking-widest leading-none">Nom</label>
                          <input value={userFormData.lastName} onChange={e => setUserFormData({...userFormData, lastName: e.target.value})} className="w-full bg-slate-800 text-white p-4 rounded-2xl border-none font-bold mt-2" />
                       </div>
                       <div>
                          <label className="text-[10px] font-black text-slate-500 uppercase ml-2 tracking-widest leading-none">Prénoms</label>
                          <input value={userFormData.firstName} onChange={e => setUserFormData({...userFormData, firstName: e.target.value})} className="w-full bg-slate-800 text-white p-4 rounded-2xl border-none font-bold mt-2" />
                       </div>
                    </div>
                    <div>
                       <label className="text-[10px] font-black text-slate-500 uppercase ml-2 tracking-widest">Téléphone (TEL)</label>
                       <input value={userFormData.phone} onChange={e => setUserFormData({...userFormData, phone: e.target.value})} className="w-full bg-slate-800 text-white p-4 rounded-2xl border-none font-bold mt-2" placeholder="+225 --" />
                    </div>
                    <div>
                       <label className="text-[10px] font-black text-slate-500 uppercase ml-2 tracking-widest">Attribution du Rôle</label>
                       <select value={userFormData.role} onChange={e => setUserFormData({...userFormData, role: e.target.value as UserRole})} className="w-full bg-slate-800 text-white p-4 rounded-2xl border-none font-bold mt-2 appearance-none">
                          {Object.values(UserRole).map(r => <option key={r} value={r}>{r}</option>)}
                       </select>
                    </div>
                 </div>

                 <div className="bg-slate-950/50 p-8 rounded-[40px] border border-slate-800">
                    <p className="text-[10px] font-black text-[#800020] uppercase tracking-[0.3em] mb-6">Dossier Numérique</p>
                    {userFormData.role === UserRole.CHAUFFEUR ? (
                       <div className="grid grid-cols-2 gap-4">
                          {['licenseRectoUrl', 'licenseVersoUrl', 'grayCardRectoUrl', 'grayCardVersoUrl', 'insurancePhotoUrl', 'techVisitPhotoUrl'].map(key => (
                            <div key={key} className="space-y-1">
                               <p className="text-[7px] font-black text-slate-600 uppercase tracking-tighter">{key.replace('Url', '').toUpperCase()}</p>
                               <button onClick={() => setUserFormData({...userFormData, [key]: 'https://images.unsplash.com/photo-1554224155-1696413575b3?q=80&w=200'})} className={`w-full h-12 rounded-xl border-2 border-dashed flex items-center justify-center transition-all ${userFormData[key as keyof typeof userFormData] ? 'border-green-500 bg-green-900/10 text-green-500' : 'border-slate-800 text-slate-700 hover:border-slate-600'}`}>
                                  {userFormData[key as keyof typeof userFormData] ? <i className="fas fa-check-circle"></i> : <i className="fas fa-upload text-xs"></i>}
                               </button>
                            </div>
                          ))}
                       </div>
                    ) : userFormData.role === UserRole.PASSAGER ? (
                       <div className="grid grid-cols-2 gap-4">
                          <button onClick={() => setUserFormData({...userFormData, idCardRectoUrl: 'https://images.unsplash.com/photo-1554224155-1696413575b3?q=80&w=200'})} className="w-full h-32 rounded-3xl border-2 border-dashed border-slate-800 flex flex-col items-center justify-center text-slate-700 hover:border-[#800020] transition-all">
                             <i className="fas fa-camera text-2xl mb-2"></i>
                             <span className="text-[8px] font-black uppercase">CNI Recto</span>
                          </button>
                          <button onClick={() => setUserFormData({...userFormData, idCardVersoUrl: 'https://images.unsplash.com/photo-1554224155-1696413575b3?q=80&w=200'})} className="w-full h-32 rounded-3xl border-2 border-dashed border-slate-800 flex flex-col items-center justify-center text-slate-700 hover:border-[#800020] transition-all">
                             <i className="fas fa-camera text-2xl mb-2"></i>
                             <span className="text-[8px] font-black uppercase">CNI Verso</span>
                          </button>
                       </div>
                    ) : <p className="text-center py-20 text-[10px] font-black text-slate-600 uppercase tracking-widest">Profil sans pièces requises</p>}
                 </div>
              </div>
              <div className="flex gap-4 mt-12">
                 <button onClick={() => setIsUserModalOpen(false)} className="flex-1 py-5 font-black text-slate-500 uppercase text-[10px] tracking-widest bg-slate-800 rounded-3xl hover:text-white transition-all">Annuler</button>
                 <button onClick={handleSaveUser} className="flex-1 bg-[#800020] text-white py-5 rounded-3xl font-black uppercase text-[10px] tracking-widest shadow-2xl border-b-4 border-red-950 hover:bg-[#600018] transition-all">Valider l'Utilisateur</button>
              </div>
           </div>
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default AdminView;