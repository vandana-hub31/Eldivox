
import React, { useState, useEffect, useRef } from 'react';
import { User, Medication, MedicationStatus, ViewMode, CalendarEvent, EmergencyContact, UserSettings } from './types';
import { MOCK_USER, INITIAL_MEDICATIONS, EVENTS_OCT_26, EMERGENCY_CONTACTS } from './constants';
import Login from './pages/Login';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Calendar from './pages/Calendar';
import VoiceAssistant from './components/VoiceAssistant';
import SOS from './pages/SOS';
import Settings from './pages/Settings';
import AlarmOverlay from './components/AlarmOverlay';
import MedicationStats from './pages/MedicationStats';

// Extended user type for internal auth state
interface RegisteredUser extends User {
  password: string;
}

const App: React.FC = () => {
  // Navigation State
  const [currentView, setCurrentView] = useState<ViewMode>('dashboard');
  const [isVoiceOpen, setIsVoiceOpen] = useState(false);
  const [sosTriggered, setSosTriggered] = useState(false);

  // Helper to get today's date string safely
  const getTodayStr = () => new Date().toISOString().split('T')[0];

  // Data State
  const [medications, setMedications] = useState<Medication[]>(() => {
      try {
          const saved = localStorage.getItem('eldivox_medications');
          if (saved) {
              const parsedMeds: Medication[] = JSON.parse(saved);
              const today = getTodayStr();

              // CRITICAL: Daily Reset Logic
              // We iterate through saved meds. If a med is "daily", we check if it has a history entry for TODAY.
              // If not, we reset status to Pending (because it's a new day).
              return parsedMeds.map(med => {
                  if (med.frequency === 'daily') {
                      const todayHistory = med.history?.find(h => h.date === today);
                      if (todayHistory) {
                          // User already interacted with it today, keep that status
                          return { ...med, status: todayHistory.status };
                      } else {
                          // New day, no interaction yet -> Reset to Pending
                          return { ...med, status: MedicationStatus.Pending };
                      }
                  } else if (med.frequency === 'specific') {
                      // For specific dates, if the date matches today, check history.
                      // If the date is past, keep status.
                      if (med.specificDate === today) {
                          const todayHistory = med.history?.find(h => h.date === today);
                          return { ...med, status: todayHistory ? todayHistory.status : MedicationStatus.Pending };
                      }
                  }
                  return med;
              });
          }
      } catch (e) { console.error(e); }
      return INITIAL_MEDICATIONS;
  });

  const [events, setEvents] = useState<CalendarEvent[]>(EVENTS_OCT_26);
  const [contacts, setContacts] = useState<EmergencyContact[]>(EMERGENCY_CONTACTS);

  // Alarm State
  const [alarmItem, setAlarmItem] = useState<{
      type: 'medication' | 'reminder',
      data: Medication | CalendarEvent
  } | null>(null);
  
  const [lastTriggeredId, setLastTriggeredId] = useState<string | null>(null);
  
  // Track current date to handle midnight updates
  const [currentDateCheck, setCurrentDateCheck] = useState(getTodayStr());

  // Auth State - Initialize from LocalStorage
  const [registeredUsers, setRegisteredUsers] = useState<RegisteredUser[]>(() => {
    try {
        const saved = localStorage.getItem('eldivox_users');
        if (saved) {
            return JSON.parse(saved);
        }
    } catch (e) {
        console.error("Failed to parse users from local storage", e);
    }
    // Default user if storage is empty
    return [{ ...MOCK_USER, password: 'password123' }];
  });

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
      try {
          const saved = localStorage.getItem('eldivox_session');
          if (saved) {
              return JSON.parse(saved);
          }
      } catch (e) {
          console.error("Failed to parse session", e);
      }
      return null;
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
      return !!localStorage.getItem('eldivox_session');
  });
  
  const [loginError, setLoginError] = useState('');

  // Persist Medications
  useEffect(() => {
      localStorage.setItem('eldivox_medications', JSON.stringify(medications));
  }, [medications]);

  // Midnight/Day Change Check
  useEffect(() => {
      const checkDayChange = setInterval(() => {
          const nowToday = getTodayStr();
          if (nowToday !== currentDateCheck) {
              // Day has changed! Reset daily meds
              setCurrentDateCheck(nowToday);
              setMedications(prevMeds => prevMeds.map(med => {
                  if (med.frequency === 'daily') {
                      // Reset to Pending for the new day
                      return { ...med, status: MedicationStatus.Pending };
                  }
                  if (med.frequency === 'specific' && med.specificDate === nowToday) {
                      return { ...med, status: MedicationStatus.Pending };
                  }
                  return med;
              }));
          }
      }, 60000); // Check every minute

      return () => clearInterval(checkDayChange);
  }, [currentDateCheck]);


  // Apply Settings Effects (Theme, Text Size, etc.)
  useEffect(() => {
      if (currentUser?.settings) {
          const { darkMode, highContrast, largeText } = currentUser.settings;
          
          // Dark/Light Mode
          if (darkMode) {
              document.body.classList.remove('light-mode');
          } else {
              document.body.classList.add('light-mode');
          }

          // High Contrast
          if (highContrast) {
              document.body.classList.add('high-contrast');
          } else {
              document.body.classList.remove('high-contrast');
          }

          // Large Text
          if (largeText) {
              document.documentElement.classList.add('large-text');
          } else {
              document.documentElement.classList.remove('large-text');
          }
      }
  }, [currentUser?.settings]);

  // Check for Alarms (Medications & Events)
  useEffect(() => {
      if (!isAuthenticated) return;

      const checkAlarms = () => {
          const now = new Date();
          const currentTime = now.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit' });
          const currentDate = getTodayStr();

          // 1. Check Medications
          const dueMed = medications.find(m => 
              m.time === currentTime && 
              m.status === MedicationStatus.Pending
          );

          if (dueMed) {
              // Extra check for specific date
              if (dueMed.frequency === 'specific' && dueMed.specificDate !== currentDate) {
                  // Skip if date doesn't match
              } else {
                  if (dueMed.id !== lastTriggeredId) {
                      setAlarmItem({ type: 'medication', data: dueMed });
                      setLastTriggeredId(dueMed.id);
                      return; // Prioritize meds
                  }
              }
          }

          // 2. Check Calendar Events
          const dueEvent = events.find(e => {
              // Time matches
              if (e.time !== currentTime) return false;
              // Date matches if present
              if (e.date && e.date !== currentDate) return false;
              // Not completed
              if (e.completed) return false;
              
              return true;
          });

          if (dueEvent) {
              if (dueEvent.id !== lastTriggeredId) {
                  setAlarmItem({ type: 'reminder', data: dueEvent });
                  setLastTriggeredId(dueEvent.id);
              }
          }
      };

      // Check every 5 seconds
      const interval = setInterval(checkAlarms, 5000);
      return () => clearInterval(interval);
  }, [medications, events, lastTriggeredId, isAuthenticated]);


  const handleLogin = (email: string, pass: string) => {
    const user = registeredUsers.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === pass);
    if (user) {
        // Create session object (exclude password)
        const userSession = { 
            name: user.name, 
            email: user.email, 
            avatar: user.avatar,
            settings: user.settings || MOCK_USER.settings 
        };
        
        setCurrentUser(userSession);
        setIsAuthenticated(true);
        setLoginError('');
        setCurrentView('dashboard');
        
        localStorage.setItem('eldivox_session', JSON.stringify(userSession));
    } else {
        setLoginError('Invalid email or password.');
    }
  };

  const handleRegister = (name: string, email: string, pass: string, avatar: string, contact: Partial<EmergencyContact>) => {
    if (registeredUsers.some(u => u.email.toLowerCase() === email.toLowerCase())) {
        setLoginError('User already exists.');
        return;
    }

    const newUser: RegisteredUser = {
        name,
        email,
        avatar: avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random`,
        password: pass,
        settings: MOCK_USER.settings
    };

    const updatedUsers = [...registeredUsers, newUser];
    setRegisteredUsers(updatedUsers);
    localStorage.setItem('eldivox_users', JSON.stringify(updatedUsers));

    const newContact: EmergencyContact = {
        id: Math.random().toString(36).substr(2, 9),
        name: contact.name || 'Emergency Contact',
        relation: contact.relation || 'Friend',
        phone: contact.phone || '911',
        isPrimary: true
    };
    setContacts([newContact, ...contacts]);

    const userSession = { name: newUser.name, email: newUser.email, avatar: newUser.avatar, settings: newUser.settings };
    setCurrentUser(userSession);
    setIsAuthenticated(true);
    setLoginError('');
    setCurrentView('dashboard');
    localStorage.setItem('eldivox_session', JSON.stringify(userSession));
  };

  const handleLogout = () => {
      setIsAuthenticated(false);
      setCurrentUser(null);
      setCurrentView('dashboard');
      setLoginError('');
      localStorage.removeItem('eldivox_session');
      document.body.classList.remove('light-mode', 'high-contrast');
      document.documentElement.classList.remove('large-text');
  };

  const handleUpdateUser = (updates: Partial<User>) => {
      if (!currentUser) return;
      
      const updatedUserSession = { ...currentUser, ...updates };
      setCurrentUser(updatedUserSession);
      localStorage.setItem('eldivox_session', JSON.stringify(updatedUserSession));
      
      const updatedUsers = registeredUsers.map(u => 
        u.email.toLowerCase() === currentUser.email.toLowerCase() 
            ? { ...u, ...updates } 
            : u
      );
      setRegisteredUsers(updatedUsers);
      localStorage.setItem('eldivox_users', JSON.stringify(updatedUsers));
  };

  const handleUpdateSettings = (newSettings: Partial<UserSettings>) => {
      if (!currentUser) return;
      handleUpdateUser({
          settings: { ...currentUser.settings, ...newSettings }
      });
  };

  const handleUpdateMedication = (id: string, status: MedicationStatus) => {
    const today = getTodayStr();

    setMedications(meds => meds.map(m => {
      if (m.id === id) {
          // Log history
          const history = m.history ? [...m.history] : [];
          // Check if we already have an entry for today
          const existingIndex = history.findIndex(h => h.date === today);
          
          if (existingIndex >= 0) {
              history[existingIndex].status = status;
          } else {
              history.push({ date: today, status });
          }

          // Important: We update the medication's MAIN status property to reflect 
          // what was just clicked. This keeps the UI in sync for the current day.
          return { ...m, status, history };
      }
      return m;
    }));
  };

  const handleEditMedication = (id: string, updates: Partial<Medication>) => {
    setMedications(meds => meds.map(m => 
      m.id === id ? { ...m, ...updates } : m
    ));
  };

  const handleDeleteMedication = (id: string) => {
      setMedications(meds => meds.filter(m => m.id !== id));
  };

  const handleAddMedication = (partialMed: Partial<Medication>) => {
      const newMed: Medication = {
          id: Math.random().toString(36).substr(2, 9),
          name: partialMed.name || 'New Med',
          dosage: partialMed.dosage || '10mg',
          instructions: partialMed.instructions || 'As directed',
          nextDose: partialMed.nextDose || 'Today',
          time: partialMed.time || '08:00',
          status: MedicationStatus.Pending,
          history: [],
          iconType: partialMed.iconType || 'pill',
          image: partialMed.image,
          frequency: partialMed.frequency || 'daily',
          specificDate: partialMed.specificDate
      };
      setMedications([...medications, newMed]);
  };

  const handleAddEvent = (event: CalendarEvent) => {
      setEvents([...events, event]);
  };

  const handleAddContact = (contact: Omit<EmergencyContact, 'id'>) => {
      const newContact = { ...contact, id: Math.random().toString(36).substr(2, 9) };
      setContacts([...contacts, newContact]);
  };

  const handleEditContact = (id: string, updates: Partial<EmergencyContact>) => {
      setContacts(contacts.map(c => c.id === id ? { ...c, ...updates } : c));
  };

  const handleDeleteContact = (id: string) => {
      if (contacts.length <= 1) {
          alert("You must have at least one emergency contact for SOS to function.");
          return;
      }
      setContacts(contacts.filter(c => c.id !== id));
  };


  // Merge medications into calendar events dynamically
  const displayedEvents = [
      ...events,
      ...medications.map(med => {
          // Determine status for calendar display
          // Logic: If recurrence is daily, we generally show the CURRENT status for today's view.
          // For historical calendar views, the Calendar component handles finding the correct history entry.
          // This mapping is primarily for the current "active" list passed to Calendar.
          return {
            id: `med-${med.id}`,
            title: med.name,
            description: med.dosage,
            time: new Date(`2000-01-01T${med.time}`).toLocaleTimeString([], {hour: 'numeric', minute:'2-digit'}),
            type: 'medication' as const,
            completed: med.status === MedicationStatus.Taken,
            status: med.status,
            recurrence: med.frequency === 'daily' ? 'daily' : 'none' as const,
            date: med.frequency === 'specific' ? med.specificDate : undefined,
            history: med.history // Pass history so calendar can render past days correctly
          };
      })
  ];

  // Alarm Handlers
  const handleDismissAlarm = () => {
      if (!alarmItem) return;

      if (alarmItem.type === 'medication') {
           handleUpdateMedication((alarmItem.data as Medication).id, MedicationStatus.Taken);
      } else {
           // For reminders, mark as completed
           setEvents(evs => evs.map(e => 
               e.id === (alarmItem.data as CalendarEvent).id ? { ...e, completed: true } : e
           ));
      }
      setAlarmItem(null);
  };

  const handleSnoozeAlarm = () => {
      setAlarmItem(null);
  };

  if (!isAuthenticated || !currentUser) {
      return (
          <Login 
            onLogin={handleLogin} 
            onRegister={handleRegister} 
            loginError={loginError}
            setLoginError={setLoginError}
          />
      );
  }

  return (
    <>
      <Layout 
        user={currentUser} 
        currentView={currentView} 
        onChangeView={setCurrentView}
        onLogout={handleLogout}
        onVoiceClick={() => setIsVoiceOpen(true)}
      >
        {currentView === 'dashboard' && (
          <Dashboard 
            user={currentUser} 
            medications={medications}
            onUpdateMedication={handleUpdateMedication}
            onAddMedication={handleAddMedication}
            onEditMedication={handleEditMedication}
            onDeleteMedication={handleDeleteMedication}
          />
        )}
        {currentView === 'calendar' && (
            <Calendar events={displayedEvents} onAddEvent={handleAddEvent} />
        )}
        {currentView === 'medications' && (
            <MedicationStats 
                medications={medications}
            />
        )}
        {currentView === 'sos' && (
            <SOS 
                contacts={contacts} 
                autoStart={sosTriggered} 
                onCancelAutoStart={() => setSosTriggered(false)} 
            />
        )}
        {currentView === 'settings' && (
            <Settings 
                user={currentUser} 
                contacts={contacts}
                onUpdateUser={handleUpdateUser} 
                onUpdateSettings={handleUpdateSettings} 
                onAddContact={handleAddContact}
                onEditContact={handleEditContact}
                onDeleteContact={handleDeleteContact}
            />
        )}
      </Layout>

      <VoiceAssistant 
        isOpen={isVoiceOpen} 
        onClose={() => setIsVoiceOpen(false)}
        onTriggerSOS={() => {
            setIsVoiceOpen(false);
            setCurrentView('sos');
            setSosTriggered(true);
        }}
        volume={currentUser.settings.voiceVolume}
      />

      {alarmItem && (
          <AlarmOverlay 
            title={alarmItem.type === 'medication' ? (alarmItem.data as Medication).name : (alarmItem.data as CalendarEvent).title}
            subtitle={alarmItem.type === 'medication' ? (alarmItem.data as Medication).dosage : (alarmItem.data as CalendarEvent).description}
            type={alarmItem.type}
            iconType={alarmItem.type === 'medication' ? (alarmItem.data as Medication).iconType : undefined}
            onDismiss={handleDismissAlarm}
            onSnooze={handleSnoozeAlarm}
          />
      )}
    </>
  );
};

export default App;
