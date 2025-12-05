
import React, { useState } from 'react';
import { Check, X, Edit2, Trash2, Sparkles } from 'lucide-react';
import { Medication, MedicationStatus } from '../types';
import { getMedIcon } from '../constants';

interface Props {
  med: Medication;
  onToggleStatus: (id: string, status: MedicationStatus) => void;
  onEdit: () => void;
  onDelete: () => void;
}

const MedicationCard: React.FC<Props> = ({ med, onToggleStatus, onEdit, onDelete }) => {
  const [feedback, setFeedback] = useState<'taken' | 'missed' | null>(null);

  const isTaken = med.status === MedicationStatus.Taken;
  const isMissed = med.status === MedicationStatus.Missed;

  const handleStatusClick = (status: MedicationStatus) => {
    // Trigger animation state
    setFeedback(status === MedicationStatus.Taken ? 'taken' : 'missed');
    
    // Perform actual update
    onToggleStatus(med.id, status);

    // Reset animation after it plays out (matches CSS duration)
    setTimeout(() => {
      setFeedback(null);
    }, 800);
  };

  return (
    <div className={`bg-surface p-6 rounded-2xl border flex flex-col h-full relative group overflow-hidden transition-all duration-300 ${
        feedback === 'taken' ? 'border-green-500 shadow-[0_0_20px_rgba(34,197,94,0.3)]' :
        feedback === 'missed' ? 'border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.3)]' :
        'border-border hover:border-primary/50 shadow-sm'
    }`}>
      
      {/* Animation Overlay */}
      {feedback && (
        <div className={`absolute inset-0 z-20 flex items-center justify-center backdrop-blur-sm transition-all duration-300 animate-in fade-in zoom-in-90 ${
            feedback === 'taken' ? 'bg-green-500/10' : 'bg-red-500/10'
        }`}>
            <div className={`p-4 rounded-full shadow-2xl scale-0 animate-in zoom-in duration-300 slide-in-from-bottom-4 ${
                feedback === 'taken' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
            }`}>
                {feedback === 'taken' ? <Check size={48} strokeWidth={3} /> : <X size={48} strokeWidth={3} />}
            </div>
            {feedback === 'taken' && (
                <div className="absolute inset-0 pointer-events-none">
                     <Sparkles className="absolute top-1/4 left-1/4 text-green-400 w-6 h-6 animate-ping" style={{animationDelay: '0.1s'}}/>
                     <Sparkles className="absolute bottom-1/4 right-1/4 text-green-400 w-8 h-8 animate-ping" style={{animationDelay: '0.2s'}}/>
                </div>
            )}
        </div>
      )}

      <div className="flex items-start gap-4 mb-4 relative z-10">
        <div className={`rounded-xl border transition-colors duration-300 overflow-hidden flex-shrink-0 w-12 h-12 flex items-center justify-center ${
            isTaken ? 'bg-green-500/10 border-green-500/20' : 
            isMissed ? 'bg-red-500/10 border-red-500/20' : 
            'bg-background border-border'
        }`}>
          {med.image ? (
            <img src={med.image} alt={med.name} className="w-full h-full object-cover" />
          ) : (
            getMedIcon(med.iconType)
          )}
        </div>
        <div>
          <h3 className={`text-xl font-bold transition-colors ${
              isTaken ? 'text-green-500 line-through decoration-2' : 
              isMissed ? 'text-red-500' : 'text-on-surface'
          }`}>
              {med.name}
          </h3>
          <p className="text-muted text-sm mt-1">
            Dosage: <span className="text-on-surface">{med.dosage}, {med.instructions}</span>
          </p>
          <p className="text-muted text-sm">
            Next Dose: <span className="text-on-surface font-medium">{med.nextDose}</span>
          </p>
        </div>
      </div>

      <div className="mt-auto pt-4 border-t border-border relative z-10">
        <div className="flex justify-between items-center mb-4">
            <button 
                onClick={() => handleStatusClick(MedicationStatus.Taken)}
                className={`flex flex-col items-center group/btn transition-transform active:scale-95 outline-none`}
            >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-1 transition-all duration-300 ${
                    isTaken 
                    ? 'bg-green-500 text-white shadow-lg scale-110' 
                    : 'bg-background border border-border text-muted group-hover/btn:bg-green-500/20 group-hover/btn:text-green-500 group-hover/btn:border-green-500/50'
                }`}>
                    <Check size={20} />
                </div>
                <span className={`text-xs font-medium transition-colors ${isTaken ? 'text-green-500' : 'text-muted group-hover/btn:text-green-500'}`}>Taken</span>
            </button>

            <button 
                onClick={() => handleStatusClick(MedicationStatus.Missed)}
                className={`flex flex-col items-center group/btn transition-transform active:scale-95 outline-none`}
            >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-1 transition-all duration-300 ${
                    isMissed 
                    ? 'bg-orange-500 text-white shadow-lg scale-110' 
                    : 'bg-background border border-border text-muted group-hover/btn:bg-orange-500/20 group-hover/btn:text-orange-500 group-hover/btn:border-orange-500/50'
                }`}>
                    <X size={20} />
                </div>
                <span className={`text-xs font-medium transition-colors ${isMissed ? 'text-orange-500' : 'text-muted group-hover/btn:text-orange-500'}`}>Missed</span>
            </button>
        </div>

        <div className="flex justify-end gap-4">
            <button 
                onClick={onEdit} 
                className="text-muted hover:text-primary p-2 hover:bg-primary/10 rounded-lg transition-colors"
                title="Edit Medication"
            >
                <Edit2 size={16} />
            </button>
            <button 
                onClick={onDelete} 
                className="text-muted hover:text-red-400 p-2 hover:bg-red-400/10 rounded-lg transition-colors"
                title="Delete Medication"
            >
                <Trash2 size={16} />
            </button>
        </div>
      </div>
    </div>
  );
};

export default MedicationCard;
