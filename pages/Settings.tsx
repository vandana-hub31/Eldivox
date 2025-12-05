
import React, { useState, useEffect } from 'react';
import { User as UserIcon, Bell, Moon, Volume2, Type, Edit2, Check, X, Camera, Phone, UserPlus, Trash2, ShieldAlert } from 'lucide-react';
import { User, UserSettings, EmergencyContact } from '../types';

interface SettingsProps {
    user: User;
    contacts: EmergencyContact[];
    onUpdateUser: (updates: Partial<User>) => void;
    onUpdateSettings: (settings: Partial<UserSettings>) => void;
    onAddContact: (contact: Omit<EmergencyContact, 'id'>) => void;
    onEditContact: (id: string, updates: Partial<EmergencyContact>) => void;
    onDeleteContact: (id: string) => void;
}

const Settings: React.FC<SettingsProps> = ({ 
    user, 
    contacts, 
    onUpdateUser, 
    onUpdateSettings,
    onAddContact,
    onEditContact,
    onDeleteContact
}) => {
    const settings = user.settings;
    
    // Profile Edit State
    const [isEditing, setIsEditing] = useState(false);
    const [editName, setEditName] = useState(user.name);

    // Contact Modal State
    const [isContactModalOpen, setIsContactModalOpen] = useState(false);
    const [editingContactId, setEditingContactId] = useState<string | null>(null);
    const [contactForm, setContactForm] = useState({ name: '', relation: '', phone: '' });

    useEffect(() => {
        setEditName(user.name);
    }, [user.name]);

    const handleSaveName = () => {
        onUpdateUser({ name: editName });
        setIsEditing(false);
    };

    const handleCancelEdit = () => {
        setEditName(user.name);
        setIsEditing(false);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
            onUpdateUser({ avatar: reader.result as string });
          };
          reader.readAsDataURL(file);
        }
    };

    // Contact Handlers
    const handleOpenAddContact = () => {
        setEditingContactId(null);
        setContactForm({ name: '', relation: '', phone: '' });
        setIsContactModalOpen(true);
    };

    const handleOpenEditContact = (contact: EmergencyContact) => {
        setEditingContactId(contact.id);
        setContactForm({ name: contact.name, relation: contact.relation, phone: contact.phone });
        setIsContactModalOpen(true);
    };

    const handleContactSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingContactId) {
            onEditContact(editingContactId, contactForm);
        } else {
            onAddContact({ ...contactForm, isPrimary: contacts.length === 0 });
        }
        setIsContactModalOpen(false);
    };

    const Toggle = ({ checked, onChange }: { checked: boolean, onChange: (v: boolean) => void }) => (
        <button 
            onClick={() => onChange(!checked)}
            className={`w-12 h-6 rounded-full relative transition-colors ${checked ? 'bg-primary' : 'bg-slate-700'}`}
        >
            <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${checked ? 'left-7' : 'left-1'}`}></div>
        </button>
    );

    return (
        <div className="p-6 md:p-10 max-w-4xl mx-auto">
            <h1 className="text-3xl font-bold text-on-surface mb-8">Settings</h1>

            <div className="space-y-6">
                {/* Profile Section */}
                <section className="bg-surface p-6 rounded-2xl border border-border">
                    <h2 className="text-xl font-semibold text-on-surface mb-4 flex items-center gap-2">
                        <UserIcon className="text-primary" size={24} />
                        Profile Settings
                    </h2>
                    <div className="flex items-center gap-6 mb-6">
                        <div className="relative group cursor-pointer">
                            <div className="w-20 h-20 rounded-full bg-slate-700 flex items-center justify-center text-2xl overflow-hidden border-2 border-transparent group-hover:border-primary transition-colors">
                                <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
                            </div>
                            <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <Camera size={20} className="text-white" />
                            </div>
                            <input 
                                type="file" 
                                accept="image/*"
                                onChange={handleFileChange}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                        </div>
                        
                        <div className="flex-1">
                            {isEditing ? (
                                <div className="flex items-center gap-2">
                                    <input 
                                        type="text" 
                                        value={editName}
                                        onChange={(e) => setEditName(e.target.value)}
                                        className="bg-background border border-border text-on-surface px-3 py-2 rounded-lg outline-none focus:border-primary w-full max-w-xs"
                                        autoFocus
                                    />
                                    <button onClick={handleSaveName} className="p-2 bg-green-600 hover:bg-green-500 text-white rounded-lg">
                                        <Check size={16} />
                                    </button>
                                    <button onClick={handleCancelEdit} className="p-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg">
                                        <X size={16} />
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <p className="text-on-surface font-bold text-lg">{user.name}</p>
                                    <p className="text-muted">{user.email}</p>
                                </>
                            )}
                        </div>
                        {!isEditing && (
                            <button 
                                onClick={() => setIsEditing(true)}
                                className="text-primary hover:text-blue-300 font-medium flex items-center gap-2 px-3 py-2 hover:bg-slate-700/50 rounded-lg transition-colors"
                            >
                                <Edit2 size={16} />
                                <span>Edit Name</span>
                            </button>
                        )}
                    </div>
                </section>

                {/* Emergency Contacts Section */}
                <section className="bg-surface p-6 rounded-2xl border border-border">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-xl font-semibold text-on-surface flex items-center gap-2">
                            <ShieldAlert className="text-red-500" size={24} />
                            Emergency Contacts
                        </h2>
                        <button 
                            onClick={handleOpenAddContact}
                            className="text-primary hover:text-blue-300 font-medium flex items-center gap-2 px-3 py-2 hover:bg-slate-700/50 rounded-lg transition-colors"
                        >
                            <UserPlus size={18} />
                            <span>Add Contact</span>
                        </button>
                    </div>
                    
                    <div className="space-y-3">
                        {contacts.map((contact) => (
                            <div key={contact.id} className="flex items-center justify-between bg-background p-4 rounded-xl border border-border">
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center text-red-500">
                                        <Phone size={20} />
                                    </div>
                                    <div>
                                        <p className="text-on-surface font-bold">{contact.name}</p>
                                        <div className="flex items-center gap-2 text-sm text-muted">
                                            <span>{contact.relation}</span>
                                            <span>•</span>
                                            <span>{contact.phone}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <button 
                                        onClick={() => handleOpenEditContact(contact)}
                                        className="p-2 text-muted hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                                    >
                                        <Edit2 size={16} />
                                    </button>
                                    <button 
                                        onClick={() => onDeleteContact(contact.id)}
                                        disabled={contacts.length <= 1}
                                        className={`p-2 rounded-lg transition-colors ${
                                            contacts.length <= 1 
                                            ? 'text-slate-600 cursor-not-allowed' 
                                            : 'text-muted hover:text-red-500 hover:bg-red-500/10'
                                        }`}
                                        title={contacts.length <= 1 ? "At least one contact is required" : "Delete Contact"}
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Display & Appearance */}
                <section className="bg-surface p-6 rounded-2xl border border-border">
                    <h2 className="text-xl font-semibold text-on-surface mb-4 flex items-center gap-2">
                        <Moon className="text-purple-400" size={24} />
                        Display & Appearance
                    </h2>
                    <div className="space-y-4">
                         <div className="flex items-center justify-between">
                            <div>
                                <p className="text-on-surface font-medium">Dark Mode</p>
                                <p className="text-muted text-sm">Switch between light and dark themes</p>
                            </div>
                            <Toggle checked={settings.darkMode} onChange={(v) => onUpdateSettings({ darkMode: v })} />
                        </div>
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-on-surface font-medium">High Contrast Mode</p>
                                <p className="text-muted text-sm">Increase contrast for better visibility</p>
                            </div>
                            <Toggle checked={settings.highContrast} onChange={(v) => onUpdateSettings({ highContrast: v })} />
                        </div>
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-on-surface font-medium">Large Text</p>
                                <p className="text-muted text-sm">Increase font size across the app</p>
                            </div>
                            <Toggle checked={settings.largeText} onChange={(v) => onUpdateSettings({ largeText: v })} />
                        </div>
                    </div>
                </section>

                {/* Notifications & Sound */}
                <section className="bg-surface p-6 rounded-2xl border border-border">
                     <h2 className="text-xl font-semibold text-on-surface mb-4 flex items-center gap-2">
                        <Bell className="text-orange-400" size={24} />
                        Notifications & Sound
                    </h2>
                    <div className="space-y-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-on-surface font-medium">Push Notifications</p>
                                <p className="text-muted text-sm">Receive alerts for medications</p>
                            </div>
                            <Toggle checked={settings.notifications} onChange={(v) => onUpdateSettings({ notifications: v })} />
                        </div>
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <p className="text-on-surface font-medium flex items-center gap-2"><Volume2 size={16} /> Voice Assistant Volume</p>
                                <span className="text-muted">{settings.voiceVolume}%</span>
                            </div>
                            <input 
                                type="range" 
                                min="0" 
                                max="100" 
                                value={settings.voiceVolume} 
                                onChange={(e) => onUpdateSettings({ voiceVolume: parseInt(e.target.value) })}
                                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-primary"
                            />
                        </div>
                    </div>
                </section>
            </div>

            {/* Add/Edit Contact Modal */}
            {isContactModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
                    <div className="bg-surface border border-border rounded-3xl p-8 w-full max-w-sm shadow-2xl">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-2xl font-bold text-on-surface">{editingContactId ? 'Edit Contact' : 'Add Contact'}</h3>
                            <button onClick={() => setIsContactModalOpen(false)} className="text-muted hover:text-on-surface">
                                <X size={24} />
                            </button>
                        </div>
                        <form onSubmit={handleContactSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-muted mb-1">Name</label>
                                <input 
                                    type="text" 
                                    required
                                    className="w-full bg-background border border-border rounded-xl p-3 text-on-surface focus:border-primary outline-none"
                                    placeholder="e.g. Dr. Smith"
                                    value={contactForm.name}
                                    onChange={e => setContactForm({...contactForm, name: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-muted mb-1">Relation</label>
                                <input 
                                    type="text" 
                                    required
                                    className="w-full bg-background border border-border rounded-xl p-3 text-on-surface focus:border-primary outline-none"
                                    placeholder="e.g. Doctor, Son"
                                    value={contactForm.relation}
                                    onChange={e => setContactForm({...contactForm, relation: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-muted mb-1">Phone Number</label>
                                <input 
                                    type="tel" 
                                    required
                                    className="w-full bg-background border border-border rounded-xl p-3 text-on-surface focus:border-primary outline-none"
                                    placeholder="+1 555 000 0000"
                                    value={contactForm.phone}
                                    onChange={e => setContactForm({...contactForm, phone: e.target.value})}
                                />
                            </div>
                            <button 
                                type="submit" 
                                className="w-full bg-primary hover:bg-blue-600 text-white font-bold py-3 rounded-xl mt-4"
                            >
                                Save Contact
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Settings;
