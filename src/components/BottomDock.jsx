import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, gradients, radius, shadow, spacing } from '../theme';

const ITEMS = {
  Home: { label: 'Início', icon: 'home', outline: 'home-outline' },
  Playlists: { label: 'Playlists', icon: 'albums', outline: 'albums-outline' },
  Listen: { label: 'Escutar', icon: 'musical-notes', outline: 'musical-notes' },
  Community: { label: 'Social', icon: 'people', outline: 'people-outline' },
  Profile: { label: 'Perfil', icon: 'person', outline: 'person-outline' },
};

export default function BottomDock({ state, navigation }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, spacing.md) }]} pointerEvents="box-none">
      <View style={styles.dock}>
        {state.routes.map((route, index) => {
          const item = ITEMS[route.name];
          const focused = state.index === index;
          const center = route.name === 'Listen';

          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          if (center) {
            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                accessibilityState={{ selected: focused }}
                style={({ pressed }) => [styles.centerSlot, pressed && styles.pressed]}
              >
                <LinearGradient colors={gradients.button} style={styles.centerBubble}>
                  <View pointerEvents="none" style={styles.centerShine} />
                  <Ionicons name={item.icon} size={30} color={colors.white} />
                </LinearGradient>
                <Text style={[styles.label, focused && styles.labelFocused]}>{item.label}</Text>
              </Pressable>
            );
          }

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              accessibilityState={{ selected: focused }}
              style={({ pressed }) => [styles.slot, pressed && styles.pressed]}
            >
              <View style={[styles.iconBubble, focused && styles.iconBubbleFocused]}>
                <Ionicons
                  name={focused ? item.icon : item.outline}
                  size={22}
                  color={focused ? colors.white : colors.accentDark}
                />
              </View>
              <Text style={[styles.label, focused && styles.labelFocused]} numberOfLines={1}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  dock: {
    width: '100%',
    maxWidth: 560,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderWidth: 1,
    borderColor: colors.white,
    boxShadow: shadow.soft,
  },
  slot: {
    flex: 1,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 2,
  },
  centerSlot: {
    flex: 1.2,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 2,
    marginTop: -26,
  },
  centerBubble: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: colors.white,
    boxShadow: shadow.glow,
  },
  centerShine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '42%',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  iconBubble: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
  },
  iconBubbleFocused: {
    backgroundColor: colors.accent,
    boxShadow: shadow.glow,
  },
  label: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '600',
  },
  labelFocused: {
    color: colors.accentDark,
    fontWeight: '800',
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
});
