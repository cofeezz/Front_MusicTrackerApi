import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Button from '@components/Button';
import Message from '@components/Message';
import Screen from '@components/Screen';
import Section from '@components/Section';
import TextField from '@components/TextField';
import TrackItem from '@components/TrackItem';
import { useSession } from '@context/SessionContext';
import { addTrackToPlaylist, deletePlaylist, fetchPlaylist, removeTrackFromPlaylist, searchTracks } from '@api';
import { confirmAction } from '@utils/confirm';
import { colors, radius, spacing } from '@theme';

export default function PlaylistDetailsScreen({ navigation, route }) {
  const { playlistId, name } = route.params;
  const { session, authed } = useSession();
  const [playlist, setPlaylist] = useState(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: 'info', text: '' });
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setPlaylist(await fetchPlaylist(playlistId));
      setFeedback({ type: 'info', text: '' });
    } catch (error) {
      setFeedback({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  }, [playlistId]);

  useEffect(() => {
    load();
  }, [load]);

  const mine = playlist ? playlist.ownerId === session.userId : false;

  const run = async (action, successText) => {
    setBusy(true);
    setFeedback({ type: 'info', text: '' });
    try {
      await action();
      if (successText) {
        setFeedback({ type: 'success', text: successText });
      }
    } catch (error) {
      setFeedback({ type: 'error', text: error.message });
    } finally {
      setBusy(false);
    }
  };

  const search = () =>
    run(async () => {
      if (!query.trim()) {
        throw new Error('Digite o nome da música para buscar.');
      }
      setResults(await searchTracks(query.trim()));
    });

  const add = (track) =>
    run(async () => {
      const updated = await authed((current) => addTrackToPlaylist(playlistId, track.id, current.apiKey));
      setPlaylist(updated);
      setResults(null);
      setQuery('');
    }, `"${track.name}" adicionada.`);

  const remove = (track) =>
    run(async () => {
      const updated = await authed((current) => removeTrackFromPlaylist(playlistId, track.id, current.apiKey));
      setPlaylist(updated);
    });

  const removePlaylist = () =>
    confirmAction('Apagar playlist', 'Essa ação não pode ser desfeita.', 'Apagar', () =>
      run(async () => {
        await authed((current) => deletePlaylist(playlistId, current.apiKey));
        navigation.goBack();
      })
    );

  return (
    <Screen
      title={playlist ? playlist.name : name}
      subtitle={playlist ? `por ${playlist.ownerUsername}` : ''}
      username={session.username}
      onBack={() => navigation.goBack()}
      dock={false}
    >
      {loading ? <ActivityIndicator color={colors.accent} /> : null}
      <Message type={feedback.type} text={feedback.text} />
      {playlist ? (
        <>
          <Section
            title="Faixas"
            subtitle={mine ? 'Você é a dona ou o dono: pode adicionar e remover.' : 'Só o dono pode alterar esta playlist.'}
          >
            {playlist.tracks.length === 0 ? <Text style={styles.empty}>Esta playlist ainda está vazia.</Text> : null}
            {playlist.tracks.map((track) => (
              <View key={track.id} style={styles.trackRow}>
                <View style={styles.trackTexts}>
                  <Text style={styles.trackName} numberOfLines={1}>{track.name}</Text>
                  <Text style={styles.trackArtist} numberOfLines={1}>{track.artist.name}</Text>
                </View>
                {mine ? (
                  <Pressable
                    onPress={() => remove(track)}
                    disabled={busy}
                    accessibilityRole="button"
                    accessibilityLabel={`Remover ${track.name}`}
                    style={styles.removeButton}
                  >
                    <Ionicons name="close-circle" size={28} color={colors.danger} />
                  </Pressable>
                ) : null}
              </View>
            ))}
          </Section>
          {mine ? (
            <>
              <Section title="Adicionar música" subtitle="Busque no catálogo e toque numa música para adicioná-la.">
                <TextField label="Buscar música" value={query} onChangeText={setQuery} placeholder="nome da música" />
                <Button title="Buscar" variant="secondary" onPress={search} loading={busy} />
                {results && results.length === 0 ? <Text style={styles.empty}>Nenhuma música encontrada.</Text> : null}
                {results
                  ? results.map((track) => (
                      <TrackItem key={track.id} name={track.name} artistName={track.artist.name} onPress={() => add(track)} />
                    ))
                  : null}
              </Section>
              <Button title="Apagar playlist" variant="danger" onPress={removePlaylist} disabled={busy} />
            </>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  trackTexts: {
    flex: 1,
    gap: 2,
  },
  trackName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  trackArtist: {
    color: colors.muted,
    fontSize: 13,
  },
  removeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
