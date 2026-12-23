import { Clock } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';

interface TimePickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const MINUTES = ['00', '15', '30', '45'];

function formatDisplayTime(hhmm: string): string {
  if (!hhmm) return '';
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(hour12).padStart(2, '0')}:${mStr} ${period}`;
}

export function TimePicker({ value, onChange, placeholder = 'Select time' }: TimePickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const [selectedHour, setSelectedHour] = useState('08');
  const [selectedMinute, setSelectedMinute] = useState('00');
  const [selectedPeriod, setSelectedPeriod] = useState<'AM' | 'PM'>('AM');

  useEffect(() => {
    if (value) {
      const [hStr, mStr] = value.split(':');
      const h = Number(hStr);
      setSelectedPeriod(h >= 12 ? 'PM' : 'AM');
      const hour12 = h % 12 === 0 ? 12 : h % 12;
      setSelectedHour(String(hour12).padStart(2, '0'));
      setSelectedMinute(mStr);
    }
  }, [value]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function applyTime(hour12: string, minute: string, period: 'AM' | 'PM') {
    let h = Number(hour12);
    if (period === 'AM' && h === 12) h = 0;
    if (period === 'PM' && h !== 12) h += 12;
    onChange(`${String(h).padStart(2, '0')}:${minute}`);
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between border border-neutral-300 bg-white px-3 py-2 body-sm rounded-none motion-fast hover:border-black focus:outline-none focus:border-black"
      >
        <span className={value ? 'text-black' : 'text-neutral-400'}>
          {value ? formatDisplayTime(value) : placeholder}
        </span>
        <Clock size={16} className="text-neutral-600" />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-30 mt-1 w-64 border border-neutral-300 bg-white p-3 rounded-none shadow-sm">
          <div className="grid grid-cols-3 gap-2">
            <div className="max-h-44 overflow-y-auto border border-neutral-200">
              {HOURS.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => {
                    setSelectedHour(h);
                    applyTime(h, selectedMinute, selectedPeriod);
                  }}
                  className={`w-full py-1.5 body-sm rounded-none ${
                    selectedHour === h
                      ? 'bg-black text-white font-semibold'
                      : 'hover:bg-neutral-100'
                  }`}
                >
                  {h}
                </button>
              ))}
            </div>

            <div className="max-h-44 overflow-y-auto border border-neutral-200">
              {MINUTES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setSelectedMinute(m);
                    applyTime(selectedHour, m, selectedPeriod);
                  }}
                  className={`w-full py-1.5 body-sm rounded-none ${
                    selectedMinute === m
                      ? 'bg-black text-white font-semibold'
                      : 'hover:bg-neutral-100'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="border border-neutral-200 flex flex-col">
              {(['AM', 'PM'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setSelectedPeriod(p);
                    applyTime(selectedHour, selectedMinute, p);
                    setOpen(false);
                  }}
                  className={`flex-1 py-2 body-sm rounded-none ${
                    selectedPeriod === p
                      ? 'bg-black text-white font-semibold'
                      : 'hover:bg-neutral-100'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
