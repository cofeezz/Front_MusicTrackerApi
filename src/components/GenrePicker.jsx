import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GENRES } from '../utils/genres';
import { colors, radius, spacing } from '../theme';

export default function GenrePicker({ value, onChange }) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>Gênero</Text>
      <View style={styles.row}>
        {GENRES.map((genre) => {
          const active = genre.value === value;
          return (
            <Pressable
              key={genre.value}
              onPress={() => onChange(genre.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.pill, active && styles.pillActive]}
            >
              <Text style={[styles.pillText, active && styles.pillTextActive]}>{genre.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.xs,
  },
  label: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  pill: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  pillActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  pillText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  pillTextActive: {
    color: colors.accentDark,
  },
});
