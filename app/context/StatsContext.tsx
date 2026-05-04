import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type LeagueType = 'Bronce' | 'Plata' | 'Oro' | 'Platino' | 'Diamante';

interface DailyStat {
  date: string;
  minutes: number;
}

interface Rival {
  id: string;
  name: string;
  experience: number;
}

interface StatsContextType {
  minutesTotal: number;
  wisdomEssence: number;
  experience: number;
  dailyStreak: number;
  league: LeagueType;
  history: DailyStat[];
  rivals: Rival[];
  cycleEndDate: string;
  addMinutes: (mins: number) => void;
  purchaseItem: (cost: number) => boolean;
}

const StatsContext = createContext<StatsContextType | undefined>(undefined);

export function StatsProvider({ children }: { children: React.ReactNode }) {
  const [minutesTotal, setMinutesTotal] = useState(0);
  const [wisdomEssence, setWisdomEssence] = useState(0);
  const [experience, setExperience] = useState(0);
  const [dailyStreak, setDailyStreak] = useState(0);
  const [league, setLeague] = useState<LeagueType>('Bronce');
  const [history, setHistory] = useState<DailyStat[]>([]);
  const [rivals, setRivals] = useState<Rival[]>([]);
  const [cycleEndDate, setCycleEndDate] = useState<string>('');

  useEffect(() => {
    async function load() {
      const stored = await AsyncStorage.getItem('@user_stats');
      if (stored) {
        const data = JSON.parse(stored);
        setMinutesTotal(data.minutesTotal || 0);
        setWisdomEssence(data.wisdomEssence || 0);
        setExperience(data.experience || 0);
        setDailyStreak(data.dailyStreak || 0);
        setLeague(data.league || 'Bronce');
        setHistory(data.history || []);
        setRivals(data.rivals || generateRivals(data.league || 'Bronce'));
        setCycleEndDate(data.cycleEndDate || generateCycleEnd());
      } else {
        const initialRivals = generateRivals('Bronce');
        const initialEnd = generateCycleEnd();
        setRivals(initialRivals);
        setCycleEndDate(initialEnd);
        save({ rivals: initialRivals, cycleEndDate: initialEnd });
      }
    }
    load();
  }, []);

  const generateRivals = (league: LeagueType): Rival[] => {
    const names = ['Aragon', 'Legolas', 'Gimli', 'Arwen', 'Galadriel', 'Frodo', 'Sam', 'Merry', 'Pippin', 'Boromir', 'Eowyn', 'Faramir', 'Theoden', 'Eomer', 'Gollum', 'Saruman', 'Gandalf', 'Elrond', 'Bilbo', 'Thorin', 'Balin', 'Dwalin', 'Kili', 'Fili', 'Dori'];
    const baseXP = league === 'Bronce' ? 0 : league === 'Plata' ? 500 : league === 'Oro' ? 1200 : league === 'Platino' ? 2800 : 5500;
    return names.map((name, i) => ({
      id: `rival_${i}`,
      name,
      experience: baseXP + Math.floor(Math.random() * 400)
    }));
  };

  const generateCycleEnd = () => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString();
  };

  const save = async (data: any) => {
    try {
      const current = await AsyncStorage.getItem('@user_stats');
      const existing = current ? JSON.parse(current) : {};
      const merged = { ...existing, ...data };
      await AsyncStorage.setItem('@user_stats', JSON.stringify(merged));
    } catch (e) {
      console.error('Error saving stats:', e);
    }
  };

  const addMinutes = (mins: number) => {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    
    setMinutesTotal(prev => {
      const newVal = Math.round(prev + mins);
      const addedXP = Math.round(mins * 25); // 1 min = 25 XP
      const newXP = (experience || 0) + addedXP;
      const newEssence = Math.round(wisdomEssence + (mins * 10));
      
      setExperience(newXP);
      setWisdomEssence(newEssence);

      const newHistory = [...history];
      const todayIdx = newHistory.findIndex(h => h.date === today);
      if (todayIdx > -1) {
        newHistory[todayIdx].minutes += mins;
      } else {
        newHistory.push({ date: today, minutes: mins });
      }
      setHistory(newHistory);

      let newStreak = dailyStreak;
      const lastDateStr = history.length > 0 ? history[history.length - 1].date : null;
      if (lastDateStr && lastDateStr !== today) {
        const lastDate = new Date(lastDateStr);
        const diff = (now.getTime() - lastDate.getTime()) / (1000 * 3600 * 24);
        if (diff <= 1.5) {
          newStreak += 1;
        } else if (diff > 1.5) {
          newStreak = 1;
        }
        setDailyStreak(newStreak);
      } else if (!lastDateStr) {
        newStreak = 1;
        setDailyStreak(newStreak);
      }

      // Lógica de Ciclo de Liga
      const nowEnd = new Date(cycleEndDate);
      if (now.getTime() > nowEnd.getTime()) {
        const sorted = [...rivals, { id: 'user', name: 'Tú', experience: newXP }].sort((a, b) => b.experience - a.experience);
        const userPos = sorted.findIndex(p => p.id === 'user') + 1;
        
        let newLeague = league;
        const promos: Record<LeagueType, number> = { 'Bronce': 10, 'Plata': 7, 'Oro': 5, 'Platino': 2, 'Diamante': 0 };
        const nextLeague: Record<LeagueType, LeagueType> = { 'Bronce': 'Plata', 'Plata': 'Oro', 'Oro': 'Platino', 'Platino': 'Diamante', 'Diamante': 'Diamante' };
        
        if (userPos <= promos[league]) {
          newLeague = nextLeague[league];
        }

        const newEnd = generateCycleEnd();
        const newRivals = generateRivals(newLeague);
        setLeague(newLeague);
        setCycleEndDate(newEnd);
        setRivals(newRivals);
        setExperience(0); // Reiniciar XP semanal si quieres, o keep total y solo comparar semanal
        // Para simplificar aquí usaremos XP acumulada pero el ranking se reinicia visualmente.
        // El usuario pidió "no que pases si superas lo que se pide", sino por lugar.

        save({ league: newLeague, cycleEndDate: newEnd, rivals: newRivals, experience: newXP });
      } else {
        // Actualizar progreso aleatorio de rivales para que parezca vivo
        if (Math.random() > 0.7) {
          const newRivals = rivals.map(r => ({
            ...r,
            experience: r.experience + Math.floor(Math.random() * 5)
          }));
          setRivals(newRivals);
          save({ rivals: newRivals });
        }
        
        save({
          minutesTotal: newVal,
          wisdomEssence: newEssence,
          experience: newXP,
          dailyStreak: newStreak,
          history: newHistory,
        });
      }

      return newVal;
    });
  };

  const purchaseItem = (cost: number) => {
    if (wisdomEssence >= cost) {
      const newWisdom = wisdomEssence - cost;
      setWisdomEssence(newWisdom);
      save({ minutesTotal, wisdomEssence: newWisdom, experience, dailyStreak, league, history });
      return true;
    }
    return false;
  };

  return (
    <StatsContext.Provider value={{
      minutesTotal, wisdomEssence, experience, dailyStreak, league, history, rivals, cycleEndDate,
      addMinutes, purchaseItem
    }}>
      {children}
    </StatsContext.Provider>
  );
}

export function useStats() {
  const context = useContext(StatsContext);
  if (!context) throw new Error('useStats must be used within StatsProvider');
  return context;
}
