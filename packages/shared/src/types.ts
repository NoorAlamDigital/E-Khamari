export type UserRole = 'farmer' | 'vet' | 'supplier' | 'rakhal' | 'buyer' | 'admin';
export type ThemePreference = 'light' | 'dark' | 'system';

export interface UserProfile {
  uid: string;
  name: string;
  phone: string;
  email?: string;
  role: UserRole;
  district?: string;
  upazila?: string;
  avatarUrl?: string;
  themePreference?: ThemePreference;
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

export interface CattleListing {
  id: string;
  qrCodeId: string;
  title: string;
  breed: CattleBreed;
  purpose: CattlePurpose;
  ageMonths: number;
  weightKg: number;
  priceBdt: number;
  location: string;
  sellerName: string;
  sellerPhone: string;
  vaccinated: boolean;
  dailyMilkLiters?: number;
}

export interface RakhalProfile {
  id: string;
  name: string;
  district: string;
  experienceYears: number;
  skills: string[];
  expectedSalaryBdt: number;
  available: boolean;
  phone: string;
}

export interface JobPosting {
  id: string;
  farmName: string;
  location: string;
  title: string;
  salaryBdt: number;
  accommodation: boolean;
  postedDate: string;
  requirements: string;
}

export interface VetProfile {
  id: string;
  name: string;
  specialty: string;
  qualification: string;
  experienceYears: number;
  feeBdt: number;
  availableOnline: boolean;
  rating: number;
}

export interface VetAppointment {
  id: string;
  vetId: string;
  vetName: string;
  mode: 'video' | 'audio';
  cattleTag: string;
  symptoms: string;
  scheduledDate: string;
  feeBdt: number;
  status: 'pending' | 'confirmed';
}
