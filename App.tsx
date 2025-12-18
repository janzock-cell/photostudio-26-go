
import React, { useState, useEffect } from 'react';
import ImageUploader from './components/ImageUploader';
import ResultDisplay from './components/ResultDisplay';
import Spinner from './components/Spinner';
import ZoomModal from './components/ZoomModal';
import SaveOptionsModal from './components/SaveOptionsModal';
import CropModal from './components/CropModal';
import AdjustmentPanel, { Adjustments } from './components/AdjustmentPanel';
import MakeupPanel, { MakeupState } from './components/MakeupPanel';
import { editImage } from './services/geminiService';
import type { BatchResult } from './types';

declare global { 
  interface AIStudio { 
    hasSelectedApiKey: () => Promise<boolean>; 
    openSelectKey: () => Promise<void>; 
  } 
  interface Window { aistudio?: AIStudio; } 
}

// DIE ULTIMATIVE MASTER-BIBLIOTHEK (ALLE KATEGORIEN VEREINT)
const CREATIVE_CATEGORIES: Record<string, { name: string, prompt: string }[]> = {
    "SURREAL & DREAM": [
        { name: 'Water Serpents', prompt: 'Surreal high-fashion editorial portrait, 100% face matching, waist-deep in still water, wearing an oversized trench coat. Hyper-realistic serpents emerge and coil around them. Cinematic lighting, 8K.' },
        { name: 'Goldfish Bowl (1:6)', prompt: 'Surreal: Die Person schwimmt in einem riesigen Goldfischglas auf einem Holztisch. Die Person ist im Maßstab 1:6 winzig klein im Vergleich zum Glas und den Goldfischen. Kristallklares Wasser.' },
        { name: 'Clockwork Dreams', prompt: 'Die Person besteht teilweise aus goldenen Zahnrädern und mechanischen Teilen. Viktorianischer Steampunk-Stil, Messing-Finish, rauchiger Hintergrund.' },
        { name: 'Blumenhaar', prompt: 'Portrait where hair blends into a garden of exotic flowers and butterflies, vibrant colors, magical atmosphere.' }
    ],
    "CINEMATIC & MOOD": [
        { name: 'NYC Golden Hour', prompt: 'Urban Portrait in NYC bei Sonnenuntergang, Fokus auf Gesichtstextur, Bokeh von gelben Taxis im Hintergrund.' },
        { name: 'Red Bokeh Street', prompt: 'Cinematic portrait at night, red neon bokeh lights, rainy street reflections, moody atmosphere.' },
        { name: 'Moving Train', prompt: 'Portrait inside a moving subway train, motion blur outside windows, cinematic teal and orange lighting.' },
        { name: 'Window Sunlight', prompt: 'Natural soft sunlight through a window with blind shadows (film noir style) on the face.' },
        { name: 'Dramatic Rain', prompt: 'Heavy rain, cinematic lighting from the side, water droplets on skin and hair, high contrast.' },
        { name: 'Cyber City', prompt: 'Futuristic city background, holographic advertisements, neon rim light, cyberpunk aesthetic.' }
    ],
    "VAMPIRE & NIGHT": [
        { name: 'Regen Vampir (Teal/Red)', prompt: 'Hyperrealistisch 2:3, moderner Vampir im nächtlichen Regen. Gesicht nass, Wasserperlen auf der Haut. Teal & Red Color Grading.' },
        { name: 'Regen Vampir (Rimlight)', prompt: 'Vampir im Regen. Starkes Rimlight für 3D-Effekt. Licht von rechts hellt nasses Haar auf. Farbtemperatur 4000K.' },
        { name: 'Midnight Stalker', prompt: 'Düsteres Portrait in einer verlassenen Gasse. Nur die Augen leuchten schwach. Kinoreife Schatten.' }
    ],
    "ELEGANT & FANTASY": [
        { name: 'Underwater Shark', prompt: 'Ethereal underwater portrait, sharks swimming in background, light rays through water, flowing hair.' },
        { name: 'Opera House Glamour', prompt: 'Luxurious opera house interior, velvet red curtains, golden ornaments, elegant lighting.' },
        { name: 'Gothic Cathedral', prompt: 'Dark gothic cathedral, stained glass windows, candlelight shadows, mysterious atmosphere.' },
        { name: 'Garden Swing', prompt: 'Romantic garden, white flower swing, soft sunlight, flowing dress, spring aesthetic.' }
    ],
    "HORROR & HALLOWEEN": [
        { name: 'Slasher Mask Mystery', prompt: 'Horror movie aesthetic, dark forest, mysterious mask, dramatic moonlight shadows.' },
        { name: 'Stitched Doll', prompt: 'Creepy porcelain doll aesthetic, subtle stitched skin details, vintage nursery background.' },
        { name: 'Halloween Retro (Y2K)', prompt: '90s/Y2K retro halloween party, flash photography, slightly blurry, spooky decorations.' },
        { name: 'Black Widow', prompt: 'Gothic black widow style, lace veil, dark roses, moody mourning atmosphere.' }
    ],
    "BUSINESS & STYLE": [
        { name: 'LinkedIn Professional', prompt: 'Corporate headshot, neutral office background, clean professional lighting, high-end business look.' },
        { name: 'Hollywood Portrait', prompt: 'Classic black and white Hollywood studio lighting, high contrast, glamorous aesthetic.' },
        { name: 'Vintage Car', prompt: 'Driving a classic vintage convertible, silk scarf, wind in hair, 1960s Italian coast style.' },
        { name: 'Motorrad Gasse', prompt: 'Cool biker style, leather jacket, dark alley, motorcycle in background, urban grit.' },
        { name: 'Retro 90s Flair', prompt: 'Vintage 90s magazine style, soft flash, denim outfit, authentic retro film look.' },
        { name: 'Grunge', prompt: 'Dark underground grunge aesthetic, concrete walls, distorted lighting, edgy style.' }
    ],
    "ATMOSPHERE & FX": [
        { name: 'Pink Dream', prompt: 'Monochrome pink lighting and atmosphere, dreamlike and surreal.' },
        { name: 'Magische Atmosphäre', prompt: 'Magical sparkles and light particles floating in the air, ethereal glow.' },
        { name: 'Prisma & Light Leaks', prompt: 'Vintage camera light leaks, rainbow prism reflections, nostalgic film errors.' }
    ]
};

const BEAUTY_STUDIO_PRESETS: Record<string, { name: string, prompt: string }[]> = {
    "HAUT & RETUSCHE": [
        { name: 'High-End Retouch', prompt: 'Professionelle Retusche: Nutze Frequenztrennung für perfekte Haut bei vollem Poren-Erhalt.' },
        { name: 'Dodge & Burn Master', prompt: 'Licht-Shaping: Nutze Dodge & Burn Techniken, um Gesichtszüge plastisch hervorzuheben.' },
        { name: 'Pure Glow', prompt: 'Sanfter Glow-Effekt: Betone die natürlichen Lichtreflexe auf Stirn und Wangen.' }
    ],
    "AUGEN & ZÄHNE": [
        { name: 'Crystal Eyes (PRO+)', prompt: 'ULTRA-PRECISE EYE ENHANCEMENT: Increase iris micro-texture and contrast. Add sharp catchlights.' },
        { name: 'Nature White (Zähne)', prompt: 'Zahn-Aufhellung: Entferne Verfärbungen auf ein natürliches Weiß.' },
        { name: 'Lash Definition', prompt: 'Wimpern-Definition: Verstärke den Kontrast der Wimpern für einen wacheren Blick.' }
    ]
};

const DEFAULT_ADJUSTMENTS: Adjustments = { brightness: 0, contrast: 0, saturation: 0, vibrance: 0, structure: 0, faceLight: 0, dodge: 0, burn: 0 };
const DEFAULT_MAKEUP: MakeupState = { lashes: '', eyeliner: '', lipstick: '', eyeshadow: '', blush: '', skin: '' };

const App: React.FC = () => {
  const [appMode, setAppMode] = useState<'beauty' | 'creative'>('creative');
  const [images, setImages] = useState<{file: File | null; url: string; name: string}[]>([]);
  const [prompt, setPrompt] = useState<string>('');
  const [keepClothing, setKeepClothing] = useState<boolean>(true);
  
  const [isLibraryOpen, setIsLibraryOpen] = useState<boolean>(true);
  const [activePanel, setActivePanel] = useState<'adjustments' | 'makeup' | null>(null);
  
  const [adjustments, setAdjustments] = useState<Adjustments>(DEFAULT_ADJUSTMENTS);
  const [makeup, setMakeup] = useState<MakeupState>(DEFAULT_MAKEUP);
  const [results, setResults] = useState<BatchResult[]>([]);
  const [history, setHistory] = useState<BatchResult[][]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [processingStatus, setProcessingStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [zoomedImage, setZoomedImage] = useState<{src: string; originalSrc?: string} | null>(null);
  const [saveModalData, setSaveModalData] = useState<{ url: string; originalFileName: string } | null>(null);
  const [imageToCrop, setImageToCrop] = useState<{ url: string; index: number; fileName: string } | null>(null);

  const [hasApiKey, setHasApiKey] = useState<boolean>(() => {
    try { if (process.env.API_KEY) return true; } catch (e) {}
    return false;
  });

  const handleImagesSelect = (files: File[]) => {
    const newImages = files.map(file => ({ file, url: URL.createObjectURL(file), name: file.name }));
    setImages(prev => [...prev, ...newImages]);
    setError(null);
  };

  const handleImageRemove = (index: number) => {
    const newImages = [...images];
    URL.revokeObjectURL(newImages[index].url);
    newImages.splice(index, 1);
    setImages(newImages);
  };

  const handleSubmit = async () => {
    if (!hasApiKey && window.aistudio) {
      await window.aistudio.openSelectKey();
      setHasApiKey(true);
    }
    if (images.length === 0) { 
        setError('Bitte lade ein Bild hoch.'); 
        return; 
    }
    
    setIsLoading(true); 
    setError(null);
    const initRes: BatchResult[] = images.map(img => ({ originalUrl: img.url, originalFileName: img.name, result: null, error: null }));
    setResults(initRes);

    const currentResults = [...initRes];
    for (let i = 0; i < images.length; i++) {
      setProcessingStatus(`Rendering ${i + 1}/${images.length}...`);
      try {
        const anatomyLock = "[IDENTITY SECURED]: Preserve facial features, eye shape and bone structure 100%.";
        const clothingRule = keepClothing ? "[CLOTHING LOCK]: Keep original outfit exactly as it is." : "[OUTFIT MATCH]: Change clothes to match the scene perfectly.";
        const finalPrompt = `${prompt}\n\n${anatomyLock}\n${clothingRule}`;
        
        const content = await editImage(images[i].file || images[i].url, finalPrompt);
        
        currentResults[i] = { ...currentResults[i], result: { type: 'image', content } };
        setResults([...currentResults]);
      } catch (e: any) {
        currentResults[i] = { ...currentResults[i], error: e.message || 'Verarbeitungsfehler.' };
        setResults([...currentResults]);
      }
    }
    
    const nextHistory = [...history.slice(0, historyIndex + 1), [...currentResults]];
    setHistory(nextHistory);
    setHistoryIndex(nextHistory.length - 1);
    setIsLoading(false); 
    setProcessingStatus(null);
  };

  const undo = () => { if (historyIndex > 0) { setHistoryIndex(h => h - 1); setResults(history[historyIndex - 1]); } };
  const redo = () => { if (historyIndex < history.length - 1) { setHistoryIndex(h => h + 1); setResults(history[historyIndex + 1]); } };

  // Fix: Corrected typo 'BEAUTY_STUDIES_PRESETS' to 'BEAUTY_STUDIO_PRESETS' and added explicit type mapping to resolve 'unknown' error in entries loop.
  const currentSuggestions: Record<string, { name: string, prompt: string }[]> = appMode === 'beauty' ? BEAUTY_STUDIO_PRESETS : CREATIVE_CATEGORIES;
  const accentColor = appMode === 'beauty' ? 'text-indigo-400' : 'text-pink-400';

  return (
    <div className="min-h-screen bg-black text-white font-sans selection:bg-pink-500/30 overflow-x-hidden">
      <div className="container mx-auto max-w-[1200px] p-4 sm:p-6 pb-24 relative z-10">
        
        {/* Header - Kompakte Schriftgröße zur Vermeidung von Clipping */}
        <header className="flex flex-col items-center mb-6 sm:mb-10 px-4 overflow-visible">
            <div className="flex bg-gray-900/90 p-1 rounded-full mb-6 border border-white/10 backdrop-blur-3xl shadow-2xl">
                <button onClick={() => setAppMode('creative')} className={`px-4 sm:px-8 py-1.5 rounded-full text-[9px] font-black tracking-widest transition-all duration-500 ${appMode === 'creative' ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-xl' : 'text-gray-500 hover:text-gray-300'}`}>CREATIVE FX</button>
                <button onClick={() => setAppMode('beauty')} className={`px-4 sm:px-8 py-1.5 rounded-full text-[9px] font-black tracking-widest transition-all duration-500 ${appMode === 'beauty' ? 'bg-indigo-600 text-white shadow-xl' : 'text-gray-500 hover:text-gray-300'}`}>BEAUTY STUDIO</button>
            </div>
            
            <div className="text-center w-full px-4 overflow-visible relative flex flex-col items-center">
                {/* Header Schriftgröße präzise angepasst */}
                <h1 className="text-[clamp(1.1rem,4vw,3.2rem)] font-black tracking-[0.2em] leading-none mb-2 whitespace-nowrap select-none pointer-events-none uppercase px-6 flex-shrink-0">
                    photostudio-26
                </h1>
                <div className={`text-[clamp(0.9rem,2.8vw,1.8rem)] font-black tracking-[0.6em] transition-all duration-700 select-none uppercase mt-0 px-6 flex-shrink-0 ${accentColor}`}>
                    go!
                </div>
            </div>
            <p className="text-[7px] font-bold opacity-10 tracking-[0.8em] uppercase mt-8">AI PRO PRODUCTION INFRASTRUCTURE</p>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start overflow-visible">
            {/* Left Column */}
            <div className="lg:col-span-5 flex flex-col gap-6 overflow-visible">
                
                <section className="bg-gray-900/30 p-4 sm:p-6 rounded-xl border border-white/5 backdrop-blur-3xl shadow-2xl overflow-visible">
                    <ImageUploader onImagesSelect={handleImagesSelect} images={images} onImageRemove={handleImageRemove} onImageClick={url => setZoomedImage({src: url})} onImageCrop={idx => setImageToCrop({url: images[idx].url, index: idx, fileName: images[idx].name})} isDarkMode={true} />
                </section>

                <section className="bg-gray-900/30 p-4 sm:p-6 rounded-xl border border-white/5 backdrop-blur-3xl shadow-2xl space-y-6 overflow-visible">
                    <div className="flex justify-between items-center px-1 gap-4 overflow-visible">
                        <label className={`text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] px-1 whitespace-nowrap flex-shrink-0 ${accentColor}`}>Prompt Engineering</label>
                        <button onClick={() => setKeepClothing(!keepClothing)} className={`px-3 py-1.5 rounded-full text-[8px] font-black border transition-all flex-shrink-0 ${keepClothing ? 'bg-green-500/10 border-green-500/30 text-green-400' : 'bg-gray-800 border-gray-700 text-gray-500'}`}>
                            {keepClothing ? 'IDENTITY SECURED' : 'OUTFIT ADAPTION'}
                        </button>
                    </div>
                    
                    <textarea 
                        value={prompt} 
                        onChange={e => setPrompt(e.target.value)} 
                        placeholder="Beschreibe deine Vision..." 
                        className="w-full h-28 sm:h-36 p-4 sm:p-6 rounded-lg border border-white/5 bg-black/50 transition-all resize-none text-xs sm:text-base font-medium focus:border-white/20 focus:ring-0 placeholder:opacity-20 shadow-inner" 
                    />
                    
                    <div className="pt-2 border-t border-white/5 overflow-visible">
                        <button onClick={() => setActivePanel(activePanel === null ? 'makeup' : null)} className="w-full py-4 px-4 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 flex justify-between items-center group transition-all overflow-visible">
                             <span className={`text-[10px] font-black tracking-[0.2em] px-1 uppercase transition-colors flex-shrink-0 whitespace-nowrap ${activePanel ? accentColor : 'opacity-40 group-hover:opacity-100'}`}>Studio Tools</span>
                             <div className="flex items-center gap-2">
                                <span className="text-[8px] font-black opacity-30 group-hover:opacity-100 transition-opacity tracking-widest uppercase">{activePanel ? 'ZUKLAPPEN' : 'AUFKLAPPEN'}</span>
                                <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 flex-shrink-0 transition-transform duration-500 ${activePanel ? 'rotate-180' : ''} ${activePanel ? accentColor : 'text-white/20'}`} viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                             </div>
                        </button>
                        
                        {activePanel && (
                            <div className="animate-in fade-in slide-in-from-top-2 duration-300 pb-4 mt-4 overflow-visible">
                                <div className="flex gap-2 p-1 bg-black/40 rounded-lg mb-6 border border-white/5">
                                    <button onClick={() => setActivePanel('makeup')} className={`flex-1 py-2 text-[9px] font-black rounded-md transition-all ${activePanel === 'makeup' ? 'bg-white/10 text-white shadow-lg' : 'opacity-20 hover:opacity-50'}`}>KOSMETIK</button>
                                    <button onClick={() => setActivePanel('adjustments')} className={`flex-1 py-2 text-[9px] font-black rounded-md transition-all ${activePanel === 'adjustments' ? 'bg-white/10 text-white shadow-lg' : 'opacity-20 hover:opacity-50'}`}>TECHNIK</button>
                                </div>
                                {activePanel === 'makeup' ? <MakeupPanel values={makeup} onChange={(k, v) => setMakeup({...makeup, [k]: v})} onReset={() => setMakeup(DEFAULT_MAKEUP)} isDarkMode={true} /> : <AdjustmentPanel values={adjustments} onChange={(k, v) => setAdjustments({...adjustments, [k]: v})} onReset={() => setAdjustments(DEFAULT_ADJUSTMENTS)} isDarkMode={true} />}
                            </div>
                        )}
                    </div>

                    <div className="relative group pt-2">
                        <div className={`absolute -inset-4 bg-gradient-to-r ${appMode === 'creative' ? 'from-pink-600/30 via-purple-600/30 to-indigo-600/30' : 'from-indigo-600/30 to-blue-600/30'} rounded-xl blur-2xl opacity-0 group-hover:opacity-100 transition duration-700`}></div>
                        <button 
                            onClick={handleSubmit} 
                            disabled={isLoading || images.length === 0} 
                            className={`relative w-full py-6 sm:py-8 rounded-xl font-black text-xs sm:text-base tracking-[0.8em] shadow-xl transition-all duration-300 active:scale-95 flex items-center justify-center gap-4 border border-white/10 overflow-hidden ${isLoading ? 'bg-gray-900' : 'bg-black hover:border-white/20 text-white'}`}
                        >
                            <div className={`absolute inset-0 bg-gradient-to-r ${appMode === 'creative' ? 'from-pink-600/20 via-purple-600/20 to-indigo-600/20' : 'from-indigo-600/20 to-blue-600/20'} opacity-30`}></div>
                            <span className="relative z-10">{isLoading ? <><Spinner /> {processingStatus}</> : 'START PRODUCTION'}</span>
                        </button>
                    </div>
                </section>

                {/* INSPIRATION LIBRARY - ALLE KATEGORIEN INKL. SURREAL & VAMPIR */}
                <section className="bg-gray-900/30 p-4 sm:p-6 rounded-xl border border-white/5 backdrop-blur-3xl shadow-2xl overflow-visible">
                    <button onClick={() => setIsLibraryOpen(!isLibraryOpen)} className="w-full flex justify-between items-center group overflow-visible mb-4">
                        <h3 className={`text-[10px] sm:text-[11px] font-black uppercase tracking-[0.2em] px-1 flex-shrink-0 whitespace-nowrap transition-colors ${isLibraryOpen ? accentColor : 'opacity-40 group-hover:opacity-100'}`}>Inspiration Library</h3>
                        <div className="flex items-center gap-2">
                            <span className="text-[8px] font-black opacity-30 group-hover:opacity-100 transition-opacity tracking-widest uppercase">{isLibraryOpen ? 'ZUKLAPPEN' : 'AUFKLAPPEN'}</span>
                            <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 flex-shrink-0 transition-transform duration-500 ${isLibraryOpen ? 'rotate-180' : ''} ${isLibraryOpen ? accentColor : 'text-white/20'}`} viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                        </div>
                    </button>
                    
                    {isLibraryOpen && (
                        <div className="mt-6 animate-in fade-in slide-in-from-top-4 duration-500 pb-2 overflow-visible">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-10 overflow-visible">
                                {Object.entries(currentSuggestions).map(([category, items]) => (
                                    <div key={category} className="group/cat flex flex-col overflow-visible">
                                        <h4 className="text-[9px] font-black opacity-40 mb-4 uppercase tracking-[0.1em] border-b border-white/5 pb-2 px-1 transition-all group-hover/cat:opacity-100 whitespace-nowrap flex-shrink-0">
                                            {category}
                                        </h4>
                                        <div className="flex flex-wrap gap-2 overflow-visible px-0.5">
                                            {items.map(item => (
                                                <button 
                                                    key={item.name} 
                                                    onClick={() => {
                                                        setPrompt(item.prompt); 
                                                        window.scrollTo({top: 200, behavior: 'smooth'});
                                                    }} 
                                                    className="px-3 py-1.5 text-[9px] sm:text-[10px] font-black rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/30 transition-all active:scale-95 shadow-md whitespace-nowrap flex-shrink-0"
                                                >
                                                    {item.name}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </section>
            </div>

            {/* Right Column - Results */}
            <div className="lg:col-span-7 flex flex-col min-h-[500px] lg:min-h-screen space-y-8 sticky lg:top-4 overflow-visible">
                <div className="flex justify-end gap-3 px-2">
                    <button onClick={undo} disabled={historyIndex <= 0} className="p-3 sm:p-4 rounded-full bg-white/5 border border-white/10 text-white disabled:opacity-10 hover:bg-white/10 active:scale-90 transition-all shadow-xl"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg></button>
                    <button onClick={redo} disabled={historyIndex >= history.length - 1} className="p-3 sm:p-4 rounded-full bg-white/5 border border-white/10 text-white disabled:opacity-10 hover:bg-white/10 active:scale-90 transition-all shadow-xl"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg></button>
                </div>
                
                <div className="bg-gray-900/30 flex-grow rounded-xl p-4 sm:p-6 border border-white/5 shadow-2xl backdrop-blur-3xl flex flex-col relative overflow-visible min-h-[450px]">
                    <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                    <div className="flex-grow overflow-visible">
                        <ResultDisplay 
                            results={results} 
                            onImageClick={(u, o) => setZoomedImage({src: u, originalSrc: o})} 
                            onUseResultAsSource={idx => {
                                const res = results[idx].result;
                                if (res?.type === 'image') {
                                    setImages([{file: null, url: res.content, name: `source-${Date.now()}.png`}]);
                                    window.scrollTo({top: 0, behavior: 'smooth'});
                                }
                            }} 
                            onSaveClick={(u, n) => setSaveModalData({url: u, originalFileName: n})} 
                            onRetry={() => handleSubmit()} 
                            isDarkMode={true} 
                        />
                    </div>
                </div>
                <footer className="text-center pb-12 opacity-10 text-[9px] sm:text-[10px] font-black tracking-[0.8em] uppercase select-none overflow-visible">
                    Infrastructure v2.6 // PRO END
                </footer>
            </div>
        </main>
      </div>

      {/* Overlays */}
      {zoomedImage && <ZoomModal src={zoomedImage.src} originalSrc={zoomedImage.originalSrc} onClose={() => setZoomedImage(null)} />}
      {saveModalData && <SaveOptionsModal data={saveModalData} onClose={() => setSaveModalData(null)} />}
      {imageToCrop && <CropModal imageToCrop={imageToCrop} onClose={() => setImageToCrop(null)} onCropSave={(f, i) => { const url = URL.createObjectURL(f); setImages(prev => { const upd = [...prev]; upd[i] = {file: f, url, name: f.name}; return upd; }); setImageToCrop(null); }} />}
    </div>
  );
};

export default App;
