import React, { useState, useCallback } from 'react';
import { LandingScreen } from './components/LandingScreen';
import { ResultsScreen } from './components/ResultsScreen';
import { CanvasScreen } from './components/CanvasScreen';
import { Header } from './components/Header';
import { generateBrandConcepts } from './services/geminiService';
import { View, BrandConcept, CanvasItem, UserInput } from './types';
import { v4 as uuidv4 } from 'uuid';
import { safeSvgToDataUrl } from './utils/svg';


export default function App() {
  const [currentView, setCurrentView] = useState<View>(View.LANDING);
  const [userInput, setUserInput] = useState<UserInput | null>(null);
  const [brandConcepts, setBrandConcepts] = useState<BrandConcept[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [canvasItems, setCanvasItems] = useState<CanvasItem[]>([]);

  const handleGenerate = useCallback(async (input: UserInput) => {
    setUserInput(input);
    setBrandConcepts([]);
    setIsLoading(true);
    setCurrentView(View.RESULTS);
    try {
      const concepts = await generateBrandConcepts(input);
      setBrandConcepts(concepts);
    } catch (error) {
      console.error("Failed to generate brand concepts:", error);
      // Optionally, handle error state in UI, e.g., show a toast message
      setCurrentView(View.LANDING); // Go back to landing on error
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleRegenerate = useCallback(async () => {
    if (userInput) {
      await handleGenerate(userInput);
    }
  }, [userInput, handleGenerate]);

  const handleSelectConcept = useCallback((concept: BrandConcept) => {
    const defaultX = typeof window !== 'undefined' ? Math.max(20, (window.innerWidth - 400) / 2) : 200;
    const defaultY = typeof window !== 'undefined' ? Math.max(20, (window.innerHeight - 240) / 2) : 120;
    const newCanvasItem: CanvasItem = {
      ...concept,
      id: uuidv4(),
      displayUrl: safeSvgToDataUrl(concept.logoSvg),
      x: defaultX,
      y: defaultY,
      width: 400,
      height: 240,
    };
    setCanvasItems([newCanvasItem]);
    setCurrentView(View.CANVAS);
  }, []);

  const handleNavigate = useCallback((view: View) => {
    setCurrentView(view);
  }, []);

  const renderContent = () => {
    switch (currentView) {
      case View.LANDING:
        return <LandingScreen onGenerate={handleGenerate} />;
      case View.RESULTS:
        return (
          <ResultsScreen
            concepts={brandConcepts}
            isLoading={isLoading}
            onSelectConcept={handleSelectConcept}
            onRegenerate={handleRegenerate}
          />
        );
      case View.CANVAS:
        return (
          <CanvasScreen
            initialItems={canvasItems}
            userInput={userInput}
          />
        );
      default:
        return <LandingScreen onGenerate={handleGenerate} />;
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#0A0A0A]">
      {currentView !== View.LANDING && (
        <Header currentView={currentView} onNavigate={handleNavigate} />
      )}
      <main className="relative z-10">{renderContent()}</main>
    </div>
  );
}