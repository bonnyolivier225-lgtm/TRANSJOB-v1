
import { UserRole, User, Trajet, Complaint } from './types';

// Obtention de la date actuelle pour s'assurer que les badges créés sont valides pour le mois en cours
const now = new Date();
const currentMonthIso = now.toISOString();

export const MOCK_USERS: User[] = [
  {
    id: 'admin-1',
    role: UserRole.ADMINISTRATEUR,
    firstName: 'Jean',
    lastName: 'Dupont',
    email: 'admin@transjob.ci',
    phone: '+2250707600758',
    status: 'VALIDATED'
  },
  {
    id: 'sup-1',
    role: UserRole.SUPERVISEUR,
    firstName: 'Responsable',
    lastName: 'Logistique',
    email: 'supervisor@transjob.ci',
    phone: '+2250101010101', // Numéro mis à jour pour libérer le 0777130603
    status: 'VALIDATED'
  },
  {
    id: 'driver-1',
    role: UserRole.CHAUFFEUR,
    firstName: 'Moussa',
    lastName: 'Kouassi',
    email: 'moussa@driver.com',
    phone: '+2250708091011',
    status: 'VALIDATED'
  },
  {
    id: 'driver-2',
    role: UserRole.CHAUFFEUR,
    firstName: 'Koffi',
    lastName: 'Antoine',
    email: 'koffi@driver.com',
    phone: '+2250102030405',
    status: 'VALIDATED'
  },
  {
    id: 'driver-paul',
    role: UserRole.CHAUFFEUR,
    firstName: 'Paul',
    lastName: 'Andre',
    email: 'paul.andre@driver.com',
    phone: '+2250172640021',
    status: 'VALIDATED'
  },
  {
    id: 'pass-1',
    role: UserRole.PASSAGER,
    firstName: 'Awa',
    lastName: 'Traore',
    email: 'awa@gmail.com',
    phone: '+2250505050505',
    status: 'VALIDATED',
    entryDate: currentMonthIso
  },
  {
    id: 'pass-new',
    role: UserRole.PASSAGER,
    firstName: 'Nouvel',
    lastName: 'Abonné',
    email: 'abo@transjob.ci',
    phone: '+2250777130603', // Le numéro demandé
    status: 'VALIDATED',
    entryDate: currentMonthIso,
    qrCodeData: {
      signature: "TJ-OFFICIAL",
      issueMonth: now.getMonth(),
      issueYear: now.getFullYear(),
      validTrajetIds: ['t1'], // Assigné par défaut à la ligne Plateau - Angré
      generatedAt: now.getTime(),
      status: 'ACTIVE'
    }
  }
];

export const MOCK_TRAJETS: Trajet[] = [
  {
    id: 't1',
    name: 'Plateau - Angré',
    startPoint: 'Gare Sud Plateau',
    startGPS: { lat: 5.3096, lng: -4.0127 },
    endPoint: 'Angré 7e Tranche',
    endGPS: { lat: 5.3484, lng: -3.9783 },
    price: 35000,
    pickupTime: '07:15',
    driverId: 'driver-1',
    passengers: ['pass-1', 'pass-new'], // Ajout du nouveau passager au trajet
    status: 'INACTIVE'
  },
  {
    id: 't2',
    name: 'Yopougon - Cocody',
    startPoint: 'Palais de Justice Yop',
    startGPS: { lat: 5.3216, lng: -4.0847 },
    endPoint: 'St Jean Cocody',
    endGPS: { lat: 5.3444, lng: -3.9876 },
    price: 40000,
    pickupTime: '06:45',
    driverId: 'driver-2',
    passengers: [],
    status: 'INACTIVE'
  }
];

export const MOCK_COMPLAINTS: Complaint[] = [
  {
    id: 'c1',
    passengerId: 'pass-1',
    passengerName: 'Awa Traore',
    driverId: 'driver-1',
    driverName: 'Moussa Kouassi',
    trajetId: 't1',
    trajetName: 'Plateau - Angré',
    message: 'Le chauffeur conduit trop vite dans les virages.',
    date: '14/10/2023 08:30',
    status: 'OPEN'
  }
];

export const FORMULAS = [
  { id: 'MORNING', label: 'Départ matin (BUS) – Retour soir (autre)' },
  { id: 'EVENING', label: 'Départ matin (autre) – Retour soir (BUS)' },
  { id: 'BOTH', label: 'Départ matin (BUS) – Retour soir (BUS)' }
];