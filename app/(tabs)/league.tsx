import React from 'react';
import { StyleSheet, View, Text, ScrollView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useStats } from '../context/StatsContext';
import { useAppTheme } from '../context/ThemeContext';
import Animated, { FadeInUp } from 'react-native-reanimated';

export default function LeagueScreen() {
  const { league, experience, rivals, cycleEndDate } = useStats();
  const { config } = useAppTheme();

  const LEAGUE_MATERIALS: Record<string, string> = {
    'Bronce': '#cd7f32',
    'Plata': '#c0c0c0',
    'Oro': '#ffd700',
    'Platino': '#e5e4e2',
    'Diamante': '#b9f2ff'
  };

  const materialColor = LEAGUE_MATERIALS[league] || '#cd7f32';

  const sortedLeaderboard = [...rivals, { id: 'user', name: 'Tú', experience: experience }]
    .sort((a, b) => b.experience - a.experience);
  
  const userRank = sortedLeaderboard.findIndex(p => p.id === 'user') + 1;
  const promoSlots: Record<string, number> = { 'Bronce': 10, 'Plata': 7, 'Oro': 5, 'Platino': 2, 'Diamante': 0 };
  const isInPromo = userRank <= promoSlots[league];

  const daysLeft = Math.ceil((new Date(cycleEndDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24));

  return (
    <ScrollView style={[styles.container, { backgroundColor: config.surface }]} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: config.onSurface }]}>Liga de Aventureros</Text>
        <Text style={[styles.subtitle, { color: config.onSurfaceVariant }]}>Tu posición en el reino de {league}</Text>
      </View>

      <Animated.View entering={FadeInUp.delay(200)} style={[styles.leagueCard, { backgroundColor: config.surfaceContainer, borderColor: materialColor + '40' }]}>
        <View style={styles.leagueHeader}>
          <View style={[styles.leagueIcon, { backgroundColor: materialColor + '20' }]}>
            <Ionicons name="trophy" size={48} color={materialColor} />
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={[styles.leagueTitle, { color: materialColor }]}>Liga {league}</Text>
                <View style={[styles.timerBadge, { backgroundColor: config.surface }]}>
                    <Ionicons name="time-outline" size={12} color={config.onSurfaceVariant} />
                    <Text style={[styles.timerText, { color: config.onSurfaceVariant }]}>{daysLeft}d restantes</Text>
                </View>
            </View>
            <Text style={[styles.leagueSub, { color: config.onSurfaceVariant }]}>
              {isInPromo 
                ? "¡Vas por buen camino! Estás en la zona de ascenso." 
                : "¡No te rindas! Lee un poco más para subir de posición."}
            </Text>
          </View>
        </View>
      </Animated.View>

      <View style={styles.leaderboard}>
        <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: config.onSurface }]}>Tabla de Clasificación</Text>
            <View style={[styles.promoBadge, { backgroundColor: isInPromo ? '#10b98120' : '#f59e0b20' }]}>
                <Text style={{ color: isInPromo ? '#10b981' : '#f59e0b', fontSize: 10, fontWeight: '800' }}>
                  {isInPromo ? 'ZONA DE ASCENSO' : 'PERMANENCIA'}
                </Text>
            </View>
        </View>
        
        <View style={[styles.board, { backgroundColor: config.surfaceContainer, borderColor: config.outlineVariant + '20' }]}>
            {sortedLeaderboard.map((player, idx) => {
              const isUser = player.id === 'user';
              const isPromoting = idx < promoSlots[league];
              
              if (idx > 12 && !isUser) return null; // Show top 12 + user if further down

              return (
                <View key={player.id} style={[styles.rankRow, isUser && { backgroundColor: config.primary + '15', borderRadius: 12 }]}>
                  <Text style={[styles.rankNum, { color: isPromoting ? '#10b981' : config.onSurfaceVariant }]}>
                    {idx + 1}
                  </Text>
                  <View style={styles.rankInfo}>
                    <Text style={[styles.rankName, { color: isUser ? config.primary : config.onSurface }, isUser && { fontWeight: '900' }]}>
                      {player.name}
                    </Text>
                    {isPromoting && <Text style={styles.promoIndicator}>↑ Ascenso</Text>}
                  </View>
                  <Text style={[styles.rankXP, { color: isUser ? config.primary : config.onSurfaceVariant }]}>
                    {Math.round(player.experience)} <Text style={{ fontSize: 10 }}>XP</Text>
                  </Text>
                </View>
              );
            })}
        </View>
        
        <Text style={[styles.footerInfo, { color: config.onSurfaceVariant }]}>
          Los mejores {promoSlots[league]} participantes ascienden al finalizar el ciclo.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: Platform.OS === 'ios' ? 70 : 60 },
  header: { paddingHorizontal: 25, marginBottom: 25 },
  title: { fontSize: 32, fontWeight: '900', letterSpacing: -1 },
  subtitle: { fontSize: 15, marginTop: 4, opacity: 0.8 },
  leagueCard: { marginHorizontal: 20, padding: 25, borderRadius: 30, borderWidth: 1, gap: 20 },
  leagueHeader: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  leagueIcon: { width: 80, height: 80, borderRadius: 28, justifyContent: 'center', alignItems: 'center' },
  leagueTitle: { fontSize: 26, fontWeight: '900' },
  timerBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  timerText: { fontSize: 11, fontWeight: '800' },
  leagueSub: { fontSize: 13, marginTop: 4, lineHeight: 18 },
  leaderboard: { paddingHorizontal: 20, marginTop: 35, paddingBottom: 120 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15, paddingHorizontal: 5 },
  sectionTitle: { fontSize: 20, fontWeight: '800' },
  promoBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  board: { borderRadius: 32, padding: 12, borderWidth: 1, overflow: 'hidden' },
  rankRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 12, gap: 15 },
  rankNum: { width: 28, fontSize: 15, fontWeight: '900', textAlign: 'center' },
  rankInfo: { flex: 1, gap: 2 },
  rankName: { fontSize: 15, fontWeight: '700' },
  promoIndicator: { fontSize: 9, color: '#10b981', fontWeight: '800', textTransform: 'uppercase' },
  rankXP: { fontSize: 15, fontWeight: '800' },
  footerInfo: { fontSize: 11, textAlign: 'center', marginTop: 20, opacity: 0.6, fontStyle: 'italic' },
});

