import React from 'react';
import { StyleSheet, View, Text, ScrollView, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useStats } from '../context/StatsContext';
import { useAppTheme } from '../context/ThemeContext';

const { width } = Dimensions.get('window');

export default function StatsScreen() {
  const { minutesTotal, wisdomEssence, dailyStreak } = useStats();
  const { config } = useAppTheme();

  return (
    <ScrollView style={[styles.container, { backgroundColor: config.surface }]} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: config.onSurface }]}>Progreso</Text>
        <Text style={[styles.subtitle, { color: config.onSurfaceVariant }]}>Tu camino a la sabiduría</Text>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statCard, { backgroundColor: config.surfaceContainer }]}>
          <Ionicons name="time" size={32} color={config.primary} />
          <Text style={[styles.statValue, { color: config.onSurface }]}>{Math.round(minutesTotal)}</Text>
          <Text style={[styles.statLabel, { color: config.onSurfaceVariant }]}>Minutos Totales</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: config.surfaceContainer }]}>
          <Ionicons name="flame" size={32} color="#ff9e0b" />
          <Text style={[styles.statValue, { color: config.onSurface }]}>{dailyStreak}</Text>
          <Text style={[styles.statLabel, { color: config.onSurfaceVariant }]}>Días de Racha</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: config.surfaceContainer }]}>
          <Ionicons name="sparkles" size={32} color="#aba3ff" />
          <Text style={[styles.statValue, { color: config.onSurface }]}>{Math.round(wisdomEssence)}</Text>
          <Text style={[styles.statLabel, { color: config.onSurfaceVariant }]}>Esencias Ganadas</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: config.surfaceContainer }]}>
          <Ionicons name="star" size={32} color="#10b981" />
          <Text style={[styles.statValue, { color: config.onSurface }]}>{Math.round(minutesTotal / 60)}</Text>
          <Text style={[styles.statLabel, { color: config.onSurfaceVariant }]}>Horas Leídas</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 60 },
  header: { paddingHorizontal: 25, marginBottom: 30 },
  title: { fontSize: 32, fontWeight: '800', letterSpacing: -1 },
  subtitle: { fontSize: 16, marginTop: 4 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 15, paddingHorizontal: 25, paddingBottom: 100 },
  statCard: { width: (width - 65) / 2, padding: 24, borderRadius: 24, gap: 10, alignItems: 'center', justifyContent: 'center' },
  statValue: { fontSize: 28, fontWeight: '800' },
  statLabel: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
});
