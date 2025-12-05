# EldiVox - Futuristic AI Health Assistant

EldiVox is a modern, accessible, voice-first web application designed to help elderly users manage their daily health routines. It features medication tracking, calendar scheduling, real-time voice interaction powered by Google Gemini AI, and an integrated emergency SOS system.

## 🚀 Features

*   *Voice Assistant:* Built with Google Gemini Multimodal Live API for natural, bidirectional conversation. Understands context, empathy, and can trigger app actions (like SOS).
*   *Medication Management:* Track prescriptions, dosage, and history (Taken/Missed). Supports daily schedules or specific dates.
*   *Adherence Analytics:* Visual graphs and charts (Weekly/Monthly) showing medication compliance, with downloadable PDF reports for doctors.
*   *Emergency SOS:* One-touch or Voice-activated ("Help!") emergency mode with loud siren generation and contact alerts.
*   *Dynamic Calendar:* Integrated scheduling system that automatically populates with medication reminders.
*   *Accessibility First:* High-contrast mode, Large Text support, and Voice-first navigation designed for seniors.
*   *Privacy Focused:* Runs as a Single Page Application (SPA) with data persisted locally in the browser (localStorage). No external database required.

## 🛠 Tech Stack

*   *Frontend:* React 19, TypeScript
*   *Styling:* Tailwind CSS (via CDN)
*   *AI:* Google GenAI SDK (@google/genai) - Gemini 2.5 Flash
*   *Icons:* Lucide React
*   *Charts:* Recharts
*   *Reporting:* HTML2Canvas, jsPDF
*   *Audio:* Web Audio API (for Sirens & Voice Processing)

## 📂 Project Structure

```text
/
├── components/          # Reusable UI components
│   ├── AlarmOverlay.tsx    # Full-screen alert for reminders
│   ├── Layout.tsx          # Main app shell (Sidebar/Nav)
│   ├── MedicationCard.tsx  # Individual medicine display
│   └── VoiceAssistant.tsx  # Gemini Live API integration
├── pages/               # Main application views
│   ├── Calendar.tsx        # Scheduling view
│   ├── Dashboard.tsx       # Home screen
│   ├── Login.tsx           # Authentication
│   ├── MedicationStats.tsx # Analytics & PDF Report
│   ├── Settings.tsx        # User preferences
│   └── SOS.tsx             # Emergency interface
├── App.tsx              # Main controller (Router & State)
├── constants.tsx        # Mock data and configuration
├── index.html           # Entry HTML (Tailwind & CSS Vars)
├── index.tsx            # React entry point
├── styles.css           # Global styles & animations
└── types.ts             # TypeScript interfaces
🔧 Setup & Installation
This project is designed to run in a browser-based development environment (like Google IDX or AI Studio) or locally with a simple server.
Prerequisites
Node.js (optional, if using a bundler like Vite).
A modern web browser (Chrome/Edge) with Microphone access.
Google Gemini API Key.
Running Locally
Clone the repository.
Environment Variables:
You need a Google Gemini API Key to use the voice features.
If using a bundler (Vite/Create React App), create a .env file:
code
Env
REACT_APP_API_KEY=your_gemini_api_key_here
Note: In the current prototype setup (index.html), the process.env is polyfilled. You may need to manually inject your key in VoiceAssistant.tsx or configure your build tool to expose it.
Install Dependencies:
If converting to a standard React project:
code
Bash
npm install react react-dom lucide-react recharts html2canvas jspdf @google/genai
Start:
Serve the index.html file using a local server (e.g., Live Server extension in VS Code).
💡 Usage Guide
Login/Register: Create a local account. Data is saved to your browser.
Dashboard: Click "Add Medicine" or use the microphone icon to dictate your prescription ("Lisinopril, 10mg, daily at 8 AM").
Voice Command: Click the "Voice Command" button in the sidebar.
Say "What medicines do I have today?"
Say "Help!" or "I fell" to trigger the SOS mode.
SOS: In an emergency, the SOS screen generates a loud siren. Add emergency contacts in Settings to simulate calling.
Reports: Go to the Medications tab to view your adherence graphs and download a PDF report.
🎨 Theming
The app supports a "Futuristic Blue" theme by default.
Dark Mode: Standard slate/blue interface.
Light Mode: Clean white/blue interface (toggle in Settings).
High Contrast: Black/Yellow interface for visual impairment.
📄 License
This project is open-source.