import React, { useState, useRef, useEffect } from 'react';
import { BrandConcept } from '../types';
import { RefreshIcon, HeartIcon, ExternalLinkIcon } from './icons';
import { ShareModal } from './ShareModal';

interface ResultsScreenProps {
  concepts: BrandConcept[];
  isLoading: boolean;
  onSelectConcept: (concept: BrandConcept) => void;
  onRegenerate: () => void;
}

const SkeletonCard = () => (
    <div className="w-full aspect-[400/380] rounded-xl skeleton-card">
        <div className="p-4">
            <div className="w-full aspect-[400/240] bg-gray-700 rounded-lg mb-4"></div>
            <div className="h-6 w-3/4 bg-gray-700 rounded mb-2"></div>
            <div className="h-4 w-full bg-gray-700 rounded"></div>
            <div className="h-4 w-5/6 bg-gray-700 rounded mt-1"></div>
        </div>
    </div>
);

// FIX: Defined a props interface and used React.FC to correctly type the component.
// This resolves the TypeScript error related to the 'key' prop.
interface BrandCardProps {
    concept: BrandConcept;
    onSelect: (concept: BrandConcept) => void;
    onShare: (concept: BrandConcept) => void;
    index: number;
}

const BrandCard: React.FC<BrandCardProps> = ({ concept, onSelect, onShare, index }) => {
    const [isWishlisted, setIsWishlisted] = useState(false);
    const cardRef = useRef<HTMLDivElement>(null);

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!cardRef.current) return;
        const { left, top, width, height } = cardRef.current.getBoundingClientRect();
        const x = (e.clientX - left - width / 2) / width;
        const y = (e.clientY - top - height / 2) / height;
        const rotateY = x * 20; // max rotation
        const rotateX = -y * 20;
        cardRef.current.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.05, 1.05, 1.05)`;
    };

    const handleMouseLeave = () => {
        if (cardRef.current) {
            cardRef.current.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) scale3d(1, 1, 1)';
        }
    };
    
    return (
        <div
            ref={cardRef}
            className="group w-full bg-[#1C1C1E] rounded-xl transition-transform duration-300 ease-out will-change-transform animate-fade-in-up"
            style={{ animationDelay: `${index * 50}ms` }}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
        >
            <div 
                className="animated-gradient-border rounded-xl cursor-pointer"
                onClick={() => onSelect(concept)}
            >
                <div className="p-4 bg-[#1C1C1E] rounded-xl">
                    <div className="relative mb-4 rounded-lg overflow-hidden">
                        <div dangerouslySetInnerHTML={{ __html: concept.logoSvg }} />
                        <button
                            onClick={(e) => { e.stopPropagation(); onShare(concept); }}
                            className="absolute top-2 right-2 p-2 bg-black/30 rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10"
                            aria-label="Share concept"
                        >
                            <ExternalLinkIcon className="w-5 h-5 text-white" />
                        </button>
                    </div>
                    <div className="flex justify-between items-start">
                        <div>
                            <h3 className="text-xl font-bold text-white">{concept.name}</h3>
                            <p className="text-sm text-[#86868B] mt-1">{concept.rationale}</p>
                        </div>
                        <button 
                            onClick={(e) => { e.stopPropagation(); setIsWishlisted(!isWishlisted); }}
                            className="p-2 -mr-2 -mt-1"
                            aria-label="Add to wishlist"
                        >
                            <HeartIcon className="w-6 h-6 text-gray-500" filled={isWishlisted} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export const ResultsScreen: React.FC<ResultsScreenProps> = ({ concepts, isLoading, onSelectConcept, onRegenerate }) => {
    const [conceptToShare, setConceptToShare] = useState<BrandConcept | null>(null);

    const handleOpenShareModal = (concept: BrandConcept) => {
        setConceptToShare(concept);
    };

    const handleCloseShareModal = () => {
        setConceptToShare(null);
    };

    return (
        <div className="container mx-auto px-4 py-24">
            <div className="flex justify-between items-center mb-12">
                <h2 className="text-4xl font-bold gradient-text">Your Brand Concepts</h2>
                <button 
                    onClick={onRegenerate} 
                    disabled={isLoading}
                    className="flex items-center gap-2 px-4 py-2 bg-[#1C1C1E] border border-gray-700 rounded-lg text-white hover:bg-gray-800 transition-colors disabled:opacity-50"
                >
                    <RefreshIcon className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
                    Regenerate
                </button>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                {isLoading 
                    ? Array.from({ length: 9 }).map((_, i) => <SkeletonCard key={i} />)
                    : concepts.map((concept, i) => (
                        <BrandCard 
                          key={i} 
                          concept={concept} 
                          onSelect={onSelectConcept} 
                          onShare={handleOpenShareModal}
                          index={i} 
                        />
                    ))
                }
            </div>
            
            {conceptToShare && (
              <ShareModal concept={conceptToShare} onClose={handleCloseShareModal} />
            )}
        </div>
    );
};