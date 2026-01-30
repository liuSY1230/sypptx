import React from 'react';
import { AppScreen } from '../types';

interface NavbarProps {
  currentScreen: AppScreen;
  onNavigate: (screen: AppScreen) => void;
  labels: {
    home: string;
    outline: string;
    preview: string;
    projects: string;
    settings: string;
    lab: string;
  };
}

export const Navbar: React.FC<NavbarProps> = ({ currentScreen, onNavigate, labels }) => {
  return (
    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 w-[95%] max-w-[500px] z-[200]">
      <nav className="bg-[#1c1b1a]/90 backdrop-blur-2xl rounded-[2.5rem] px-4 py-3 flex items-center justify-between shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/5">
        
        <div className="flex flex-1 justify-around items-center">
          <NavItem 
            active={currentScreen === AppScreen.HOME} 
            icon="home" 
            label={labels.home} 
            onClick={() => onNavigate(AppScreen.HOME)} 
          />
          <NavItem 
            active={currentScreen === AppScreen.OUTLINE} 
            icon="schema" 
            label={labels.outline} 
            onClick={() => onNavigate(AppScreen.OUTLINE)} 
          />
          <NavItem 
            active={currentScreen === AppScreen.LAB} 
            icon="movie" 
            label={labels.lab} 
            onClick={() => onNavigate(AppScreen.LAB)} 
          />
        </div>
        
        <div className="relative -top-2 px-2">
          <button 
            onClick={() => onNavigate(AppScreen.HOME)}
            className="size-14 bg-primary text-white rounded-2xl flex items-center justify-center shadow-[0_10px_30px_rgba(255,126,51,0.5)] border-4 border-[#1c1b1a] active:scale-90 transition-all hover:scale-105 group"
          >
            <span className="material-symbols-outlined text-[32px] font-black transition-transform duration-300">add</span>
          </button>
        </div>

        <div className="flex flex-1 justify-around items-center">
          <NavItem 
            active={currentScreen === AppScreen.PROJECTS} 
            icon="folder" 
            label={labels.projects} 
            onClick={() => onNavigate(AppScreen.PROJECTS)} 
          />
          <NavItem 
            active={currentScreen === AppScreen.SETTINGS} 
            icon="settings" 
            label={labels.settings} 
            onClick={() => onNavigate(AppScreen.SETTINGS)} 
          />
        </div>
      </nav>
    </div>
  );
};

const NavItem: React.FC<{ active: boolean; icon: string; label: string; onClick: () => void }> = ({ active, icon, label, onClick }) => (
  <button
    onClick={onClick}
    className={`flex flex-col items-center gap-1 transition-all duration-300 min-w-[40px] ${
      active ? 'text-primary' : 'text-[#7d7975] hover:text-white'
    }`}
  >
    <span className={`material-symbols-outlined text-[24px] ${active ? 'fill-1' : ''}`}>
      {icon}
    </span>
    <span className="text-[9px] font-bold tracking-tight uppercase">{label}</span>
  </button>
);