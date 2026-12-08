import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients, radius, shadow, spacing } from '../theme';

export default function Button({ title, onPress, variant = 'primary', loading = false, disabled = false }) {
  const inactive = disabled || loading;
  const primary = variant === 'primary';
  const danger = variant === 'danger';

  const content = loading ? (
    <ActivityIndicator color={primary || danger ? colors.white : colors.accent} />
  ) : (
    <Text
      style={[
        styles.label,
        (primary || danger) && styles.labelOnColor,
        variant === 'secondary' && styles.secondaryLabel,
        variant === 'ghost' && styles.ghostLabel,
      ]}
    >
      {title}
    </Text>
  );

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.base,
        primary && styles.primary,
        danger && styles.danger,
        variant === 'secondary' && styles.secondary,
        variant === 'ghost' && styles.ghost,
        inactive && styles.inactive,
        pressed && styles.pressed,
      ]}
    >
      {primary ? (
        <LinearGradient colors={gradients.button} style={StyleSheet.absoluteFill} />
      ) : null}
      {primary || danger ? <View pointerEvents="none" style={styles.shine} /> : null}
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 50,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  primary: {
    backgroundColor: colors.accent,
    borderWidth: 1,
    borderColor: colors.accentDark,
    boxShadow: shadow.glow,
  },
  danger: {
    backgroundColor: colors.danger,
    borderWidth: 1,
    borderColor: '#8F2630',
  },
  secondary: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  shine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '38%',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderTopLeftRadius: radius.pill,
    borderTopRightRadius: radius.pill,
  },
  inactive: {
    opacity: 0.55,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
  },
  labelOnColor: {
    color: colors.white,
  },
  secondaryLabel: {
    color: colors.accentDark,
  },
  ghostLabel: {
    color: colors.muted,
  },
});
