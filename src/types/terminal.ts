import { Timestamp } from 'firebase/firestore';

export type VesselStatus = 'Scheduled' | 'Berthing' | 'Loading/Unloading' | 'Departed';
export type YardZoneType = 'Dry Import' | 'Dry Export' | 'Reefer' | 'DG / Hazardous' | 'Empty Depot';
export type YardBlockStatus = 'Active' | 'Maintenance' | 'Full';
export type ContainerSizeType = '20GP' | '40GP' | '40HC' | '20RF' | '40RF' | '20OT';
export type CargoType = 'General Cargo' | 'Reefer' | 'Hazardous' | 'Empty';
export type ContainerStatus = 'Gate In' | 'In Yard' | 'On Vessel' | 'Gate Out' | 'Hold';
export type TransactionType = 'Gate In' | 'Gate Out' | 'Load to Vessel' | 'Discharge from Vessel' | 'Yard Shifting';
export type EirStatus = 'Verified' | 'Pending' | 'Flagged';
export type AdminRole = 'Super Admin' | 'Terminal Operator' | 'Gate Supervisor';

export interface Vessel {
  id: string;
  vesselCode: string;
  vesselName: string;
  shippingLine: string;
  voyageNo: string;
  berth: string;
  eta: string;
  etd: string;
  status: VesselStatus;
  ownerId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface YardBlock {
  id: string;
  blockCode: string;
  zoneType: YardZoneType;
  capacityTeu: number;
  occupiedTeu: number;
  craneAssigned: string;
  status: YardBlockStatus;
  ownerId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Container {
  id: string;
  containerNo: string;
  sizeType: ContainerSizeType;
  shippingLine: string;
  cargoType: CargoType;
  weightKg: number;
  yardBlock: string;
  bayRowTier: string;
  status: ContainerStatus;
  ownerId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface TerminalTransaction {
  id: string;
  txNumber: string;
  txType: TransactionType;
  containerNo: string;
  vesselCode: string;
  yardBlock: string;
  truckPlate: string;
  driverName: string;
  sealNo: string;
  eirStatus: EirStatus;
  notes: string;
  txDate: string;
  operatorEmail: string;
  ownerId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AdminUser {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  role: AdminRole;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

// Blueprint-synchronized validation patterns and volumetric bounds
export const BLUEPRINT_PATTERNS = {
  code: /^[A-Z0-9-]+$/,
  date: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
} as const;

export const BLUEPRINT_LIMITS = {
  vesselCode: { min: 2, max: 32 },
  vesselName: { min: 2, max: 100 },
  shippingLine: { min: 2, max: 80 },
  voyageNo: { min: 2, max: 32 },
  berth: { min: 2, max: 64 },
  etaEtd: { min: 10, max: 32 },
  blockCode: { min: 2, max: 24 },
  craneAssigned: { min: 2, max: 32 },
  capacityTeu: { min: 1, max: 5000 },
  occupiedTeu: { min: 0, max: 5000 },
  containerNo: { min: 4, max: 16 },
  weightKg: { min: 0, max: 45000 },
  bayRowTier: { min: 2, max: 24 },
  txNumber: { min: 4, max: 32 },
  truckPlate: { min: 0, max: 20 },
  driverName: { min: 0, max: 80 },
  sealNo: { min: 0, max: 32 },
  notes: { min: 0, max: 300 },
} as const;

export const VESSEL_STATUSES: VesselStatus[] = ['Scheduled', 'Berthing', 'Loading/Unloading', 'Departed'];
export const YARD_ZONE_TYPES: YardZoneType[] = ['Dry Import', 'Dry Export', 'Reefer', 'DG / Hazardous', 'Empty Depot'];
export const YARD_BLOCK_STATUSES: YardBlockStatus[] = ['Active', 'Maintenance', 'Full'];
export const CONTAINER_SIZE_TYPES: ContainerSizeType[] = ['20GP', '40GP', '40HC', '20RF', '40RF', '20OT'];
export const CARGO_TYPES: CargoType[] = ['General Cargo', 'Reefer', 'Hazardous', 'Empty'];
export const CONTAINER_STATUSES: ContainerStatus[] = ['Gate In', 'In Yard', 'On Vessel', 'Gate Out', 'Hold'];
export const TRANSACTION_TYPES: TransactionType[] = ['Gate In', 'Gate Out', 'Load to Vessel', 'Discharge from Vessel', 'Yard Shifting'];
export const EIR_STATUSES: EirStatus[] = ['Verified', 'Pending', 'Flagged'];
