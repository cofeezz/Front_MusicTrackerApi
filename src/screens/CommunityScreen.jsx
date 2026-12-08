import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Button from '@components/Button';
import Message from '@components/Message';
import PercentBar from '@components/PercentBar';
import Screen from '@components/Screen';
import Section from '@components/Section';
import TabBar from '@components/TabBar';
import { useSession } from '@context/SessionContext';
import { fetchCommunityComparison, fetchCommunityTop } from '@api';
import { colors, radius, spacing } from '@theme';
import { useFocusLoad } from '@utils/useFocusLoad';

const MODES = [
  { key: 'compare', label: 'Eu x comunidade' },
  { key: 'top', label: 'Top global' },
];

export default function CommunityScreen() {
  const { session, authed } = useSession();
  const [mode, setMode] = useState('compare');
  const [data, setData] = useState({ totalListeners: 0, tracks: [] });
  const [top, setTop] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (mode === 'compare') {
        const result = await authed((current) =>
          fetchCommunityComparison({ userId: current.userId, limit: 10 }, current.apiKey)
        );
        setData(result);
      } else {
        const result = await authed((current) => fetchCommunityTop({ limit: 10 }, current.apiKey));
        setTop(result);
      }
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [authed, mode]);

  useFocusLoad(load);

  return (
    <Screen
      title="Comunidade"
      subtitle="Só porcentagens: nenhum nome, e-mail ou escuta individual aparece."
      username={session.username}
    >
      <TabBar tabs={MODES} active={mode} onChange={setMode} />
      <Message type="error" text={error} />
      {loading ? <ActivityIndicator color={colors.accent} /> : null}

      {mode === 'compare' ? (
        <Section
          title="Suas faixas na comunidade"
          subtitle={`Ouvintes na comunidade: ${data.totalListeners}. Com poucos usuários, uma porcentagem é mais fácil de associar a alguém.`}
        >
          {!loading && !error && data.tracks.length === 0 ? (
            <Text style={styles.empty}>Registre escutas para ver como você se compara.</Text>
          ) : null}
          {data.tracks.map((track) => (
            <View key={track.trackId} style={styles.card}>
              <Text style={styles.name} numberOfLines={1}>{track.rank}. {track.trackName}</Text>
              <Text style={styles.artist} numberOfLines={1}>{track.artistName} · você ouviu {track.yourTimesListened}x</Text>
              <PercentBar label="Ouvintes que ouviram esta faixa" value={track.listenersPercent} />
              <View style={styles.topRow}>
                <Ionicons name="trophy" size={18} color={colors.goldDark} />
                <Text style={styles.topText}>Você está entre os {track.yourTopPercent}% que mais ouvem</Text>
              </View>
            </View>
          ))}
        </Section>
      ) : (
        <Section title="Mais ouvidas pela comunidade" subtitle="Quanto da comunidade ouviu cada faixa.">
          {!loading && !error && top.length === 0 ? (
            <Text style={styles.empty}>Ainda não há escutas na comunidade.</Text>
          ) : null}
          {top.map((track) => (
            <View key={track.trackId} style={styles.card}>
              <Text style={styles.name} numberOfLines={1}>{track.rank}. {track.trackName}</Text>
              <Text style={styles.artist} numberOfLines={1}>{track.artistName}</Text>
              <PercentBar label="Dos ouvintes" value={track.listenersPercent} gold={track.rank === 1} />
            </View>
          ))}
        </Section>
      )}
      <Button title="Atualizar" variant="secondary" onPress={load} disabled={loading} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: '#FFF3CC',
  },
  topText: {
    flex: 1,
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  name: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  artist: {
    color: colors.muted,
    fontSize: 13,
  },
});
