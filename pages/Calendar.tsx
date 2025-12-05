
import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, PlusCircle, Clock, CheckCircle2, X, AlertCircle } from 'lucide-react';
import { CalendarEvent, CalendarView, MedicationStatus } from '../types';

interface CalendarProps {
    events: CalendarEvent[];
    onAddEvent: (event: CalendarEvent) => void;
}

const Calendar: React.FC<CalendarProps> = ({ events, onAddEvent }) => {
  const [view, setView] = useState<CalendarView>('weekly');
  
  // Initialize with current system date to ensure it updates daily
  const [currentDate, setCurrentDate] = useState(new Date());
  
  // State for the user-selected specific day
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  const [isAdding, setIsAdding] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventTime, setNewEventTime] = useState('12:00');
  const [newEventDate, setNewEventDate] = useState(new Date().toISOString().split('T')[0]);

  // Generate days for Weekly View
  const getDaysInWeek = (date: Date) => {
      const days = [];
      // Clone date
      const start = new Date(date);
      // Set to nearest Sunday
      start.setDate(start.getDate() - start.getDay());
      
      for (let i = 0; i < 7; i++) {
          const d = new Date(start);
          d.setDate(start.getDate() + i);
          days.push(d);
      }
      return days;
  };

  const weekDays = getDaysInWeek(currentDate);

  // Navigation Handlers
  const handlePrev = () => {
      const newDate = new Date(currentDate);
      if (view === 'weekly') {
          newDate.setDate(newDate.getDate() - 7);
      } else {
          newDate.setMonth(newDate.getMonth() - 1);
      }
      setCurrentDate(newDate);
  };

  const handleNext = () => {
      const newDate = new Date(currentDate);
      if (view === 'weekly') {
          newDate.setDate(newDate.getDate() + 7);
      } else {
          newDate.setMonth(newDate.getMonth() + 1);
      }
      setCurrentDate(newDate);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      onAddEvent({
          id: Math.random().toString(36).substr(2, 9),
          title: newEventTitle,
          description: 'Custom Reminder',
          time: new Date(`2000-01-01T${newEventTime}`).toLocaleTimeString([], {hour: 'numeric', minute:'2-digit'}),
          date: newEventDate,
          type: 'reminder',
          completed: false
      });
      setIsAdding(false);
      setNewEventTitle('');
      setNewEventTime('12:00');
  };

  // Check current day status helper
  const getDayStatus = (d: Date) => {
      const dateStr = d.toISOString().split('T')[0];
      
      let hasTaken = false;
      let hasMissed = false;

      events.forEach(e => {
          if (e.type === 'medication') {
              // STRICT CHECK: Only look at history for medications.
              // Even for "Daily" meds, we only show dots if there is a recorded history entry for this date.
              if (e.history) {
                  const historyEntry = e.history.find(h => h.date === dateStr);
                  if (historyEntry) {
                      if (historyEntry.status === MedicationStatus.Taken) hasTaken = true;
                      if (historyEntry.status === MedicationStatus.Missed) hasMissed = true;
                  }
              }
          } else {
              // For normal reminders (non-recurring usually, or handled by date matching)
              if (e.date === dateStr) {
                  if (e.completed || e.status === MedicationStatus.Taken) hasTaken = true;
                  if (e.status === MedicationStatus.Missed) hasMissed = true;
              }
          }
      });

      return { hasTaken, hasMissed };
  };

  const formatHeaderDate = (date: Date) => {
      if (view === 'monthly') {
          return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      }
      const start = weekDays[0];
      const end = weekDays[6];
      // Handle year transition in weekly view range
      const endFormat = start.getFullYear() === end.getFullYear() 
        ? { month: 'short', day: 'numeric', year: 'numeric' } as const
        : { month: 'short', day: 'numeric', year: 'numeric' } as const;

      return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${end.toLocaleDateString('en-US', endFormat)}`;
  };
  
  const isSameDay = (d1: Date, d2: Date) => {
      return d1.getDate() === d2.getDate() && d1.getMonth() === d2.getMonth() && d1.getFullYear() === d2.getFullYear();
  };

  // Calculate days in month for Monthly View
  const getDaysInMonth = (date: Date) => {
      return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const daysInCurrentMonth = getDaysInMonth(currentDate);

  return (
    <div className="p-4 md:p-8 h-full flex flex-col md:flex-row gap-6 relative">
      
      {/* Left/Main Panel: Calendar Grid */}
      <div className="flex-1 flex flex-col">
        <div className="bg-surface rounded-3xl p-6 md:p-8 shadow-xl border border-border mb-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                <h2 className="text-3xl font-bold text-on-surface capitalize">
                    {formatHeaderDate(currentDate)}
                </h2>
                
                <div className="flex items-center gap-4">
                    <div className="bg-background p-1 rounded-lg flex border border-border">
                        <button 
                            onClick={() => setView('weekly')}
                            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${view === 'weekly' ? 'bg-surface text-on-surface shadow-sm' : 'text-muted hover:text-on-surface'}`}
                        >
                            Weekly
                        </button>
                        <button 
                             onClick={() => setView('monthly')}
                             className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${view === 'monthly' ? 'bg-surface text-on-surface shadow-sm' : 'text-muted hover:text-on-surface'}`}
                        >
                            Monthly
                        </button>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={handlePrev} className="p-2 bg-background border border-border text-muted hover:text-on-surface rounded-lg"><ChevronLeft size={20} /></button>
                        <button onClick={handleNext} className="p-2 bg-background border border-border text-muted hover:text-on-surface rounded-lg"><ChevronRight size={20} /></button>
                    </div>
                </div>
            </div>

            {/* Calendar Grid Visualization */}
            {view === 'weekly' ? (
                 <div className="grid grid-cols-7 gap-2 md:gap-4">
                    {weekDays.map((d) => {
                        const { hasTaken, hasMissed } = getDayStatus(d);
                        const isActive = isSameDay(d, selectedDate);
                        const dayName = d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
                        
                        return (
                        <div key={d.toISOString()} className="flex flex-col items-center gap-4">
                            <span className="text-muted text-xs md:text-sm font-medium tracking-wider">{dayName}</span>
                            <button 
                                onClick={() => setSelectedDate(d)}
                                className={`w-10 h-10 md:w-14 md:h-16 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all ${
                                isActive ? 'bg-primary text-white shadow-lg shadow-blue-500/30' : 'text-on-surface hover:bg-background border border-transparent hover:border-border'
                            }`}>
                                <span className="text-lg md:text-xl font-bold">{d.getDate()}</span>
                                <div className="flex gap-1 h-1.5">
                                    {(hasTaken || hasMissed) ? (
                                        <>
                                            {hasTaken && <div className="w-1.5 h-1.5 rounded-full bg-green-400 shadow-sm"></div>}
                                            {hasMissed && <div className="w-1.5 h-1.5 rounded-full bg-red-500 shadow-sm"></div>}
                                        </>
                                    ) : null}
                                </div>
                            </button>
                        </div>
                    )})}
                 </div>
            ) : (
                <div className="grid grid-cols-7 gap-2 md:gap-4 text-center">
                    {['SUN','MON','TUE','WED','THU','FRI','SAT'].map(d => (
                        <span key={d} className="text-muted text-xs font-bold py-4">{d}</span>
                    ))}
                    {/* Dynamic Monthly Grid */}
                    {Array.from({length: daysInCurrentMonth}, (_, i) => {
                        const d = new Date(currentDate.getFullYear(), currentDate.getMonth(), i + 1);
                        const { hasTaken, hasMissed } = getDayStatus(d);
                        const isSelected = isSameDay(d, selectedDate);
                        
                        return (
                        <div 
                            key={d.toISOString()} 
                            onClick={() => { setSelectedDate(d); setView('weekly'); setCurrentDate(d); }}
                            className={`aspect-square flex flex-col items-center justify-center rounded-xl text-sm hover:bg-background cursor-pointer transition-colors ${isSelected ? 'bg-primary text-white shadow-lg' : 'text-on-surface'}`}
                        >
                            {d.getDate()}
                            <div className="flex gap-1 mt-1 h-1">
                                {hasTaken && <div className="w-1 h-1 rounded-full bg-green-400"></div>}
                                {hasMissed && <div className="w-1 h-1 rounded-full bg-red-500"></div>}
                            </div>
                        </div>
                    )})}
                </div>
            )}
        </div>

        {/* Schedule List for Desktop (shows below grid on mobile, or separate on desktop) */}
        <div className="md:hidden">
             <ScheduleList 
                events={events} 
                selectedDate={selectedDate}
                onAdd={() => setIsAdding(true)} 
             />
        </div>
      </div>

      {/* Right Panel: Daily Schedule (Desktop Only) */}
      <div className="hidden md:block w-96 bg-surface rounded-3xl border border-border p-6 overflow-y-auto">
        <ScheduleList 
            events={events} 
            selectedDate={selectedDate}
            onAdd={() => setIsAdding(true)} 
        />
      </div>

      {/* Add Reminder Modal */}
      {isAdding && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/60 backdrop-blur-sm rounded-3xl">
              <div className="bg-surface p-6 rounded-2xl w-80 border border-border shadow-2xl">
                  <div className="flex justify-between items-center mb-4">
                      <h4 className="text-on-surface font-bold">New Reminder</h4>
                      <button onClick={() => setIsAdding(false)} className="text-muted hover:text-on-surface"><X size={20}/></button>
                  </div>
                  <form onSubmit={handleAddSubmit}>
                      <input 
                        type="text" 
                        placeholder="Reminder Title" 
                        className="w-full mb-3 p-2 rounded bg-background border border-border text-on-surface"
                        value={newEventTitle}
                        onChange={e => setNewEventTitle(e.target.value)}
                        required
                      />
                      <label className="text-xs text-muted mb-1 block">Date</label>
                      <input 
                        type="date"
                        className="w-full mb-3 p-2 rounded bg-background border border-border text-on-surface"
                        value={newEventDate}
                        onChange={e => setNewEventDate(e.target.value)}
                        required
                      />
                      <label className="text-xs text-muted mb-1 block">Time</label>
                      <input 
                        type="time" 
                        className="w-full mb-4 p-2 rounded bg-background border border-border text-on-surface"
                        value={newEventTime}
                        onChange={e => setNewEventTime(e.target.value)}
                        required
                      />
                      <button type="submit" className="w-full bg-primary py-2 rounded-lg text-white font-semibold hover:bg-blue-600">Add</button>
                  </form>
              </div>
          </div>
      )}
    </div>
  );
};

const ScheduleList = ({ events, selectedDate, onAdd }: { events: CalendarEvent[], selectedDate: Date, onAdd: () => void }) => {
    const dateStr = selectedDate.toISOString().split('T')[0];
    // Includes Weekday now
    const dateLabel = selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

    // FILTER LOGIC:
    // 1. If event has recurrence 'daily' -> show it.
    // 2. If event has specific date matching selected date -> show it.
    const filteredEvents = events.filter(event => {
        if (event.recurrence === 'daily' && event.type === 'medication') return true;
        return event.date === dateStr;
    });

    return (
    <>
        <h3 className="text-xl font-bold text-on-surface mb-6 capitalize">{dateLabel}</h3>
        <div className="space-y-4">
            {filteredEvents.length === 0 ? (
                <p className="text-muted text-center py-4">No events scheduled for today.</p>
            ) : filteredEvents.map((event) => {
                let icon = <Clock size={24} />;
                let colorClass = 'bg-blue-500/10 text-blue-500';
                let statusText = '';
                let containerClass = 'bg-background border-border';
                
                // Determine status for THIS specific day
                let currentDayStatus = event.status; // Default to current status (mostly for today)
                
                // If it's a medication with history, override status based on history for this date
                if (event.type === 'medication' && event.history) {
                    const historyEntry = event.history.find(h => h.date === dateStr);
                    if (historyEntry) {
                        currentDayStatus = historyEntry.status;
                    } else if (dateStr !== new Date().toISOString().split('T')[0]) {
                        // If checking a past/future date and no history, it's effectively pending or none
                        currentDayStatus = MedicationStatus.Pending;
                    }
                }

                if (event.type === 'medication') {
                    if (currentDayStatus === MedicationStatus.Taken) {
                         icon = <CheckCircle2 size={24} />;
                         colorClass = 'bg-green-500/10 text-green-500';
                         statusText = 'Taken';
                         containerClass = 'bg-green-500/5 border-green-500/20';
                    } else if (currentDayStatus === MedicationStatus.Missed) {
                        icon = <AlertCircle size={24} />;
                        colorClass = 'bg-red-500/10 text-red-500';
                        statusText = 'Missed';
                        containerClass = 'bg-red-500/5 border-red-500/20';
                    } else {
                        colorClass = 'bg-slate-500/10 text-slate-500';
                    }
                } else {
                    colorClass = 'bg-orange-500/10 text-orange-500';
                }

                return (
                    <div key={event.id} className={`p-4 rounded-2xl border hover:border-muted transition-colors group ${containerClass}`}>
                        <div className="flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${colorClass}`}>
                                {icon}
                            </div>
                            <div className="flex-1">
                                <h4 className={`text-on-surface font-bold text-lg leading-tight ${currentDayStatus === MedicationStatus.Taken ? 'line-through opacity-75' : ''}`}>
                                    {event.title}
                                </h4>
                                <p className="text-muted text-sm mt-1">{event.description}</p>
                                {event.recurrence === 'daily' && <p className="text-[10px] text-primary mt-1 font-bold">DAILY</p>}
                            </div>
                            <div className="flex flex-col items-end">
                                <div className="text-on-surface font-bold whitespace-nowrap">
                                    {event.time}
                                </div>
                                {statusText && (
                                    <span className={`text-[10px] font-bold uppercase tracking-wider mt-1 px-2 py-0.5 rounded-full ${
                                        currentDayStatus === MedicationStatus.Taken ? 'bg-green-500/20 text-green-600' : 'bg-red-500/20 text-red-500'
                                    }`}>
                                        {statusText}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
        <button 
            onClick={onAdd}
            className="w-full mt-8 py-4 rounded-xl bg-surface hover:bg-background text-primary font-semibold flex items-center justify-center gap-2 border border-dashed border-muted hover:border-primary transition-all"
        >
            <PlusCircle size={20} />
            Add Reminder
        </button>
    </>
    );
};

export default Calendar;
