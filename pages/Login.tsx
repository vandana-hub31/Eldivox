
import React, { useState } from 'react';
import { User, Lock, Eye, EyeOff, Mail, Phone, HeartPulse, ArrowRight, Camera, Upload } from 'lucide-react';
import { EmergencyContact } from '../types';

interface LoginProps {
  onLogin: (email: string, password: string) => void;
  onRegister: (name: string, email: string, password: string, avatar: string, contact: Partial<EmergencyContact>) => void;
  loginError: string;
  setLoginError: (error: string) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin, onRegister, loginError, setLoginError }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Registration State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [avatar, setAvatar] = useState<string>('');
  
  // Emergency Contact State
  const [ecName, setEcName] = useState('');
  const [ecRelation, setEcRelation] = useState('');
  const [ecPhone, setEcPhone] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatar(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const validatePassword = (password: string) => {
    // Min 8 chars, at least one number
    return password.length >= 8 && /\d/.test(password);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (isRegistering) {
        if (!name || !email || !password || !ecName || !ecPhone) {
            setLoginError("Please fill in all required fields.");
            return;
        }

        if (!validateEmail(email)) {
            setLoginError("Please enter a valid email address.");
            return;
        }

        if (!validatePassword(password)) {
            setLoginError("Password must be at least 8 characters and contain at least one number.");
            return;
        }
        
        onRegister(name, email, password, avatar, {
            name: ecName,
            relation: ecRelation || 'Emergency Contact',
            phone: ecPhone
        });
    } else {
        if (!email || !password) {
            setLoginError("Please enter both email and password.");
            return;
        }
        onLogin(email, password);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background ambient glow */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
         <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-blue-600/20 rounded-full blur-[100px]"></div>
         <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-purple-600/10 rounded-full blur-[100px]"></div>
      </div>

      <div className="text-center mb-8 z-10">
        <div className="w-20 h-20 bg-surface rounded-2xl mx-auto mb-4 flex items-center justify-center border border-border shadow-2xl shadow-blue-900/20">
             <User className="text-primary w-10 h-10" />
        </div>
        <h1 className="text-4xl font-bold text-on-surface mb-2 tracking-tight">EldiVox</h1>
        <p className="text-muted max-w-sm">Your futuristic voice assistant for medications.</p>
      </div>

      <div className="w-full max-w-md bg-surface p-8 rounded-3xl border border-border shadow-2xl z-10 relative">
         <div className="absolute -top-[1px] -left-[1px] -right-[1px] h-[1px] bg-gradient-to-r from-transparent via-blue-500 to-transparent opacity-50"></div>
         
         <h2 className="text-2xl font-bold text-on-surface mb-2">{isRegistering ? 'Create Account' : 'Sign In'}</h2>
         <p className="text-muted mb-6 text-sm">
            {isRegistering ? 'Enter your details and emergency contact info.' : 'Welcome back! Please enter your details.'}
         </p>

         {loginError && (
             <div className="mb-4 p-3 bg-red-500/10 border border-red-500/50 rounded-lg text-red-400 text-sm text-center">
                 {loginError}
             </div>
         )}

         <form onSubmit={handleSubmit} className="space-y-4">
            
            {isRegistering && (
                <>
                <div className="flex justify-center mb-4">
                    <label className="relative cursor-pointer group">
                        <div className="w-20 h-20 rounded-full bg-background border-2 border-dashed border-muted flex items-center justify-center overflow-hidden transition-colors group-hover:border-primary">
                            {avatar ? (
                                <img src={avatar} alt="Profile" className="w-full h-full object-cover" />
                            ) : (
                                <Camera className="text-muted group-hover:text-primary transition-colors" size={24} />
                            )}
                        </div>
                        <div className="absolute bottom-0 right-0 bg-primary p-1 rounded-full shadow-lg">
                            <Upload size={12} className="text-white" />
                        </div>
                        <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                    </label>
                </div>

                <div className="space-y-2">
                    <label className="text-on-surface text-xs font-medium ml-1 uppercase tracking-wider">Full Name</label>
                    <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={18} />
                        <input 
                            type="text" 
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Jane Doe" 
                            className="w-full bg-background text-on-surface pl-10 pr-4 py-3 rounded-xl border border-border focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-muted"
                        />
                    </div>
                </div>
                </>
            )}

            <div className="space-y-2">
                <label className="text-on-surface text-xs font-medium ml-1 uppercase tracking-wider">Email</label>
                <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={18} />
                    <input 
                        type="email" 
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="jane@example.com" 
                        className="w-full bg-background text-on-surface pl-10 pr-4 py-3 rounded-xl border border-border focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-muted"
                    />
                </div>
            </div>

            <div className="space-y-2">
                <label className="text-on-surface text-xs font-medium ml-1 uppercase tracking-wider">Password</label>
                <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={18} />
                    <input 
                        type={showPassword ? "text" : "password"} 
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••" 
                        className="w-full bg-background text-on-surface pl-10 pr-12 py-3 rounded-xl border border-border focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-muted"
                    />
                    <button 
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-muted hover:text-on-surface transition-colors"
                    >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                </div>
                {isRegistering && (
                    <p className="text-[10px] text-muted ml-1">Must be at least 8 characters with 1 number.</p>
                )}
            </div>

            {isRegistering && (
                <div className="pt-4 border-t border-border">
                    <h3 className="text-primary text-sm font-bold mb-3 flex items-center gap-2">
                        <HeartPulse size={16} />
                        Primary Emergency Contact
                    </h3>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                         <div>
                             <label className="text-muted text-[10px] uppercase mb-1 block">Contact Name</label>
                             <input 
                                type="text" 
                                required
                                value={ecName}
                                onChange={(e) => setEcName(e.target.value)}
                                placeholder="Dr. Smith"
                                className="w-full bg-background border border-border rounded-lg p-2 text-on-surface text-sm"
                             />
                         </div>
                         <div>
                             <label className="text-muted text-[10px] uppercase mb-1 block">Relation</label>
                             <input 
                                type="text" 
                                value={ecRelation}
                                onChange={(e) => setEcRelation(e.target.value)}
                                placeholder="Doctor"
                                className="w-full bg-background border border-border rounded-lg p-2 text-on-surface text-sm"
                             />
                         </div>
                    </div>
                    <div>
                         <label className="text-muted text-[10px] uppercase mb-1 block">Phone Number</label>
                         <div className="relative">
                            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={14} />
                            <input 
                                type="tel" 
                                required
                                value={ecPhone}
                                onChange={(e) => setEcPhone(e.target.value)}
                                placeholder="+1 (555) 000-0000"
                                className="w-full bg-background border border-border rounded-lg pl-9 p-2 text-on-surface text-sm"
                            />
                         </div>
                    </div>
                </div>
            )}

            {!isRegistering && (
                <div className="flex justify-end">
                    <a href="#" className="text-primary text-sm font-medium hover:text-blue-400 transition-colors">Forgot Password?</a>
                </div>
            )}

            <button 
                type="submit" 
                className="w-full bg-primary hover:bg-blue-600 text-white font-bold py-3.5 rounded-xl transition-all transform hover:scale-[1.02] shadow-lg shadow-blue-500/25 mt-4 flex items-center justify-center gap-2"
            >
                {isRegistering ? 'Create Account' : 'Login'}
                {isRegistering && <ArrowRight size={18} />}
            </button>
         </form>

         <p className="text-center text-muted text-sm mt-6">
            {isRegistering ? 'Already have an account?' : "Don't have an account?"}
            <button 
                onClick={() => {
                    setIsRegistering(!isRegistering);
                    setLoginError('');
                }} 
                className="text-primary font-medium hover:text-blue-400 ml-2 hover:underline"
            >
                {isRegistering ? 'Login' : 'Sign Up'}
            </button>
         </p>
      </div>
    </div>
  );
};

export default Login;