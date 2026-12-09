import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { gradients } from '../theme';

const BUBBLES = [
  { size: 220, top: -60, left: -70, opacity: 0.35 },
  { size: 140, top: 160, right: -50, opacity: 0.3 },
  { size: 90, bottom: 220, left: 24, opacity: 0.28 },
  { size: 260, bottom: -110, right: -80, opacity: 0.32 },
];

export default function AeroBackground({ children }) {
  return (
    <LinearGradient colors={gradients.sky} style={styles.fill}>
      {BUBBLES.map((bubble, index) => {
        const { size, opacity, ...position } = bubble;
        return (
          <View
            key={index}
            pointerEvents="none"
            style={[
              styles.bubble,
              { width: size, height: size, borderRadius: size / 2, opacity },
              position,
            ]}
          />
        );
      })}
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  bubble: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
});
