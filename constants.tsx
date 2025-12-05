
import { Medication, MedicationStatus, CalendarEvent, User, EmergencyContact } from './types';
import { Pill, Stethoscope, Syringe, Tablets } from 'lucide-react';
import React from 'react';

export const MOCK_USER: User = {
  name: "Maria",
  email: "maria@eldivox.com",
  avatar: "https://picsum.photos/200/200",
  settings: {
      darkMode: true,
      highContrast: false,
      largeText: false,
      notifications: true,
      voiceVolume: 80
  }
};

// Start with empty array so only user-added meds exist
export const INITIAL_MEDICATIONS: Medication[] = [];

export const EVENTS_OCT_26: CalendarEvent[] = [];

// Empty by default to only show user-provided contacts
export const EMERGENCY_CONTACTS: EmergencyContact[] = [];

export const getMedIcon = (type: string) => {
  switch(type) {
    case 'pill': return <Pill className="w-6 h-6 text-primary" />;
    case 'bottle': return <Tablets className="w-6 h-6 text-primary" />;
    case 'injection': return <Syringe className="w-6 h-6 text-primary" />;
    default: return <Pill className="w-6 h-6 text-primary" />;
  }
};
