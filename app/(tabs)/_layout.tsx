import { Tabs } from 'expo-router';
import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Platform, View, StyleSheet } from 'react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function TabIcon({ name, color, focused, config }: { name: any; color: string; focused: boolean; config: any }) {
  return (
    <View style={[styles.iconWrap, focused && { backgroundColor: config.primary + '26' }]}>
      <Ionicons name={focused ? name : `${name}-outline` as any} size={22} color={color} />
    </View>
  );
}

export default function TabLayout() {
  const { config } = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: config.primary,
        tabBarInactiveTintColor: config.onSurfaceVariant + '80',
        headerShown: false,
        tabBarStyle: {
          backgroundColor: config.surfaceContainer + 'F0',
          borderTopColor: config.outlineVariant + '25',
          borderTopWidth: 1,
          height: 65 + insets.bottom,
          paddingBottom: insets.bottom > 0 ? insets.bottom : 15,
          paddingTop: 10,
          elevation: 0,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '700',
          letterSpacing: 0.3,
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Librería',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="library" color={color} focused={focused} config={config} />
          ),
        }}
      />

      <Tabs.Screen
        name="stats"
        options={{
          title: 'Progreso',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="stats-chart" color={color} focused={focused} config={config} />
          ),
        }}
      />
      <Tabs.Screen
        name="league"
        options={{
          title: 'Liga',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="trophy" color={color} focused={focused} config={config} />
          ),
        }}
      />
      <Tabs.Screen
        name="shop"
        options={{
          title: 'Tienda',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="basket" color={color} focused={focused} config={config} />
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Personalización',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="settings" color={color} focused={focused} config={config} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerTab: {
    width: 54,
    height: 54,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -10,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
});
