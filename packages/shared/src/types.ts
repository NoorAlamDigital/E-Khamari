export type UserRole = 'farmer' | 'vet' | 'supplier' | 'rakhal' | 'buyer' | 'admin';

export interface UserProfile {
  uid: string;
  name: string;
  phone: string;
  email?: string;
  role: UserRole;
  district?: string;
  upazila?: string;
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FarmProfile {
  id: string;
  ownerId: string;
  name: string;
  location: string;
  totalCattle: number;
  createdAt: string;
}

export type CattleBreed = 'local' | 'crossbred' | 'friesian' | 'sahiwal' | 'brahma' | 'other';
export type CattleGender = 'male' | 'female';
export type CattlePurpose = 'dairy' | 'beef' | 'breeding';

export interface CattleProfile {
  id: string;
  farmId: string;
  ownerId: string;
  qrCodeId: string;
  tagNumber: string;
  name?: string;
  breed: CattleBreed;
  gender: CattleGender;
  purpose: CattlePurpose;
  ageMonths: number;
  weightKg: number;
  dailyMilkLiters?: number;
  isPregnant?: boolean;
  healthStatus: 'healthy' | 'sick' | 'under_treatment';
  photoUrls: string[];
  createdAt: string;
  updatedAt: string;
}

export interface HealthRecord {
  id: string;
  cattleId: string;
  farmId: string;
  ownerId: string;
  type: 'vaccine' | 'deworming' | 'treatment' | 'checkup';
  title: string;
  notes?: string;
  date: string;
  nextDueDate?: string;
  vetName?: string;
  costBdt?: number;
}

export interface LedgerEntry {
  id: string;
  farmId: string;
  ownerId: string;
  type: 'income' | 'expense';
  category: 'feed' | 'medicine' | 'milk_sale' | 'cattle_sale' | 'labor' | 'equipment' | 'other';
  amountBdt: number;
  description: string;
  date: string;
}

export type FeedCategory = 'concentrate' | 'mineral' | 'fodder' | 'supplement';

export interface FeedProduct {
  id: string;
  name: string;
  category: FeedCategory;
  supplierName: string;
  supplierLocation: string;
  unit: string;
  regularPriceBdt: number;
  groupBuyPriceBdt: number;
  minGroupQty: number;
  joinedQty: number;
  deadline: string;
  inStock: boolean;
}

export type EquipmentCategory = 'milking' | 'chaff_cutter' | 'cooling' | 'mat' | 'pump' | 'other';

export interface EquipmentItem {
  id: string;
  name: string;
  category: EquipmentCategory;
  sellerName: string;
  location: string;
  priceBdt: number;
  warrantyMonths: number;
  inStock: boolean;
  description: string;
}
