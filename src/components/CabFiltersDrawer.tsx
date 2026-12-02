import React, { useEffect } from 'react';
import { Check, RotateCcw, SlidersHorizontal, Star, X } from 'lucide-react';
import { CurrencyCode, formatPrice } from '../data/travelData';
import { CAB_SIZE_FILTER_BOXES } from '../utils/cabCarAssets';
import { CabCategory, DEFAULT_CAB_MAX_PRICE } from '../utils/cabResultsUtils';

export interface CabFiltersDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onResetFilters: () => void;
  currency: CurrencyCode;
  matchedCount: number;
  activeFilterCount: number;
  cabMaxPrice: number;
  setCabMaxPrice: (val: number) => void;
  cabSelectedCategories: CabCategory[];
  setCabSelectedCategories: React.Dispatch<React.SetStateAction<CabCategory[]>>;
  cabMinRating: number;
  setCabMinRating: (val: number) => void;
}

const CAB_RATING_OPTIONS = [
  { val: 0, label: 'Any Rating' },
  { val: 4.5, label: '4.5+ Very Good' },
  { val: 4.8, label: '4.8+ Top Rated' },
  { val: 4.9, label: '4.9+ Chauffeur Elite' },
];

export const CabFiltersDrawer: React.FC<CabFiltersDrawerProps> = ({
  isOpen,
  onClose,
  onResetFilters,
  currency,
  matchedCount,
  activeFilterCount,
  cabMaxPrice,
  setCabMaxPrice,
  cabSelectedCategories,
  setCabSelectedCategories,
  cabMinRating,
  setCabMinRating,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const toggleCarSize = (category: CabCategory) => {
    setCabSelectedCategories((prev) =>
      prev.includes(category) ? prev.filter((item) => item !== category) : [...prev, category]
    );
  };

  return (
    <div
      className={`fixed inset-0 z-[70] transition-opacity duration-200 ${
        isOpen ? 'opacity-100 pointer-events-auto visible' : 'opacity-0 pointer-events-none invisible'
      }`}
      aria-hidden={!isOpen}
    >
      {/* Dimmed Backdrop */}
      <div
        onClick={onClose}
        data-testid="cab-filters-backdrop"
        className="fixed inset-0 bg-slate-950/45"
      />

      {/* Slide-Over Left Side Panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Cab Filters"
        data-testid="cab-filters-drawer"
        className={`fixed inset-y-0 left-0 w-full max-w-[380px] sm:w-[400px] bg-white shadow-2xl border-r border-slate-200 flex flex-col transition-transform duration-200 ease-out overscroll-contain ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div className="shrink-0 px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <SlidersHorizontal className="w-4 h-4 text-blue-600 shrink-0" />
            <h3 className="font-bold text-sm text-slate-900 tracking-tight">
              Filters
            </h3>
            {activeFilterCount > 0 && (
              <span className="text-xs font-semibold text-blue-600 tabular-nums">
                · {activeFilterCount} active
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onResetFilters}
              className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-blue-50 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset All</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close cab filters"
              data-testid="close-cab-filters-button"
              className="w-8 h-8 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Drawer Scrollable Filters Body */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-6 text-xs">
          {/* 1. Car Size Visual Boxes with Car Images (Hatchback, Sedan, SUV, Luxury) */}
          <div data-testid="cab-size-filter-section">
            <div className="flex items-center justify-between mb-2.5">
              <span className="font-bold text-slate-800 text-xs uppercase tracking-wider">
                Car Size
              </span>
              {cabSelectedCategories.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCabSelectedCategories([])}
                  className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {CAB_SIZE_FILTER_BOXES.map((box) => {
                const isSelected = cabSelectedCategories.includes(box.category);
                return (
                  <button
                    key={box.category}
                    type="button"
                    data-testid={`cab-size-box-${box.category.toLowerCase()}`}
                    aria-pressed={isSelected}
                    onClick={() => toggleCarSize(box.category)}
                    className={`group relative text-left rounded-2xl border overflow-hidden transition-all cursor-pointer flex flex-col ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-500/20 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
                    }`}
                  >
                    <div className="relative w-full aspect-[4/3] bg-slate-100 overflow-hidden">
                      <img
                        src={box.image}
                        alt={`${box.label} cab`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                      />
                      {isSelected && (
                        <span
                          aria-hidden="true"
                          className="absolute top-2 right-2 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-xs"
                        >
                          <Check className="w-3 h-3 stroke-[2.75]" />
                        </span>
                      )}
                    </div>

                    <div className="px-3 py-2.5 flex flex-col gap-0.5">
                      <span
                        className={`font-bold text-xs sm:text-[13px] ${
                          isSelected ? 'text-blue-700' : 'text-slate-900'
                        }`}
                      >
                        {box.label}
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium whitespace-nowrap">
                        👤 {box.seatsSummary} · 🧳 {box.bagsSummary}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Max Cab Fare */}
          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between font-bold text-slate-800 mb-2">
              <span>Max Cab Fare</span>
              <span className="text-blue-700 font-bold tabular-nums">
                {formatPrice(cabMaxPrice, currency)}
              </span>
            </div>
            <input
              type="range"
              min={2000}
              max={DEFAULT_CAB_MAX_PRICE}
              step={500}
              value={cabMaxPrice}
              onChange={(e) => setCabMaxPrice(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-400 tabular-nums mt-1">
              <span>{formatPrice(2000, currency)}</span>
              <span>{formatPrice(DEFAULT_CAB_MAX_PRICE, currency)}</span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 mt-3">
              {[
                { label: 'Under ₹3k', price: 3000 },
                { label: 'Under ₹5k', price: 5000 },
                { label: 'All Fares', price: DEFAULT_CAB_MAX_PRICE },
              ].map((preset) => {
                const isSelected = cabMaxPrice === preset.price;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setCabMaxPrice(preset.price)}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-blue-50 text-blue-700 border-blue-500 font-bold'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Minimum Driver Rating */}
          <div className="pt-4 border-t border-slate-100">
            <span className="font-bold text-slate-800 block mb-2.5">Driver Rating</span>
            <div className="grid grid-cols-2 gap-2">
              {CAB_RATING_OPTIONS.map((opt) => {
                const isSelected = cabMinRating === opt.val;
                return (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setCabMinRating(opt.val)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {opt.val > 0 && (
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500 shrink-0" />
                    )}
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sticky Drawer Footer */}
        <div className="shrink-0 px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-600 font-semibold tabular-nums">
            {matchedCount} {matchedCount === 1 ? 'cab' : 'cabs'} matched
          </div>
          <button
            type="button"
            onClick={onClose}
            data-testid="cab-filters-show-results-button"
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm shadow-sm cursor-pointer transition-colors"
          >
            Show {matchedCount} {matchedCount === 1 ? 'Cab' : 'Cabs'}
          </button>
        </div>
      </div>
    </div>
  );
};
