
export interface UserSettings {
  darkMode: boolean;
  highContrast: boolean;
  largeText: boolean;
  notifications: boolean;
  voiceVolume: number;
}

export interface User {
  name: string;
  email: string;
  avatar: string;
  settings: UserSettings;
}

export enum MedicationStatus {
  Pending = 'pending',
  Taken = 'taken',
  Missed = 'missed',
}

export interface MedicationHistory {
    date: string; // YYYY-MM-DD
    status: MedicationStatus;
}

export interface Medication {
  id: string;
  name: string;
  dosage: string;
  instructions: string; // e.g., "1 tablet"
  nextDose: string; // e.g., "Today, 8:00 AM"
  time: string; // ISO time or just HH:MM string for sorting
  status: MedicationStatus;
  history?: MedicationHistory[]; // Track past status
  iconType: 'pill' | 'bottle' | 'injection';
  image?: string; // Optional Base64 string for medicine image
  frequency?: 'daily' | 'specific';
  specificDate?: string; // YYYY-MM-DD
}

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  time: string;
  date?: string; // YYYY-MM-DD format
  type: 'medication' | 'appointment' | 'reminder';
  completed: boolean;
  status?: MedicationStatus;
  recurrence?: 'daily' | 'none';
  history?: MedicationHistory[];
}

export interface EmergencyContact {
    id: string;
    name: string;
    relation: string;
    phone: string;
    isPrimary: boolean;
}

export type ViewMode = 'dashboard' | 'calendar' | 'medications' | 'settings' | 'login' | 'sos';
export type CalendarView = 'weekly' | 'monthly';
