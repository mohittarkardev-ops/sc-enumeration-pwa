import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Search, ChevronDown, Check, X } from 'lucide-react';
import { transliterateEnglishToHindi } from '../utils/hindiTransliteration';

/**
 * Bilingual Searchable Dropdown (Supports Hindi & English / Hinglish instant search)
 * Accepts options as string[] or { value, label }[]
 */
export default function SearchableSelect({
  options = [],
  value,
  onChange,
  placeholder = '-- चुनें --',
  searchPlaceholder = 'खोजें (हिंदी या English)...',
  disabled = false,
  className = '',
  maxVisible = 200
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const panelRef = useRef(null);

  const normalizedOptions = useMemo(() => {
    return (options || []).map((opt) =>
      typeof opt === 'object' && opt !== null
        ? { value: opt.value ?? opt.code, label: String(opt.label ?? opt.value ?? opt.code ?? '') }
        : { value: opt, label: String(opt) }
    );
  }, [options]);

  const selectedOption = useMemo(() => {
    return normalizedOptions.find((o) => String(o.value) === String(value));
  }, [normalizedOptions, value]);

  const displayLabel = selectedOption
    ? selectedOption.label
    : value !== undefined && value !== null && value !== ''
    ? String(value)
    : placeholder;

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return normalizedOptions;
    const qHindi = transliterateEnglishToHindi(q).toLowerCase();
    return normalizedOptions.filter((o) => {
      const lbl = o.label.toLowerCase();
      return lbl.includes(q) || (qHindi && lbl.includes(qHindi));
    });
  }, [normalizedOptions, query]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setTimeout(() => {
        inputRef.current?.focus();
        panelRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }, 20);
    }
  }, [isOpen]);

  const handleSelect = (optValue) => {
    setIsOpen(false);
    setQuery('');
    if (onChange) onChange(optValue);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`w-full text-left flex items-center justify-between gap-2 transition-all ${
          disabled ? 'opacity-60 cursor-not-allowed bg-slate-100' : 'cursor-pointer'
        } ${
          className ||
          'px-2.5 py-2 border border-slate-300 rounded-lg text-xs font-semibold bg-white text-slate-900 hover:border-[#0B3B60]'
        }`}
      >
        <span className={`truncate ${!selectedOption && !value ? 'text-slate-400' : ''}`}>
          {displayLabel}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${isOpen ? 'rotate-180 text-[#0B3B60]' : ''}`}
        />
      </button>

      {isOpen && (
        <div
          ref={panelRef}
          className="absolute left-0 right-0 z-50 mt-1 bg-white border-2 border-[#0B3B60]/80 rounded-xl shadow-2xl overflow-hidden animate-fadeIn"
        >
          {/* Sticky Search Bar */}
          <div className="p-2 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5">
            <Search className="w-3.5 h-3.5 text-[#0B3B60] shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full bg-white px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B3B60]/25 focus:border-[#0B3B60]"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
                title="खोज साफ़ करें"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Count Bar */}
          <div className="px-2.5 py-1 bg-slate-50/70 border-b border-slate-100 text-[10px] font-bold text-slate-500 flex items-center justify-between">
            <span>{filteredOptions.length} विकल्प उपलब्ध</span>
            {query && <span className="text-[#0B3B60]">खोज: "{query}"</span>}
          </div>

          {/* Options List */}
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 momentum-scroll">
            {filteredOptions.length === 0 ? (
              <div className="p-3 text-center text-xs text-slate-500 font-semibold">
                कोई मिलान नहीं मिला ("{query}")
              </div>
            ) : (
              filteredOptions.slice(0, maxVisible).map((opt) => {
                const isSelected = String(opt.value) === String(value);
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() => handleSelect(opt.value)}
                    className={`w-full text-left px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'bg-[#0B3B60] text-white font-bold'
                        : 'text-slate-800 hover:bg-sky-50'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
