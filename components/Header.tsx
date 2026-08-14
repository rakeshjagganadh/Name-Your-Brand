
import React from 'react';
import { View } from '../types';

interface HeaderProps {
  currentView: View;
  onNavigate: (view: View) => void;
}

export const Header: React.FC<HeaderProps> = ({ currentView, onNavigate }) => {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 p-4 glassmorphism">
      <div className="container mx-auto flex justify-between items-center">
        <h1 
            className="text-xl font-bold text-white cursor-pointer"
            onClick={() => onNavigate(View.LANDING)}
        >
            Name Your Brand
        </h1>
        <div className="flex items-center space-x-4">
          <button 
            onClick={() => onNavigate(View.LANDING)}
            className="text-sm text-[#86868B] hover:text-white transition-colors"
          >
            Back to Start
          </button>
          {currentView === View.CANVAS && (
            <button 
              onClick={() => onNavigate(View.RESULTS)}
              className="text-sm text-[#86868B] hover:text-white transition-colors"
            >
              Back to Concepts
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
