
import React, { useState, useRef } from 'react';
import { Medication, MedicationStatus } from '../types';
import { Activity, TrendingUp, AlertCircle, CheckCircle2, XCircle, Info, FileText, Loader2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

interface MedicationStatsProps {
  medications: Medication[];
}

const MedicationStats: React.FC<MedicationStatsProps> = ({ medications }) => {
  const [timeRange, setTimeRange] = useState<'week' | 'month'>('week');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  // 1. Calculate Summary Stats (Real-time based on current list state for today)
  const total = medications.length;
  const taken = medications.filter(m => m.status === MedicationStatus.Taken).length;
  const missed = medications.filter(m => m.status === MedicationStatus.Missed).length;
  const pending = medications.filter(m => m.status === MedicationStatus.Pending).length;
  
  const adherenceRate = total > 0 ? Math.round((taken / (taken + missed + pending)) * 100) : 0;
  
  // 2. Generate Chart Data from History
  const generateChartData = (days: number) => {
      const data = [];
      const today = new Date();

      for (let i = days - 1; i >= 0; i--) {
          const d = new Date(today);
          d.setDate(today.getDate() - i);
          const dateStr = d.toISOString().split('T')[0];
          const displayLabel = days === 7 
              ? d.toLocaleDateString('en-US', { weekday: 'short' }) 
              : d.getDate().toString();

          // Find adherence for this specific date across all medications
          let dayTaken = 0;
          let dayTotalActive = 0;

          medications.forEach(med => {
             // For simplicity, we assume the medication was active if it exists now.
             // In a real app, we would check creationDate vs dateStr.
             dayTotalActive++;
             
             // Check history
             const historyEntry = med.history?.find(h => h.date === dateStr);
             if (historyEntry && historyEntry.status === MedicationStatus.Taken) {
                 dayTaken++;
             }
          });

          const value = dayTotalActive > 0 ? Math.round((dayTaken / dayTotalActive) * 100) : 0;
          
          data.push({
              day: displayLabel,
              fullDate: dateStr,
              value: value
          });
      }
      return data;
  };

  const chartData = generateChartData(timeRange === 'week' ? 7 : 30);

  // Helper for Circular Progress (Donut Chart)
  const RADIUS = 40;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
  
  const getOffset = (percent: number) => {
      return CIRCUMFERENCE - (percent / 100) * CIRCUMFERENCE;
  };

  const handleDownloadPDF = async () => {
    if (!reportRef.current) return;
    
    setIsGeneratingPdf(true);

    try {
        // Wait a bit to ensure UI is stable
        await new Promise(resolve => setTimeout(resolve, 100));

        const canvas = await html2canvas(reportRef.current, {
            scale: 2, // High resolution
            useCORS: true,
            backgroundColor: getComputedStyle(document.body).getPropertyValue('--color-bg'),
            ignoreElements: (element) => element.classList.contains('no-print') // Ignore buttons
        });

        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({
            orientation: canvas.width > canvas.height ? 'landscape' : 'portrait',
            unit: 'px',
            format: [canvas.width, canvas.height]
        });

        pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
        pdf.save('medication-adherence-report.pdf');
    } catch (error) {
        console.error("PDF generation failed:", error);
        alert("Failed to generate PDF report. Please try again.");
    } finally {
        setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      
      {/* Header with Actions */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-on-surface mb-2 flex items-center gap-3">
                <Activity className="text-primary" />
                Medication Insights
            </h1>
            <p className="text-muted">Track your progress and stay on top of your health goals.</p>
          </div>
          
          <div className="flex gap-3">
              <button 
                onClick={handleDownloadPDF}
                disabled={isGeneratingPdf}
                className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-xl hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/20 active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                  {isGeneratingPdf ? <Loader2 size={18} className="animate-spin" /> : <FileText size={18} />}
                  <span>{isGeneratingPdf ? 'Generating PDF...' : 'Download PDF Report'}</span>
              </button>
          </div>
      </div>

      {/* Report Container (captured for PDF) */}
      <div ref={reportRef} className="space-y-8 p-4 md:p-8 bg-background rounded-3xl">
        
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-surface p-6 rounded-3xl border border-border shadow-lg relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-16 bg-blue-500/10 rounded-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
                <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-blue-500/20 rounded-lg text-blue-500"><TrendingUp size={24} /></div>
                        <span className="text-muted font-medium">Adherence Rate</span>
                    </div>
                    <div className="flex items-end gap-2">
                        <span className="text-4xl font-bold text-on-surface">{adherenceRate}%</span>
                        <span className="text-sm text-muted font-medium mb-1">Today</span>
                    </div>
                </div>
                {/* Simple progress bar */}
                <div className="w-full h-2 bg-background rounded-full mt-4 overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full transition-all duration-1000" style={{ width: `${adherenceRate}%` }}></div>
                </div>
            </div>

            <div className="bg-surface p-6 rounded-3xl border border-border shadow-lg relative overflow-hidden group">
                 <div className="absolute top-0 right-0 p-16 bg-green-500/10 rounded-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
                 <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-green-500/20 rounded-lg text-green-500"><CheckCircle2 size={24} /></div>
                        <span className="text-muted font-medium">Completed Today</span>
                    </div>
                    <div className="flex items-end gap-2">
                        <span className="text-4xl font-bold text-on-surface">{taken}</span>
                        <span className="text-sm text-muted mb-1">/ {total} doses</span>
                    </div>
                 </div>
            </div>

            <div className="bg-surface p-6 rounded-3xl border border-border shadow-lg relative overflow-hidden group">
                 <div className="absolute top-0 right-0 p-16 bg-red-500/10 rounded-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
                 <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-red-500/20 rounded-lg text-red-500"><AlertCircle size={24} /></div>
                        <span className="text-muted font-medium">Missed Doses</span>
                    </div>
                    <div className="flex items-end gap-2">
                        <span className="text-4xl font-bold text-on-surface">{missed}</span>
                        <span className="text-sm text-red-400 font-medium mb-1">Needs attention</span>
                    </div>
                 </div>
            </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Chart: Adherence History */}
            <div className="lg:col-span-2 bg-surface p-8 rounded-3xl border border-border shadow-xl flex flex-col">
                <div className="flex justify-between items-center mb-8">
                    <h3 className="text-xl font-bold text-on-surface">
                        {timeRange === 'week' ? 'Weekly Adherence' : 'Monthly Adherence'}
                    </h3>
                    <div className="flex bg-background rounded-lg p-1 border border-border no-print">
                        <button 
                          className={`px-3 py-1 text-sm rounded-md transition-colors ${timeRange === 'week' ? 'bg-surface text-on-surface shadow-sm' : 'text-muted hover:text-on-surface'}`}
                          onClick={() => setTimeRange('week')}
                        >
                            Week
                        </button>
                        <button 
                          className={`px-3 py-1 text-sm rounded-md transition-colors ${timeRange === 'month' ? 'bg-surface text-on-surface shadow-sm' : 'text-muted hover:text-on-surface'}`}
                          onClick={() => setTimeRange('month')}
                        >
                            Month
                        </button>
                    </div>
                </div>
                
                <div className="h-80 w-full">
                    {medications.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData} margin={{ top: 20, right: 0, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                                <XAxis 
                                    dataKey="day" 
                                    stroke="var(--color-text-muted)" 
                                    tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }} 
                                    tickLine={false}
                                    axisLine={false}
                                    interval={timeRange === 'month' ? 4 : 0} 
                                />
                                <YAxis 
                                    stroke="var(--color-text-muted)" 
                                    tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }} 
                                    tickLine={false} 
                                    axisLine={false}
                                    domain={[0, 100]}
                                />
                                <Tooltip 
                                    cursor={{ fill: 'var(--color-bg)', opacity: 0.4 }}
                                    contentStyle={{ 
                                        backgroundColor: 'var(--color-surface)', 
                                        borderColor: 'var(--color-border)', 
                                        borderRadius: '12px', 
                                        color: 'var(--color-text-main)',
                                        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                                    }}
                                    itemStyle={{ color: 'var(--color-text-main)' }}
                                />
                                <Bar dataKey="value" radius={[6, 6, 0, 0]} animationDuration={1000}>
                                    {chartData.map((entry, index) => (
                                        <Cell 
                                            key={`cell-${index}`} 
                                            fill={
                                                entry.value >= 90 ? '#22c55e' : // Green-500
                                                entry.value >= 70 ? '#eab308' : // Yellow-500
                                                entry.value === 0 && entry.fullDate === new Date().toISOString().split('T')[0] ? '#64748b' : // Slate for empty today
                                                '#ef4444'                       // Red-500
                                            } 
                                        />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="flex h-full items-center justify-center text-muted">
                            No medication data available to graph.
                        </div>
                    )}
                </div>
            </div>

            {/* Secondary Chart: Today's Status (Donut) */}
            <div className="bg-surface p-8 rounded-3xl border border-border shadow-xl flex flex-col items-center justify-center">
                <h3 className="text-xl font-bold text-on-surface mb-6 self-start w-full">Today's Breakdown</h3>
                
                <div className="relative w-64 h-64">
                    <svg className="w-full h-full transform -rotate-90">
                        {/* Background Circle */}
                        <circle
                            cx="50%" cy="50%" r={RADIUS}
                            fill="transparent"
                            stroke="var(--color-surface)"
                            strokeWidth="12"
                            className="text-slate-700/20"
                        />
                        <circle
                            cx="50%" cy="50%" r={RADIUS}
                            fill="transparent"
                            stroke="currentColor"
                            strokeWidth="12"
                            strokeDasharray={CIRCUMFERENCE}
                            strokeDashoffset={getOffset(adherenceRate)}
                            strokeLinecap="round"
                            className="text-blue-500 transition-all duration-1000"
                        />
                    </svg>
                    {/* Center Text */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-4xl font-bold text-on-surface">{adherenceRate}%</span>
                        <span className="text-sm text-muted">Completed</span>
                    </div>
                </div>

                <div className="w-full mt-8 space-y-3">
                    <div className="flex justify-between items-center text-sm">
                        <div className="flex items-center gap-2 text-on-surface">
                            <div className="w-3 h-3 rounded-full bg-green-500"></div>
                            Taken
                        </div>
                        <span className="font-bold text-on-surface">{taken}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                        <div className="flex items-center gap-2 text-on-surface">
                            <div className="w-3 h-3 rounded-full bg-red-400"></div>
                            Missed
                        </div>
                        <span className="font-bold text-on-surface">{missed}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                        <div className="flex items-center gap-2 text-on-surface">
                            <div className="w-3 h-3 rounded-full bg-slate-600"></div>
                            Pending
                        </div>
                        <span className="font-bold text-on-surface">{pending}</span>
                    </div>
                </div>
            </div>
        </div>

        {/* Detailed Table */}
        <div className="bg-surface rounded-3xl border border-border overflow-hidden shadow-lg">
            <div className="p-6 border-b border-border">
                <h3 className="text-xl font-bold text-on-surface">Adherence by Medication</h3>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="bg-background">
                        <tr>
                            <th className="p-4 text-xs font-bold text-muted uppercase tracking-wider">Medicine</th>
                            <th className="p-4 text-xs font-bold text-muted uppercase tracking-wider">Schedule</th>
                            <th className="p-4 text-xs font-bold text-muted uppercase tracking-wider">Status (Today)</th>
                            <th className="p-4 text-xs font-bold text-muted uppercase tracking-wider">Recent History</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {medications.map((med) => (
                            <tr key={med.id} className="hover:bg-background/50 transition-colors">
                                <td className="p-4">
                                    <div className="font-bold text-on-surface">{med.name}</div>
                                    <div className="text-xs text-muted">{med.dosage}</div>
                                </td>
                                <td className="p-4 text-sm text-on-surface">{med.time}</td>
                                <td className="p-4">
                                    {med.status === MedicationStatus.Taken && (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-green-500/10 text-green-500">
                                            <CheckCircle2 size={12} /> Taken
                                        </span>
                                    )}
                                    {med.status === MedicationStatus.Missed && (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-500/10 text-red-500">
                                            <XCircle size={12} /> Missed
                                        </span>
                                    )}
                                    {med.status === MedicationStatus.Pending && (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-500/10 text-slate-500">
                                            <ClockIcon /> Pending
                                        </span>
                                    )}
                                </td>
                                <td className="p-4">
                                    {/* Visualizing last 5 entries from history */}
                                    <div className="flex gap-1">
                                        {med.history?.slice(-5).map((h, i) => (
                                            <div 
                                              key={i} 
                                              className={`w-6 h-1.5 rounded-full ${
                                                  h.status === MedicationStatus.Taken ? 'bg-green-500' : 'bg-red-400'
                                              }`} 
                                              title={`${h.date}: ${h.status}`}
                                            ></div>
                                        ))}
                                        {(!med.history || med.history.length === 0) && (
                                            <span className="text-xs text-muted">No history</span>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {medications.length === 0 && (
                    <div className="p-8 text-center text-muted flex flex-col items-center">
                        <Info size={32} className="mb-2 opacity-50"/>
                        No medications to display. Add some to see your stats!
                    </div>
                )}
            </div>
        </div>
      </div>

    </div>
  );
};

// Small icon helper
const ClockIcon = () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"></circle>
        <polyline points="12 6 12 12 16 14"></polyline>
    </svg>
);

export default MedicationStats;
