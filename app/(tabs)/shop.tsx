import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView, Platform, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';
import { useStats } from '../context/StatsContext';

interface ShopItem {
  id: string;
  nombre: string;
  descripcion: string;
  precio: number;
  icon: any;
  color: string;
}

const ITEMS: ShopItem[] = [
  {
    id: 'streak_freeze',
    nombre: 'Protector de Racha',
    descripcion: 'Mantiene tu racha activa aunque no leas por un día entero.',
    precio: 500,
    icon: 'shield-checkmark',
    color: '#4ade80'
  },
  {
    id: 'xp_boost',
    nombre: 'Poción de Sabiduría',
    descripcion: 'Duplica la experiencia que ganas al leer durante las próximas 2 horas.',
    precio: 350,
    icon: 'beaker',
    color: '#a855f7'
  },
  {
    id: 'league_shield',
    nombre: 'Escudo de Liga',
    descripcion: 'Evita que bajes de división si terminas en los últimos puestos de la liga.',
    precio: 1200,
    icon: 'trophy',
    color: '#3b82f6'
  },
  {
    id: 'mystery_box',
    nombre: 'Caja de Sabiduría',
    descripcion: 'Contiene una cantidad aleatoria de esencias o un potenciador sorpresa.',
    precio: 250,
    icon: 'gift',
    color: '#fbbf24'
  }
];

export default function ShopScreen() {
  const { wisdomEssence, purchaseItem } = useStats();
  const { config } = useAppTheme();

  const handlePurchase = (item: ShopItem) => {
    try {
      const saldo = Math.round(wisdomEssence || 0);

      if (saldo < item.precio) {
        // eslint-disable-next-line no-alert
        alert('Esencias insuficientes\n\nNecesitas ' + item.precio + ' Esencias para "' + item.nombre + '".\n\nTu saldo actual: ' + saldo + ' ✨\n\n¡Sigue leyendo para ganar más!');
        return;
      }

      // eslint-disable-next-line no-alert
      const ok = confirm('Confirmar compra\n\n¿Deseas gastar ' + item.precio + ' Esencias en "' + item.nombre + '"?');
      if (!ok) return;

      const success = purchaseItem(item.precio);
      if (success) {
        // eslint-disable-next-line no-alert
        alert('¡Compra exitosa!\n\nHas adquirido "' + item.nombre + '". ¡Disfruta!');
      } else {
        // eslint-disable-next-line no-alert
        alert('Error: No se pudo completar la compra.');
      }
    } catch (e: any) {
      // eslint-disable-next-line no-alert
      alert('Error: ' + (e.message || 'Error desconocido'));
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: config.surface }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: config.onSurface }]}>Tienda</Text>
          <View style={[styles.essenceBadge, { backgroundColor: config.surfaceContainerHigh }]}>
            <Ionicons name="sparkles" size={18} color="#aba3ff" />
            <Text style={[styles.essenceText, { color: config.onSurface }]}>{Math.round(wisdomEssence || 0)}</Text>
          </View>
        </View>

        {ITEMS.map((item) => (
          <TouchableOpacity
            key={item.id}
            activeOpacity={0.7}
            style={[styles.itemCard, { backgroundColor: config.surfaceContainer }]}
            onPress={() => handlePurchase(item)}
          >
            <View style={[styles.itemIconContainer, { backgroundColor: item.color + '20' }]}>
              <Ionicons name={item.icon} size={28} color={item.color} />
            </View>
            <View style={styles.itemInfo}>
              <Text style={[styles.itemName, { color: config.onSurface }]}>{item.nombre}</Text>
              <Text style={[styles.itemDesc, { color: config.onSurfaceVariant }]}>{item.descripcion}</Text>
            </View>
            <View style={[styles.priceTag, { backgroundColor: config.surfaceContainerHigh }]}>
              <Ionicons name="sparkles" size={12} color="#aba3ff" />
              <Text style={[styles.priceText, { color: config.onSurface }]}>{item.precio}</Text>
            </View>
          </TouchableOpacity>
        ))}

        <View style={{ height: 120 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 25, paddingTop: Platform.OS === 'ios' ? 70 : 50 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 35 },
  headerTitle: { fontSize: 34, fontWeight: '900', letterSpacing: -1.5 },
  essenceBadge: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 25 },
  essenceText: { fontWeight: '900', fontSize: 18 },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 24,
    gap: 16,
    marginBottom: 15,
  },
  itemIconContainer: { width: 60, height: 60, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  itemInfo: { flex: 1, gap: 4 },
  itemName: { fontSize: 17, fontWeight: '800' },
  itemDesc: { fontSize: 13, lineHeight: 18, opacity: 0.7 },
  priceTag: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14 },
  priceText: { fontSize: 14, fontWeight: '900' },
});
