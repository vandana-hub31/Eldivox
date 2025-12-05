
import React, { useState, useEffect } from 'react';
import { Plus, X, Save, Calendar as CalendarIcon, Repeat, AlertTriangle, Mic, Loader2, Camera, Upload } from 'lucide-react';
import { Medication, MedicationStatus, User } from '../types';
import MedicationCard from '../components/MedicationCard';

interface DashboardProps {
  user: User;
  medications: Medication[];
  onUpdateMedication: (id: string, status: MedicationStatus) => void;
  onAddMedication: (med: Partial<Medication>) => void;
  onEditMedication: (id: string, med: Partial<Medication>) => void;
  onDeleteMedication: (id: string) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ 
    user, 
    medications, 
    onUpdateMedication, 
    onAddMedication,
    onEditMedication,
    onDeleteMedication
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{id: string, name: string} | null>(null);
  
  // Voice Input State
  const [listeningField, setListeningField] = useState<string | null>(null);

  // Expanded form state
  const [formData, setFormData] = useState({ 
      name: '', 
      dosage: '', 
      instructions: '',
      time: '08:00',
      frequency: 'daily', // 'daily' | 'specific'
      date: new Date().toISOString().split('T')[0],
      image: '' as string
  });
  
  const [greeting, setGreeting] = useState('Good Morning');

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) setGreeting('Good Morning');
    else if (hour >= 12 && hour < 18) setGreeting('Good Afternoon');
    else setGreeting('Good Evening');
  }, []);

  const handleOpenAdd = () => {
      setEditingId(null);
      setFormData({ 
          name: '', 
          dosage: '', 
          instructions: '',
          time: '08:00',
          frequency: 'daily',
          date: new Date().toISOString().split('T')[0],
          image: ''
      });
      setIsModalOpen(true);
  };

  const handleOpenEdit = (med: Medication) => {
      setEditingId(med.id);
      setFormData({ 
          name: med.name, 
          dosage: med.dosage, 
          instructions: med.instructions,
          time: med.time,
          frequency: med.frequency || 'daily', 
          date: med.specificDate || new Date().toISOString().split('T')[0],
          image: med.image || ''
      });
      setIsModalOpen(true);
  };

  const handleDeleteRequest = (id: string, name: string) => {
      setDeleteConfirm({ id, name });
  };

  const confirmDelete = () => {
      if (deleteConfirm) {
          onDeleteMedication(deleteConfirm.id);
          setDeleteConfirm(null);
      }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, image: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleVoiceInput = (field: keyof typeof formData) => {
    // Check browser support
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
        alert("Voice dictation is not supported in this browser. Please type manually.");
        return;
    }

    if (listeningField === field) {
        // Stop if already listening
        setListeningField(null);
        return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
        setListeningField(field);
    };

    recognition.onend = () => {
        setListeningField(null);
    };

    recognition.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
        setListeningField(null);
        
        if (event.error === 'not-allowed' || event.error === 'permission-denied') {
            alert("Microphone access was denied. Please check your browser settings to allow microphone access for this site.");
        }
    };

    recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        // Capitalize first letter
        const formattedTranscript = transcript.charAt(0).toUpperCase() + transcript.slice(1);
        
        setFormData(prev => ({
            ...prev,
            [field]: formattedTranscript.replace(/\.$/, "") // Remove trailing period if any
        }));
    };

    try {
        recognition.start();
    } catch (e) {
        console.error("Failed to start recognition", e);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Format Time
    const timeStr = new Date(`2000-01-01T${formData.time}`).toLocaleTimeString([], {hour: 'numeric', minute:'2-digit'});
    
    // Determine Next Dose String
    let nextDoseLabel = '';
    if (formData.frequency === 'specific') {
        const parts = formData.date.split('-');
        const userDate = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        nextDoseLabel = `${userDate.toLocaleDateString('en-US', {month: 'short', day: 'numeric'})}, ${timeStr}`;
    } else {
        nextDoseLabel = `Today, ${timeStr}`;
    }

    const medData: Partial<Medication> = {
        name: formData.name,
        dosage: formData.dosage,
        instructions: formData.instructions || 'As directed',
        time: formData.time,
        iconType: 'pill' as const,
        nextDose: nextDoseLabel,
        image: formData.image,
        frequency: formData.frequency as 'daily' | 'specific',
        specificDate: formData.frequency === 'specific' ? formData.date : undefined
    };

    if (editingId) {
        onEditMedication(editingId, medData);
    } else {
        onAddMedication(medData);
    }

    setIsModalOpen(false);
  };

  // Helper widget component
  const ActionWidget = ({ icon: Icon, title, subtitle, color, onClick }: any) => (
      <button 
        onClick={onClick}
        className="relative overflow-hidden group p-6 rounded-2xl bg-surface border border-border hover:border-muted transition-all text-left flex flex-col justify-between h-40 shadow-lg w-full"
      >
          <div className={`absolute top-0 right-0 p-24 rounded-full opacity-10 translate-x-8 -translate-y-8 transition-transform group-hover:scale-110 ${color}`}></div>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${color.replace('bg-', 'bg-opacity-20 text-').replace('500', '400')} bg-white/10`}>
              <Icon size={24} />
          </div>
          <div>
              <h3 className="text-lg font-bold text-on-surface mb-1">{title}</h3>
              <p className="text-muted text-sm">{subtitle}</p>
          </div>
          <div className="absolute bottom-6 right-6 opacity-0 group-hover:opacity-100 transition-opacity transform translate-x-2 group-hover:translate-x-0">
              <div className="bg-primary/20 p-2 rounded-full">
                  <Plus size={16} className="text-primary" />
              </div>
          </div>
      </button>
  );

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto relative">
      <div className="mb-10">
        <h1 className="text-3xl md:text-4xl font-bold text-on-surface mb-2">{greeting}, {user.name}!</h1>
        <p className="text-muted">Here is your medication schedule for today.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Main Content: Medications List */}
        <div className="lg:col-span-3 space-y-8">
            <section>
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-semibold text-on-surface">Your Active Medicines</h2>
                    <span className="text-sm text-muted bg-surface border border-border px-3 py-1 rounded-full">{medications.length} Prescriptions</span>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {medications.map(med => (
                    <MedicationCard 
                        key={med.id} 
                        med={med} 
                        onToggleStatus={onUpdateMedication}
                        onEdit={() => handleOpenEdit(med)}
                        onDelete={() => handleDeleteRequest(med.id, med.name)}
                    />
                ))}
                </div>
            </section>
        </div>

        {/* Sidebar: Widgets */}
        <div className="space-y-6">
            <h2 className="text-xl font-semibold text-on-surface mb-6">Quick Actions</h2>
            
            <ActionWidget 
                icon={Plus}
                title="Add Medicine"
                subtitle="New prescription?"
                color="bg-blue-500"
                onClick={handleOpenAdd}
            />
        </div>

      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-surface border border-border rounded-3xl p-8 w-full max-w-sm shadow-2xl text-center transform scale-100 transition-all">
                <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                    <AlertTriangle size={32} className="text-red-500" />
                </div>
                <h3 className="text-2xl font-bold text-on-surface mb-2">Delete Medication?</h3>
                <p className="text-muted mb-8">
                    Are you sure you want to remove <span className="text-on-surface font-bold">{deleteConfirm.name}</span>?
                    <br/>This action cannot be undone.
                </p>
                <div className="flex gap-3">
                    <button
                        onClick={() => setDeleteConfirm(null)}
                        className="flex-1 py-3 rounded-xl bg-slate-700/50 hover:bg-slate-700 text-on-surface font-semibold transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={confirmDelete}
                        className="flex-1 py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold shadow-lg shadow-red-500/20 transition-colors"
                    >
                        Yes, Delete
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* Add/Edit Medication Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
            <div className="bg-surface border border-border rounded-3xl p-8 w-full max-w-md shadow-2xl my-auto">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-2xl font-bold text-on-surface">{editingId ? 'Edit Medication' : 'Add Medication'}</h3>
                    <button onClick={() => setIsModalOpen(false)} className="text-muted hover:text-on-surface">
                        <X size={24} />
                    </button>
                </div>
                <form onSubmit={handleSubmit} className="space-y-4">
                    
                    {/* Image Upload */}
                    <div className="flex justify-center mb-6">
                        <label className="relative cursor-pointer group">
                            <div className="w-24 h-24 rounded-2xl bg-background border-2 border-dashed border-muted flex items-center justify-center overflow-hidden transition-colors group-hover:border-primary">
                                {formData.image ? (
                                    <img src={formData.image} alt="Medicine" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="flex flex-col items-center gap-1 text-muted">
                                        <Camera size={24} className="group-hover:text-primary transition-colors" />
                                        <span className="text-[10px] uppercase font-bold">Add Photo</span>
                                    </div>
                                )}
                            </div>
                            <div className="absolute -bottom-2 -right-2 bg-primary p-2 rounded-full shadow-lg">
                                <Upload size={14} className="text-white" />
                            </div>
                            <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                        </label>
                    </div>

                    {/* Basic Info */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-muted mb-1">Name</label>
                            <div className="relative">
                                <input 
                                    type="text" 
                                    required
                                    className="w-full bg-background border border-border rounded-xl p-3 pr-10 text-on-surface focus:border-primary outline-none"
                                    placeholder="Lisinopril"
                                    value={formData.name}
                                    onChange={e => setFormData({...formData, name: e.target.value})}
                                />
                                <button 
                                    type="button"
                                    onClick={() => handleVoiceInput('name')}
                                    className={`absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full transition-colors ${
                                        listeningField === 'name' ? 'bg-red-500 text-white animate-pulse' : 'text-muted hover:text-primary hover:bg-surface'
                                    }`}
                                >
                                    {listeningField === 'name' ? <Loader2 size={16} className="animate-spin" /> : <Mic size={16} />}
                                </button>
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-muted mb-1">Dosage</label>
                            <div className="relative">
                                <input 
                                    type="text" 
                                    required
                                    className="w-full bg-background border border-border rounded-xl p-3 pr-10 text-on-surface focus:border-primary outline-none"
                                    placeholder="10mg"
                                    value={formData.dosage}
                                    onChange={e => setFormData({...formData, dosage: e.target.value})}
                                />
                                <button 
                                    type="button"
                                    onClick={() => handleVoiceInput('dosage')}
                                    className={`absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full transition-colors ${
                                        listeningField === 'dosage' ? 'bg-red-500 text-white animate-pulse' : 'text-muted hover:text-primary hover:bg-surface'
                                    }`}
                                >
                                    {listeningField === 'dosage' ? <Loader2 size={16} className="animate-spin" /> : <Mic size={16} />}
                                </button>
                            </div>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-muted mb-1">Instructions</label>
                        <div className="relative">
                            <input 
                                type="text" 
                                className="w-full bg-background border border-border rounded-xl p-3 pr-10 text-on-surface focus:border-primary outline-none"
                                placeholder="e.g. Take with food, 1 tablet"
                                value={formData.instructions}
                                onChange={e => setFormData({...formData, instructions: e.target.value})}
                            />
                            <button 
                                type="button"
                                onClick={() => handleVoiceInput('instructions')}
                                className={`absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full transition-colors ${
                                    listeningField === 'instructions' ? 'bg-red-500 text-white animate-pulse' : 'text-muted hover:text-primary hover:bg-surface'
                                }`}
                            >
                                {listeningField === 'instructions' ? <Loader2 size={16} className="animate-spin" /> : <Mic size={16} />}
                            </button>
                        </div>
                    </div>

                    {/* Frequency & Time Section */}
                    <div className="bg-background/50 p-4 rounded-xl border border-border space-y-4">
                        <h4 className="text-sm font-bold text-on-surface flex items-center gap-2">
                            <CalendarIcon size={16} className="text-primary" />
                            Schedule
                        </h4>
                        
                        <div>
                            <label className="block text-xs font-medium text-muted mb-2 uppercase tracking-wide">Frequency</label>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => setFormData({...formData, frequency: 'daily'})}
                                    className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                                        formData.frequency === 'daily' 
                                        ? 'bg-primary text-white shadow-lg shadow-blue-500/20' 
                                        : 'bg-background border border-border text-muted hover:text-on-surface'
                                    }`}
                                >
                                    <Repeat size={16} />
                                    Every Day
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setFormData({...formData, frequency: 'specific'})}
                                    className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                                        formData.frequency === 'specific' 
                                        ? 'bg-primary text-white shadow-lg shadow-blue-500/20' 
                                        : 'bg-background border border-border text-muted hover:text-on-surface'
                                    }`}
                                >
                                    <CalendarIcon size={16} />
                                    Specific Date
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-medium text-muted mb-1 uppercase tracking-wide">Time</label>
                                <input 
                                    type="time" 
                                    required
                                    className="w-full bg-surface border border-border rounded-lg p-2.5 text-on-surface focus:border-primary outline-none"
                                    value={formData.time}
                                    onChange={e => setFormData({...formData, time: e.target.value})}
                                />
                            </div>
                            
                            {formData.frequency === 'specific' && (
                                <div>
                                    <label className="block text-xs font-medium text-muted mb-1 uppercase tracking-wide">Date</label>
                                    <input 
                                        type="date" 
                                        required
                                        className="w-full bg-surface border border-border rounded-lg p-2.5 text-on-surface focus:border-primary outline-none"
                                        value={formData.date}
                                        onChange={e => setFormData({...formData, date: e.target.value})}
                                    />
                                </div>
                            )}
                        </div>
                    </div>

                    <button type="submit" className="w-full bg-primary hover:bg-blue-600 text-white py-3 rounded-xl font-bold mt-4 flex items-center justify-center gap-2 transition-transform active:scale-[0.98]">
                        <Save size={20} />
                        {editingId ? 'Update Prescription' : 'Save Prescription'}
                    </button>
                </form>
            </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
