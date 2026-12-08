// Preferenze di lettura (dimensione del testo), salvate sul dispositivo.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

const KEY = 'reading.textScale';
export const TEXT_SCALES = [0.9, 1, 1.12, 1.25] as const;

type Reading = { scale: number; cycleScale: () => void };
const Ctx = createContext<Reading>({ scale: 1, cycleScale: () => {} });

export function ReadingProvider({ children }: { children: ReactNode }) {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => {
      const n = Number(v);
      if (TEXT_SCALES.includes(n as (typeof TEXT_SCALES)[number])) setScale(n);
    });
  }, []);

  const cycleScale = useCallback(() => {
    setScale((s) => {
      const i = TEXT_SCALES.indexOf(s as (typeof TEXT_SCALES)[number]);
      const next = TEXT_SCALES[(i + 1) % TEXT_SCALES.length];
      AsyncStorage.setItem(KEY, String(next));
      return next;
    });
  }, []);

  const value = useMemo(() => ({ scale, cycleScale }), [scale, cycleScale]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useReading = () => useContext(Ctx);
