import React, { useState, useRef, useEffect } from 'react';
import { UserInput } from '../types';
import { ChevronDownIcon } from './icons';
import { generateKeywords } from '../services/geminiService';

interface LandingScreenProps {
  onGenerate: (input: UserInput) => void;
}

const tones = ["Auto", "Modern", "Classic", "Playful", "Elegant", "Minimalist"];
const regions = ["Global", "Pan-India", "North India", "South India", "US & Canada", "Europe"];
const categories = ["Tech", "Fashion", "Food & Beverage", "Healthcare", "Finance", "Others"];
const examplePlaceholders = [
    "A platform for local artisans to sell their crafts",
    "A subscription box for eco-friendly products",
    "An AI-powered personal finance assistant",
    "A healthy meal delivery service for busy professionals",
    "A virtual reality language learning app",
];

// Custom Dropdown Component
const CustomDropdown = ({ options, selected, onSelect }: { options: string[], selected: string, onSelect: (value: string) => void }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <div className="relative w-full" ref={dropdownRef}>
            <button type="button" onClick={() => setIsOpen(!isOpen)} className="w-full text-left bg-[#1C1C1E] border border-gray-700 rounded-lg px-4 py-3 text-white flex justify-between items-center">
                <span>{selected}</span>
                <ChevronDownIcon className={`w-5 h-5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && (
                <ul className="absolute z-10 w-full mt-1 bg-[#1C1C1E] border border-gray-700 rounded-lg shadow-lg max-h-60 overflow-auto">
                    {options.map(option => (
                        <li key={option} onClick={() => { onSelect(option); setIsOpen(false); }} className="px-4 py-2 hover:bg-gray-700 cursor-pointer">
                            {option}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};


export const LandingScreen: React.FC<LandingScreenProps> = ({ onGenerate }) => {
  const [businessIdea, setBusinessIdea] = useState("");
  const [placeholder, setPlaceholder] = useState("");
  const [activeKeywords, setActiveKeywords] = useState<string[]>([]);
  const [suggestedKeywords, setSuggestedKeywords] = useState<string[]>([]);
  const [isLoadingKeywords, setIsLoadingKeywords] = useState(false);
  const [manualKeywords, setManualKeywords] = useState("");
  const [tone, setTone] = useState("Auto");
  const [marketRegion, setMarketRegion] = useState("Global");
  const [category, setCategory] = useState("Tech");

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const keywordGenerationTimeoutRef = useRef<number | null>(null);
  
  const isGenerateDisabled = businessIdea.length < 10;

  useEffect(() => {
    let placeholderIndex = 0;
    let charIndex = 0;
    let isDeleting = false;
    let timeoutId: number;

    function typingEffect() {
        const currentPlaceholder = examplePlaceholders[placeholderIndex];
        
        if (isDeleting) {
            if (charIndex > 0) {
                setPlaceholder(currentPlaceholder.substring(0, charIndex - 1));
                charIndex--;
                timeoutId = window.setTimeout(typingEffect, 50);
            } else {
                isDeleting = false;
                placeholderIndex = (placeholderIndex + 1) % examplePlaceholders.length;
                timeoutId = window.setTimeout(typingEffect, 500);
            }
        } else {
            if (charIndex < currentPlaceholder.length) {
                setPlaceholder(currentPlaceholder.substring(0, charIndex + 1));
                charIndex++;
                timeoutId = window.setTimeout(typingEffect, 100);
            } else {
                isDeleting = true;
                timeoutId = window.setTimeout(typingEffect, 3000); // Wait before deleting
            }
        }
    }

    timeoutId = window.setTimeout(typingEffect, 100);

    return () => clearTimeout(timeoutId);
  }, []);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [businessIdea]);
  
  useEffect(() => {
    if (keywordGenerationTimeoutRef.current) {
        clearTimeout(keywordGenerationTimeoutRef.current);
    }

    const trimmedIdea = businessIdea.trim();
    if (trimmedIdea.length >= 15) { 
        setIsLoadingKeywords(true);
        keywordGenerationTimeoutRef.current = window.setTimeout(async () => {
            try {
                const keywords = await generateKeywords(trimmedIdea);
                if (keywords && keywords.length > 0) {
                    setSuggestedKeywords(keywords);
                }
            } catch (err) {
                console.warn("Could not fetch suggested keywords:", err);
            } finally {
                setIsLoadingKeywords(false);
            }
        }, 1800); 
    } else {
        setSuggestedKeywords([]); 
        setIsLoadingKeywords(false);
    }

    return () => {
        if (keywordGenerationTimeoutRef.current) {
            clearTimeout(keywordGenerationTimeoutRef.current);
        }
    };
  }, [businessIdea]);

  const toggleKeyword = (keyword: string) => {
    setActiveKeywords(prev => 
      prev.includes(keyword) 
        ? prev.filter(k => k !== keyword) 
        : [...prev, keyword]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isGenerateDisabled) return;
    
    const allKeywords = [...activeKeywords, ...manualKeywords.split(',').map(k => k.trim()).filter(Boolean)];
    onGenerate({
        businessIdea,
        keywords: allKeywords,
        tone,
        marketRegion,
        category,
    });
  };

  return (
    <div className="min-h-screen flex justify-center p-4 pt-16 pb-20 relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-tr from-blue-900 via-pink-900 to-blue-900 rounded-full opacity-20 blur-3xl animate-pulse" />

        <div className="w-full max-w-2xl mx-auto space-y-8 z-10">
            <div className="text-center">
                <h2 className="text-lg font-semibold text-gray-300 uppercase tracking-widest mb-2">Name Your Brand</h2>
                <h1 className="text-5xl md:text-7xl font-black gradient-text">Your AI Branding Agency</h1>
                <p className="mt-4 text-lg text-[#86868B]">
                    Generate culturally resonant brand names and stunning visual identities in seconds.
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                    <label htmlFor="business-idea" className="block text-sm font-medium text-[#F5F5F7] mb-2">
                        Describe your business idea
                    </label>
                    <textarea
                        ref={textareaRef}
                        id="business-idea"
                        value={businessIdea}
                        onChange={(e) => setBusinessIdea(e.target.value)}
                        className="w-full bg-[#1C1C1E] border border-gray-700 rounded-lg p-4 text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:outline-none resize-none overflow-hidden"
                        placeholder={placeholder}
                        rows={1}
                    />
                </div>
                
                <div>
                     <label className="block text-sm font-medium text-[#F5F5F7] mb-2">
                        Add some keywords
                    </label>
                    <div className="flex flex-wrap gap-2 mb-2 min-h-[28px]">
                        {isLoadingKeywords && <div className="text-sm text-gray-400">Generating keywords...</div>}
                        {suggestedKeywords.map(kw => {
                             const isActive = activeKeywords.includes(kw);
                            return (
                                <button type="button" key={kw} onClick={() => toggleKeyword(kw)} className={`px-3 py-1 rounded-full text-sm transition-colors ${isActive ? 'bg-blue-600 text-white' : 'bg-[#1C1C1E] text-gray-300 hover:bg-gray-700'}`}>
                                    {`+ ${kw}`}
                                </button>
                            )
                        })}
                    </div>
                     <input
                        type="text"
                        value={manualKeywords}
                        onChange={(e) => setManualKeywords(e.target.value)}
                        className="w-full bg-[#1C1C1E] border border-gray-700 rounded-lg p-3 text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        placeholder="Add your own, comma-separated"
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-[#F5F5F7] mb-2">Tone</label>
                        <CustomDropdown options={tones} selected={tone} onSelect={setTone} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-[#F5F5F7] mb-2">Market Region</label>
                        <CustomDropdown options={regions} selected={marketRegion} onSelect={setMarketRegion} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-[#F5F5F7] mb-2">Category</label>
                        <CustomDropdown options={categories} selected={category} onSelect={setCategory} />
                    </div>
                </div>

                <button 
                    type="submit"
                    disabled={isGenerateDisabled}
                    className="w-full font-bold py-4 px-6 rounded-lg text-white transition-all duration-300 ease-in-out disabled:opacity-40 disabled:cursor-not-allowed bg-gradient-to-r from-blue-600 to-pink-600 hover:from-blue-700 hover:to-pink-700 disabled:from-gray-600 disabled:to-gray-600"
                >
                    Generate Concepts
                </button>
            </form>
        </div>
    </div>
  );
};