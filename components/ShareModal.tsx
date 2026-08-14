import React, { useState, useEffect } from 'react';
import { BrandConcept } from '../types';

interface ShareModalProps {
    concept: BrandConcept;
    onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({ concept, onClose }) => {
    const [copyStatus, setCopyStatus] = useState('Copy');
    const shareUrl = `https://brand.ai/share/${concept.name.toLowerCase().replace(/\s+/g, '-')}`;

    useEffect(() => {
        const handleEsc = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleEsc);
        return () => {
            window.removeEventListener('keydown', handleEsc);
        };
    }, [onClose]);

    const handleCopy = () => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(shareUrl).then(() => {
                setCopyStatus('Copied!');
                setTimeout(() => setCopyStatus('Copy'), 2000);
            }, () => {
                setCopyStatus('Failed!');
                setTimeout(() => setCopyStatus('Copy'), 2000);
            });
        }
    };

    return (
        <div 
            role="dialog"
            aria-modal="true"
            aria-labelledby="share-modal-title"
            className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-fade-in"
            onClick={onClose}
        >
            <div 
                className="glassmorphism rounded-xl w-full max-w-md p-6 relative"
                onClick={(e) => e.stopPropagation()}
            >
                <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white text-2xl leading-none" aria-label="Close modal">&times;</button>
                <h2 id="share-modal-title" className="text-2xl font-bold mb-4 text-white">Share "{concept.name}"</h2>
                
                <div className="mb-6">
                    <label htmlFor="share-link" className="text-sm text-gray-400 mb-2 block">Copy Link</label>
                    <div className="flex items-center bg-[#1C1C1E] border border-gray-700 rounded-lg">
                        <input 
                            id="share-link"
                            type="text" 
                            readOnly 
                            value={shareUrl} 
                            className="bg-transparent p-3 text-white w-full focus:outline-none"
                        />
                        <button 
                            onClick={handleCopy}
                            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-r-lg transition-colors min-w-[80px]"
                        >
                            {copyStatus}
                        </button>
                    </div>
                </div>
                
                <div>
                    <p className="text-sm text-gray-400 mb-2 block">Share on Social Media</p>
                    <div className="flex space-x-4">
                        <button className="flex-1 text-center py-3 bg-white/10 rounded-lg hover:bg-white/20 transition-colors">X / Twitter</button>
                        <button className="flex-1 text-center py-3 bg-white/10 rounded-lg hover:bg-white/20 transition-colors">Facebook</button>
                        <button className="flex-1 text-center py-3 bg-white/10 rounded-lg hover:bg-white/20 transition-colors">LinkedIn</button>
                    </div>
                </div>
            </div>
        </div>
    );
};
