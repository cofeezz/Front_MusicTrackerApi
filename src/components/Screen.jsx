import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AeroBackground from './AeroBackground';
import { colors, radius, shadow, spacing } from '../theme';

export default function Screen({ title, subtitle, username, onBack, children, dock = true, right }) {
  const insets = useSafeAreaInsets();
  const bottomSpace = dock ? 104 + insets.bottom : spacing.xl + insets.bottom;

  return (
    <AeroBackground>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + spacing.md, paddingBottom: bottomSpace },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            {onBack ? (
              <Pressable
                onPress={onBack}
                accessibilityRole="button"
                accessibilityLabel="Voltar"
                style={({ pressed }) => [styles.back, pressed && styles.pressed]}
              >
                <Ionicons name="chevron-back" size={24} color={colors.accentDark} />
              </Pressable>
            ) : null}
            <View style={styles.titles}>
              <Text style={styles.title} accessibilityRole="header">
                {title}
              </Text>
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </View>
            {username ? (
              <View style={styles.userPill}>
                <Ionicons name="person-circle" size={18} color={colors.accentDark} />
                <Text style={styles.userText} numberOfLines={1}>
                  {username}
                </Text>
              </View>
            ) : null}
            {right}
          </View>
          {children}
        </View>
      </ScrollView>
    </AeroBackground>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  content: {
    width: '100%',
    maxWidth: 560,
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  back: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.white,
    boxShadow: shadow.soft,
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
  titles: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  userPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    maxWidth: 140,
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.white,
  },
  userText: {
    color: colors.accentDark,
    fontSize: 13,
    fontWeight: '700',
  },
});
