import { CaretDown } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
}

export function Select({ value, onChange, options, placeholder = 'Select...' }: SelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selected = options.find((opt) => opt.value === value);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full min-w-[160px] flex items-center justify-between gap-3 border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none motion-fast hover:border-black focus:outline-none focus:border-black"
      >
        <span className={selected ? 'text-black' : 'text-neutral-400'}>
          {selected ? selected.label : placeholder}
        </span>
        <CaretDown size={14} className="text-neutral-600 shrink-0" />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1 border border-neutral-300 bg-white rounded-none shadow-sm">
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
              className={`w-full text-left px-3 py-2 body-sm rounded-none motion-fast ${
                opt.value === value
                  ? 'bg-black text-white font-medium'
                  : 'text-neutral-700 hover:bg-neutral-100 hover:text-black'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
