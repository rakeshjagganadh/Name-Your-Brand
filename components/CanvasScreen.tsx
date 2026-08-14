import React, { useState, useRef, useEffect, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { CanvasItem, UserInput, HistoryEntry } from '../types';
import { enhanceConceptSVG, generateCanvasSuggestions } from '../services/geminiService';
import { PlusIcon, MinusIcon, GridIcon, UndoIcon, RedoIcon, SparklesIcon, DownloadIcon, SendIcon } from './icons';
import { safeSvgToDataUrl } from '../utils/svg';

interface CanvasScreenProps {
  initialItems: CanvasItem[];
  userInput: UserInput | null;
}

const suggestionChips = ["Suggest a tagline", "Create a t-shirt mockup", "Make it more modern", "Use a bolder font"];

const svgStringToBase64 = (svgString: string, width: number, height: number): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);

      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject('Could not get canvas context');
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        URL.revokeObjectURL(url);
        const base64 = canvas.toDataURL('image/png').split(',')[1];
        resolve(base64);
      };
      img.onerror = (e) => {
        URL.revokeObjectURL(url);
        reject(`Image load error: ${e}`);
      };
      img.src = url;
    });
};

export const CanvasScreen: React.FC<CanvasScreenProps> = ({ initialItems, userInput }) => {
  const [items, setItems] = useState<CanvasItem[]>(initialItems);
  const [activeItemId, setActiveItemId] = useState<string | null>(initialItems[0]?.id || null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [startPan, setStartPan] = useState({ x: 0, y: 0 });
  const [showGrid, setShowGrid] = useState(true);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [inspectorInput, setInspectorInput] = useState("");
  
  const canvasRef = useRef<HTMLDivElement>(null);
  
  const activeItem = items.find(item => item.id === activeItemId);

  const pushToHistory = useCallback((newItems: CanvasItem[], newActiveId: string | null) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push({ items: newItems, activeItemId: newActiveId });
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [history, historyIndex]);
  
  useEffect(() => {
    if (initialItems.length > 0) {
      pushToHistory(initialItems, initialItems[0]?.id || null);
    }
  }, [initialItems]); // Only run when initialItems changes. Don't add pushToHistory to deps.
  
  const handleUndo = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      setItems(history[newIndex].items);
      setActiveItemId(history[newIndex].activeItemId);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      setItems(history[newIndex].items);
      setActiveItemId(history[newIndex].activeItemId);
    }
  };
  
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.target === canvasRef.current) {
        setIsPanning(true);
        setStartPan({ x: e.clientX - pan.x, y: e.clientY - pan.y });
        setActiveItemId(null);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setPan({ x: e.clientX - startPan.x, y: e.clientY - startPan.y });
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
  };
  
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const newZoom = Math.max(0.1, Math.min(3, zoom - e.deltaY * 0.001));
    setZoom(newZoom);
  };

  const updateItem = (id: string, updates: Partial<CanvasItem>) => {
      const newItems = items.map(item => item.id === id ? { ...item, ...updates } : item);
      setItems(newItems);
  };

  const handleItemDragStop = (id: string, finalPosition: {x: number, y: number}) => {
    const newItems = items.map(item => item.id === id ? { ...item, ...finalPosition } : item);
    pushToHistory(newItems, id);
  }
  
  const handleEnhance = async () => {
      if (!activeItem) return;
      if (!activeItem.logoSvg) {
          alert("Enhance only works on original vector concepts.");
          return;
      }
      setIsAiLoading(true);
      try {
          const newSvg = await enhanceConceptSVG(activeItem.logoSvg, activeItem.name);
          const newId = uuidv4();
          const newItem: CanvasItem = {
              ...activeItem,
              id: newId,
              logoSvg: newSvg,
              displayUrl: safeSvgToDataUrl(newSvg),
              x: activeItem.x + activeItem.width + 20, // Position to the right
              y: activeItem.y,
          };
          const newItems = [...items, newItem];
          setItems(newItems);
          setActiveItemId(newId);
          pushToHistory(newItems, newId);
      } catch (error) {
          console.error("Enhance failed", error);
      } finally {
          setIsAiLoading(false);
      }
  };

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleInstructionSubmit = async (instruction: string) => {
      if (!activeItem || !userInput || !instruction.trim() || isAiLoading) return;
      setIsAiLoading(true);
      setInspectorInput("");
      setErrorMessage(null);
      try {
          let base64Data: string;
          let mimeType: string;

          if (activeItem.displayUrl.startsWith('data:image/svg+xml')) {
              base64Data = await svgStringToBase64(activeItem.logoSvg, activeItem.width, activeItem.height);
              mimeType = 'image/png';
          } else {
              const parts = activeItem.displayUrl.split(',');
              mimeType = parts[0].split(':')[1].split(';')[0];
              base64Data = parts[1];
          }
          
          const result = await generateCanvasSuggestions(userInput, { data: base64Data, mimeType }, instruction);
          
          if (result.type === 'svg' && result.svgData) {
              const newId = uuidv4();
              const newDisplayUrl = safeSvgToDataUrl(result.svgData);
              const newItem: CanvasItem = {
                  ...activeItem,
                  id: newId,
                  logoSvg: result.svgData,
                  displayUrl: newDisplayUrl,
                  x: activeItem.x + activeItem.width + 20,
                  y: activeItem.y,
              };
              const newItems = [...items, newItem];
              setItems(newItems);
              setActiveItemId(newId);
              pushToHistory(newItems, newId);
          } else if (result.type === 'image' && result.imageData) {
              const newId = uuidv4();
              const newDisplayUrl = `data:image/png;base64,${result.imageData}`;
              const newItem: CanvasItem = {
                  ...activeItem,
                  id: newId,
                  logoSvg: '',
                  displayUrl: newDisplayUrl,
                  x: activeItem.x + activeItem.width + 20,
                  y: activeItem.y,
              };
              const newItems = [...items, newItem];
              setItems(newItems);
              setActiveItemId(newId);
              pushToHistory(newItems, newId);
          } else {
              throw new Error("No valid design data received.");
          }
      } catch (error: any) {
          console.error("Suggestion failed", error);
          const msg = error?.message || "Failed to generate design suggestion.";
          setErrorMessage(msg.includes("429") || msg.includes("quota") 
            ? "API quota limit reached for image generation. Please connect a paid API key or try again in a few moments." 
            : "The design agent could not complete the request. Please try again.");
          setTimeout(() => setErrorMessage(null), 6000);
      } finally {
          setIsAiLoading(false);
      }
  };
  
  const downloadSVG = () => {
      if (!activeItem || !activeItem.logoSvg) return;
      const blob = new Blob([activeItem.logoSvg], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activeItem.name}.svg`;
      a.click();
      URL.revokeObjectURL(url);
  };
  
  const downloadPNG = () => {
      if (!activeItem) return;
      const a = document.createElement('a');
      a.href = activeItem.displayUrl;
      a.download = `${activeItem.name}.png`;
      a.click();
  };
  
  return (
    <div className="w-screen h-screen overflow-hidden bg-[#0A0A0A] relative" onMouseUp={handleMouseUp}>
      <div 
        ref={canvasRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onWheel={handleWheel}
        style={showGrid ? {
            backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.1) 1px, transparent 0)',
            backgroundSize: '20px 20px',
        } : {}}
      >
        <div 
            className="transform-origin-top-left"
            style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: '0 0' }}
        >
          {items.map(item => (
            <CanvasItemComponent 
                key={item.id} 
                item={item} 
                isActive={item.id === activeItemId} 
                onClick={() => setActiveItemId(item.id)}
                onUpdate={updateItem}
                onDragStop={handleItemDragStop}
                zoom={zoom}
            />
          ))}
        </div>
      </div>
      
      {/* Layers Panel */}
      {items.length > 1 && (
        <div className="absolute top-24 left-4 p-2 glassmorphism rounded-lg w-56">
          <h3 className="text-sm font-bold px-2 py-1">Layers</h3>
          <ul>
            {items.map(item => (
              <li 
                key={item.id}
                onClick={() => setActiveItemId(item.id)}
                className={`px-2 py-1 rounded cursor-pointer text-sm ${activeItemId === item.id ? 'bg-blue-600 text-white' : 'hover:bg-gray-700'}`}
              >
                {item.name}
              </li>
            ))}
          </ul>
        </div>
      )}
      
      {/* Toolbar */}
      <div className="absolute bottom-4 left-4 flex items-center space-x-2 p-1 glassmorphism rounded-lg">
          <button onClick={() => setZoom(z => Math.max(0.1, z - 0.1))} className="p-2 hover:bg-gray-700 rounded"><MinusIcon className="w-5 h-5"/></button>
          <span className="text-sm w-12 text-center tabular-nums">{Math.round(zoom * 100)}%</span>
          <button onClick={() => setZoom(z => Math.min(3, z + 0.1))} className="p-2 hover:bg-gray-700 rounded"><PlusIcon className="w-5 h-5"/></button>
      </div>

      <div className="absolute bottom-4 right-4 flex items-center space-x-2 p-1 glassmorphism rounded-lg">
          <button onClick={handleUndo} disabled={historyIndex <= 0} className="p-2 hover:bg-gray-700 rounded disabled:opacity-50"><UndoIcon className="w-5 h-5"/></button>
          <button onClick={handleRedo} disabled={historyIndex >= history.length - 1} className="p-2 hover:bg-gray-700 rounded disabled:opacity-50"><RedoIcon className="w-5 h-5"/></button>
          <button onClick={() => setShowGrid(!showGrid)} className={`p-2 rounded ${showGrid ? 'bg-blue-600' : 'hover:bg-gray-700'}`}><GridIcon className="w-5 h-5"/></button>
      </div>
      
      {/* Inspector Panel */}
      {activeItem && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-full max-w-2xl px-4">
            <div className="glassmorphism p-2 rounded-xl flex flex-col gap-2">
                <div className="flex items-center gap-2 px-2 overflow-x-auto pb-1">
                    <button 
                      onClick={handleEnhance} 
                      disabled={!activeItem.logoSvg}
                      className="flex-shrink-0 flex items-center gap-1.5 text-sm px-3 py-1.5 bg-white/10 rounded-md hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed">
                        <SparklesIcon className="w-4 h-4 gradient-text"/> Enhance
                    </button>
                    {suggestionChips.map(chip => (
                        <button key={chip} onClick={() => handleInstructionSubmit(chip)} className="flex-shrink-0 text-sm px-3 py-1.5 bg-white/10 rounded-md hover:bg-white/20">{chip}</button>
                    ))}
                </div>
                <div className="flex items-center gap-2">
                    <input 
                        type="text"
                        value={inspectorInput}
                        onChange={(e) => setInspectorInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                handleInstructionSubmit(inspectorInput);
                            }
                        }}
                        placeholder="Type an instruction, e.g., 'put this on a t-shirt'"
                        className="w-full bg-transparent p-2 text-white placeholder-gray-400 focus:outline-none"
                    />
                    <button
                      onClick={() => handleInstructionSubmit(inspectorInput)}
                      disabled={!inspectorInput.trim() || isAiLoading}
                      className="p-2 rounded-md hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed"
                      aria-label="Submit instruction"
                    >
                      <SendIcon className="w-5 h-5" />
                    </button>
                    <DownloadButton onSvg={downloadSVG} onPng={downloadPNG} canDownloadSvg={!!activeItem.logoSvg} />
                </div>
            </div>
        </div>
      )}
      {isAiLoading && <div className="absolute top-20 left-1/2 -translate-x-1/2 px-4 py-2 bg-blue-600 rounded-lg text-white shadow-lg animate-pulse z-50">Design agent is working...</div>}
      {errorMessage && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 max-w-md px-4 py-2.5 bg-red-900/90 border border-red-500/50 rounded-lg text-white text-sm shadow-xl z-50 flex items-center gap-2">
          <span>{errorMessage}</span>
          <button onClick={() => setErrorMessage(null)} className="ml-auto text-red-200 hover:text-white font-bold">&times;</button>
        </div>
      )}
    </div>
  );
};

const DownloadButton = ({onSvg, onPng, canDownloadSvg}: {onSvg: ()=>void, onPng: ()=>void, canDownloadSvg: boolean}) => {
    const [isOpen, setIsOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (ref.current && !ref.current.contains(event.target as Node)) setIsOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className="relative" ref={ref}>
            <button onClick={() => setIsOpen(!isOpen)} className="p-2 rounded-md hover:bg-white/20"><DownloadIcon className="w-5 h-5"/></button>
            {isOpen && (
                <div className="absolute bottom-full right-0 mb-2 w-32 bg-[#1C1C1E] border border-gray-700 rounded-lg shadow-lg">
                    <button 
                      onClick={()=>{onSvg(); setIsOpen(false);}} 
                      disabled={!canDownloadSvg}
                      className="block w-full text-left px-4 py-2 text-sm hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed">
                      Save as SVG
                    </button>
                    <button onClick={()=>{onPng(); setIsOpen(false);}} className="block w-full text-left px-4 py-2 text-sm hover:bg-gray-700">Save as PNG</button>
                </div>
            )}
        </div>
    )
}

interface CanvasItemComponentProps {
    item: CanvasItem;
    isActive: boolean;
    onClick: () => void;
    onUpdate: (id: string, updates: Partial<CanvasItem>) => void;
    onDragStop: (id: string, pos: { x: number; y: number; }) => void;
    zoom: number;
}
const CanvasItemComponent: React.FC<CanvasItemComponentProps> = ({ item, isActive, onClick, onUpdate, onDragStop, zoom }) => {
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    
    const handleMouseDown = (e: React.MouseEvent) => {
        e.stopPropagation();
        onClick();
        setIsDragging(true);
        setDragStart({
            x: e.clientX / zoom - item.x,
            y: e.clientY / zoom - item.y
        });
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isDragging) return;
        onUpdate(item.id, {
            x: e.clientX / zoom - dragStart.x,
            y: e.clientY / zoom - dragStart.y
        });
    };

    const handleMouseUp = (e: React.MouseEvent) => {
      if(isDragging) {
        setIsDragging(false);
        onDragStop(item.id, {
          x: e.clientX / zoom - dragStart.x,
          y: e.clientY / zoom - dragStart.y
        });
      }
    };
    
    return (
        <div
            className={`absolute select-none cursor-move group ${isActive ? 'z-10' : 'z-0'}`}
            style={{ left: item.x, top: item.y, width: item.width, height: item.height }}
            onMouseDown={handleMouseDown}
            onMouseMove={isDragging ? handleMouseMove : undefined}
            onMouseUp={isDragging ? handleMouseUp : undefined}
            onMouseLeave={isDragging ? handleMouseUp : undefined}
        >
            <img 
              src={item.displayUrl} 
              alt={item.name}
              className="w-full h-full object-contain pointer-events-none rounded-lg"
              draggable="false"
            />
            <div className={`absolute inset-0 border-2 pointer-events-none rounded-lg transition-colors ${isActive ? 'border-blue-500' : 'border-transparent group-hover:border-white/20'}`} />
        </div>
    );
};