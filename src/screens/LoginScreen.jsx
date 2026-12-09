import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AuthSection from '@components/AuthSection';
import Screen from '@components/Screen';
import { useSession } from '@context/SessionContext';
import { colors, gradients, shadow, spacing } from '@theme';

const PRIVACY_NOTICE =
  'Seu e-mail e suas escutas são privados: só você os vê. Ao criar a conta, você concorda que suas escutas poderão ser usadas, de forma agregada e anônima, para comparar seu ranking com o da comunidade (por exemplo, a porcentagem de ouvintes de cada música), sem mostrar nomes a ninguém.';

export default function LoginScreen() {
  const { login, register, authLoading, authError, authNotice } = useSession();

  return (
    <Screen title="Music Tracker" subtitle="O diário das músicas que você ouve." dock={false}>
      <View style={styles.logoRow}>
        <LinearGradient colors={gradients.button} style={styles.logo}>
          <Ionicons name="musical-notes" size={40} color={colors.white} />
        </LinearGradient>
        <Text style={styles.tagline}>Calmo, simples e só seu.</Text>
      </View>
      <AuthSection
        title="Entrar"
        subtitle="Acompanhe as músicas que você ouve e veja suas favoritas."
        loading={authLoading}
        error={authError}
        notice={authNotice}
        privacyNotice={PRIVACY_NOTICE}
        onLogin={login}
        onRegister={register}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  logoRow: {
    alignItems: 'center',
    gap: spacing.md,
  },
  logo: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: colors.white,
    boxShadow: shadow.glow,
  },
  tagline: {
    color: colors.muted,
    fontSize: 15,
    fontWeight: '600',
  },
});
