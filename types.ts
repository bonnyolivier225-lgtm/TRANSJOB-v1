
export enum UserRole {
  CHAUFFEUR = 'CHAUFFEUR',
  PASSAGER = 'PASSAGER',
  SUPERVISEUR = 'SUPERVISEUR',
  ADMINISTRATEUR = 'ADMINISTRATEUR'
}

export interface GPSPoint {
  lat: number;
  lng: number;
}

export interface User {
  id: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  status: 'PENDING' | 'VALIDATED' | 'SUSPENDED' | 'BLACKLISTED';
  entryDate?: string;
  idPhotoUrl?: string; 
  
  // Documents Chauffeur
  licenseRectoUrl?: string;
  licenseVersoUrl?: string;
  grayCardRectoUrl?: string;
  grayCardVersoUrl?: string;
  insurancePhotoUrl?: string;
  techVisitPhotoUrl?: string;

  // Documents Passager
  idCardRectoUrl?: string;
  idCardVersoUrl?: string;
  
  vehicleInfo?: {
    plate: string;
    insuranceExpiry: string; 
    techVisitExpiry: string;
  };

  // Données du Badge QR
  qrCodeData?: {
    signature: string;
    issueMonth: number;
    issueYear: number;
    validTrajetIds: string[];
    generatedAt: number;
    status: string;
  };
}

export interface Trajet {
  id: string;
  name: string;
  startPoint: string;
  startGPS: GPSPoint;
  endPoint: string;
  endGPS: GPSPoint;
  price: number; // En CFA
  pickupTime: string; 
  driverId?: string;
  passengers: string[]; 
  status: 'INACTIVE' | 'ACTIVE' | 'UNAVAILABLE' | 'COMPLETED';
  currentPos?: { x: number; y: number }; 
}

export interface Complaint {
  id: string;
  passengerId: string;
  passengerName: string;
  driverId: string;
  driverName: string;
  trajetId: string;
  trajetName: string;
  message: string;
  date: string;
  status: 'OPEN' | 'RESOLVED';
}

export interface Emergency {
  id: string;
  driverId: string;
  driverName: string;
  trajetId?: string;
  type: 'BREAKDOWN' | 'UNAVAILABLE';
  message: string;
  timestamp: number;
  active: boolean;
}