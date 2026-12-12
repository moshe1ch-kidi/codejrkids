import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Search, Image as ImageIcon, Upload, Brush, Pencil, ChevronLeft, ChevronRight } from 'lucide-react';
import { getAssetUrl } from '../utils/assets';
import { isChromebookOrLowSpec, getThumbnailUrl } from '../utils/device';
import { Shape } from './PaintEditor';

interface BackgroundGalleryProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (bg: { name: string; url: string; shapes?: Shape[] }) => void;
  onPaintNew?: () => void;
  onEditBackground?: (bg: { name: string; url: string; shapes?: Shape[] }) => void;
}

const ALL_BACKGROUNDS = [
  { id: "Playroom", name: "Playroom", file: "01_cheder_mischakim_640x480.svg", displayName: "Playroom" },
  { id: "BeachClassic", name: "BeachClassic", file: "02_chof_yam_640x480.svg", displayName: "Beach (Classic)" },
  { id: "SpaceClassic", name: "SpaceClassic", file: "03_chalal_640x480.svg", displayName: "Space (Classic)" },
  { id: "UrbanStreet", name: "UrbanStreet", file: "04_rechov_ironi_640x480.svg", displayName: "Urban Street" },
  { id: "MagicForest", name: "MagicForest", file: "05_yaar_kasum_640x480.svg", displayName: "Magic Forest" },
  { id: "CandyKingdom", name: "CandyKingdom", file: "06_mamlechet_mamtakim_640x480.svg", displayName: "Candy Kingdom" },
  { id: "ScienceLab", name: "ScienceLab", file: "07_maabada_madait_640x480.svg", displayName: "Science Lab" },
  { id: "AncientCastle", name: "AncientCastle", file: "08_tira_atika_640x480.svg", displayName: "Ancient Castle" },
  { id: "OceanFloor", name: "OceanFloor", file: "09_karkait_hayam_640x480.svg", displayName: "Ocean Floor" },
  { id: "Volcano", name: "Volcano", file: "10_har_gaash_640x480.svg", displayName: "Volcano" },
  { id: "Apartment", name: "Apartment", file: "Apartment.svg", displayName: "Apartment" },
  { id: "Arctic", name: "Arctic", file: "Arctic.svg", displayName: "Arctic" },
  { id: "BeachDay", name: "BeachDay", file: "BeachDay.svg", displayName: "Beach (Day)" },
  { id: "BeachNight", name: "BeachNight", file: "BeachNight.svg", displayName: "Beach (Night)" },
  { id: "BeachSunrise", name: "BeachSunrise", file: "BeachSunrise.svg", displayName: "Beach (Sunrise)" },
  { id: "Bedroom", name: "Bedroom", file: "Bedroom.svg", displayName: "Bedroom" },
  { id: "City", name: "City", file: "City.svg", displayName: "City" },
  { id: "Classroom", name: "Classroom", file: "Classroom.svg", displayName: "Classroom" },
  { id: "Desert", name: "Desert", file: "Desert.svg", displayName: "Desert" },
  { id: "EmptyRoom", name: "EmptyRoom", file: "EmptyRoom.svg", displayName: "Empty Room" },
  { id: "Fall", name: "Fall", file: "Fall.svg", displayName: "Fall" },
  { id: "Farm", name: "Farm", file: "Farm.svg", displayName: "Farm" },
  { id: "Gym", name: "Gym", file: "Gym.svg", displayName: "Gym" },
  { id: "Gym2", name: "Gym2", file: "Gym2.svg", displayName: "Gym 2" },
  { id: "Igloo", name: "Igloo", file: "Igloo.svg", displayName: "Igloo" },
  { id: "Jungle", name: "Jungle", file: "Jungle.svg", displayName: "Jungle" },
  { id: "Lake", name: "Lake", file: "Lake.svg", displayName: "Lake" },
  { id: "Library", name: "Library", file: "Library.svg", displayName: "Library" },
  { id: "MoonBkg", name: "MoonBkg", file: "MoonBkg.svg", displayName: "Moon" },
  { id: "Park", name: "Park", file: "Park.svg", displayName: "Park" },
  { id: "Pasture", name: "Pasture", file: "Pasture.svg", displayName: "Pasture" },
  { id: "Savannah", name: "Savannah", file: "Savannah.svg", displayName: "Savannah" },
  { id: "School", name: "School", file: "School.svg", displayName: "School" },
  { id: "Space", name: "Space", file: "Space.svg", displayName: "Space" },
  { id: "Spring", name: "Spring", file: "Spring.svg", displayName: "Spring" },
  { id: "Suburbs", name: "Suburbs", file: "Suburbs.svg", displayName: "Suburbs" },
  { id: "Summer", name: "Summer", file: "Summer.svg", displayName: "Summer" },
  { id: "Theatre", name: "Theatre", file: "Theatre.svg", displayName: "Theatre" },
  { id: "Underwater", name: "Underwater", file: "Underwater.svg", displayName: "Underwater" },
  { id: "Winter", name: "Winter", file: "Winter.svg", displayName: "Winter" },
  { id: "Woods", name: "Woods", file: "Woods.svg", displayName: "Woods" },
  { id: "bgbeach812", name: "Beach2", file: "bgbeach812.svg", displayName: "Beach Cove" },
  { id: "castel812", name: "Castle2", file: "castel812.svg", displayName: "Fairytale Castle" },
  { id: "house812", name: "House2", file: "house812.svg", displayName: "Cozy House" },
  { id: "oldship823", name: "PirateShip", file: "oldship823.svg", displayName: "Pirate Ship" },
  { id: "vilage812", name: "Village", file: "vilage812.svg", displayName: "Village" },
  { id: "vilage1812", name: "Village2", file: "vilage1812.svg", displayName: "Village Lane" },
  { id: "way812", name: "CountryRoad", file: "way812.svg", displayName: "Country Road" },
  { id: "wood812", name: "Woods2", file: "wood812.svg", displayName: "Deep Woods" }
];

const BACKGROUNDS_PER_PAGE_FIRST = 9;
const BACKGROUNDS_PER_PAGE = 12;

export function BackgroundGallery({ isOpen, onClose, onSelect, onPaintNew, onEditBackground }: BackgroundGalleryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(0);
  const gridScrollRef = useRef<HTMLDivElement>(null);
  const isLowSpec = useMemo(() => isChromebookOrLowSpec(), []);

  useEffect(() => {
    if (isOpen) {
      setCurrentPage(0);
    }
  }, [isOpen]);

  useEffect(() => {
    setCurrentPage(0);
  }, [searchQuery]);

  useEffect(() => {
    gridScrollRef.current?.scrollTo({ top: 0 });
  }, [currentPage]);

  const filteredBackgrounds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ALL_BACKGROUNDS;
    return ALL_BACKGROUNDS.filter(bg =>
      bg.displayName.toLowerCase().includes(q) ||
      bg.name.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const totalPages = useMemo(() => {
    if (!isLowSpec) return 1;
    if (filteredBackgrounds.length <= BACKGROUNDS_PER_PAGE_FIRST) return 1;
    return 1 + Math.ceil((filteredBackgrounds.length - BACKGROUNDS_PER_PAGE_FIRST) / BACKGROUNDS_PER_PAGE);
  }, [filteredBackgrounds.length, isLowSpec]);

  const safePage = Math.min(currentPage, Math.max(0, totalPages - 1));

  const visibleBackgrounds = useMemo(() => {
    if (!isLowSpec) return filteredBackgrounds;
    if (safePage === 0) {
      return filteredBackgrounds.slice(0, BACKGROUNDS_PER_PAGE_FIRST);
    }
    const start = BACKGROUNDS_PER_PAGE_FIRST + (safePage - 1) * BACKGROUNDS_PER_PAGE;
    return filteredBackgrounds.slice(start, start + BACKGROUNDS_PER_PAGE);
  }, [filteredBackgrounds, isLowSpec, safePage]);

  if (!isOpen) return null;

  const modalBody = (
    <>
      {/* Header */}
      <div className="p-5 sm:p-6 bg-gradient-to-r from-sky-50 to-indigo-50 border-b border-slate-100 flex justify-between items-center shrink-0">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-800 flex items-center gap-2">
            <ImageIcon className="w-6 h-6 text-sky-500" />
            Choose Background
          </h2>
          <p className="text-slate-500 text-sm mt-1">Choose a background for your current scene!</p>
        </div>
        <button
          onClick={onClose}
          className="p-2 rounded-full bg-white hover:bg-slate-100 transition-colors shadow-sm text-slate-500 hover:text-slate-800"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      {/* Search bar */}
      <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3 shrink-0">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search background... (e.g., beach, forest, classroom)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-white border-2 border-slate-200 rounded-2xl focus:border-sky-400 focus:outline-none transition-colors text-slate-700 font-medium"
          />
        </div>
      </div>

      {/* Backgrounds Grid */}
      <div ref={gridScrollRef} className="flex-1 overflow-y-auto p-6 bg-slate-50/30">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {/* Action & Plain cards on first page (or always when not paginated) */}
          {(!isLowSpec || safePage === 0) && (
            <>
              <button
                type="button"
                onClick={() => {
                  if (onPaintNew) {
                    onPaintNew();
                  }
                }}
                className="cursor-pointer bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-dashed border-orange-300 hover:border-orange-400 rounded-3xl p-3 flex flex-col items-center justify-center gap-2 shadow-sm hover:shadow-md transition-colors h-52 relative group text-center"
              >
                <div className="w-20 h-20 flex items-center justify-center bg-white rounded-2xl group-hover:bg-orange-100/40 transition-colors shadow-inner">
                  <div className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center shadow-md">
                    <Brush className="w-6 h-6 text-white stroke-[2.5]" />
                  </div>
                </div>
                <span className="text-orange-800 font-extrabold text-sm tracking-tight text-center">
                  Create New Background
                </span>
              </button>

              <label className="cursor-pointer">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (event) => {
                        const url = event.target?.result as string;
                        onSelect({ name: file.name.split('.')[0], url });
                        onClose();
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                />
                <div className="bg-gradient-to-br from-indigo-50 to-sky-50 border-2 border-dashed border-sky-300 hover:border-sky-400 rounded-3xl p-3 flex flex-col items-center justify-center gap-2 shadow-sm hover:shadow-md transition-colors h-52 relative group">
                  <div className="w-20 h-20 flex items-center justify-center bg-white rounded-2xl group-hover:bg-sky-100/40 transition-colors shadow-inner">
                    <div className="w-12 h-12 bg-sky-500 rounded-full flex items-center justify-center shadow-md">
                      <Upload className="w-6 h-6 text-white stroke-[2.5]" />
                    </div>
                  </div>
                  <span className="text-sky-800 font-extrabold text-sm tracking-tight text-center">
                    Upload Background
                  </span>
                </div>
              </label>

              <div
                role="button"
                tabIndex={0}
                onClick={() => onSelect({ name: 'None', url: '' })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect({ name: 'None', url: '' });
                  }
                }}
                className="cursor-pointer bg-white border-2 border-slate-100 hover:border-sky-300 rounded-3xl p-3 flex flex-col gap-3 shadow-sm hover:shadow-md transition-colors h-52 relative group overflow-hidden"
              >
                {onEditBackground && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditBackground({ name: 'Plain Background', url: '' });
                    }}
                    className="absolute top-2 right-2 w-9 h-9 bg-white border-2 border-orange-400 hover:bg-orange-50 text-orange-600 rounded-full flex items-center justify-center shadow-md z-20 transition-colors"
                    title="Edit background"
                  >
                    <Pencil className="w-4 h-4 stroke-[2.5]" />
                  </button>
                )}
                <div className="flex-1 bg-sky-100 rounded-2xl flex items-center justify-center relative overflow-hidden border border-slate-100">
                  <div className="absolute top-[10%] left-[10%] w-[15%] h-[8%] bg-white rounded-full opacity-60"></div>
                  <div className="absolute top-[25%] right-[15%] w-[20%] h-[10%] bg-white rounded-full opacity-60"></div>
                  <span className="text-sky-600 font-bold text-xs bg-white/90 px-2 py-1 rounded-full shadow-sm z-10">Default Background</span>
                </div>
                <span className="text-slate-700 font-bold text-sm tracking-tight text-center">
                  Plain Background (None)
                </span>
              </div>
            </>
          )}

          {visibleBackgrounds.map((bg) => {
            const fullBgUrl = getAssetUrl(`/background/${bg.file}`);
            const previewUrl = getAssetUrl(getThumbnailUrl(bg.file, 'background'));

            return (
              <div
                key={bg.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelect({ name: bg.displayName, url: fullBgUrl })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect({ name: bg.displayName, url: fullBgUrl });
                  }
                }}
                className="cursor-pointer bg-white border-2 border-slate-100 hover:border-sky-300 rounded-3xl p-3 flex flex-col gap-3 shadow-sm hover:shadow-md transition-colors h-52 relative group overflow-hidden"
              >
                {onEditBackground && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditBackground({ name: bg.displayName, url: fullBgUrl });
                    }}
                    className="absolute top-2 right-2 w-9 h-9 bg-white border-2 border-orange-400 hover:bg-orange-50 text-orange-600 rounded-full flex items-center justify-center shadow-md z-20 transition-colors"
                    title="Edit background"
                  >
                    <Pencil className="w-4 h-4 stroke-[2.5]" />
                  </button>
                )}
                <div className="flex-1 bg-slate-100 rounded-2xl overflow-hidden border border-slate-100">
                  <img
                    src={previewUrl}
                    alt={bg.displayName}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (img.dataset.fallbackApplied) return;
                      img.dataset.fallbackApplied = '1';
                      img.src = fullBgUrl;
                    }}
                    className={`w-full h-full object-cover pointer-events-none select-none ${
                      isLowSpec ? '' : 'transition-transform duration-300 group-hover:scale-105'
                    }`}
                  />
                </div>
                <span className="text-slate-700 font-bold text-sm tracking-tight text-center">
                  {bg.displayName}
                </span>
              </div>
            );
          })}
        </div>

        {filteredBackgrounds.length === 0 && searchQuery !== '' && (
          <div className="flex flex-col items-center justify-center h-64 text-slate-400 gap-4">
            <Search className="w-16 h-16 opacity-40" />
            <span className="text-lg font-medium">No matching backgrounds found</span>
          </div>
        )}
      </div>

      {/* Pagination Bar (Chromebook / Low-Memory mode) */}
      {isLowSpec && totalPages > 1 && (
        <div className="px-6 py-3 border-t border-slate-100 bg-white flex items-center justify-between gap-4 shrink-0">
          <button
            type="button"
            onClick={() => setCurrentPage(p => Math.max(0, p - 1))}
            disabled={safePage === 0}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-sky-100 text-slate-700 font-bold text-sm disabled:opacity-40 disabled:pointer-events-none transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>
          <span className="text-sm font-bold text-slate-600">
            Page {safePage + 1} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setCurrentPage(p => Math.min(totalPages - 1, p + 1))}
            disabled={safePage >= totalPages - 1}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-sky-100 text-slate-700 font-bold text-sm disabled:opacity-40 disabled:pointer-events-none transition-colors"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </>
  );

  if (isLowSpec) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/60"
        />
        <div className="relative bg-white w-full max-w-4xl h-[80vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-slate-100 z-10">
          {modalBody}
        </div>
      </div>
    );
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="relative bg-white w-full max-w-4xl h-[80vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-slate-100 z-10"
        >
          {modalBody}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}


