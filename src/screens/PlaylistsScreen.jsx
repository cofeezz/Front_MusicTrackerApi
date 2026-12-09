import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Button from '@components/Button';
import Message from '@components/Message';
import PlaylistItem from '@components/PlaylistItem';
import Screen from '@components/Screen';
import Section from '@components/Section';
import TabBar from '@components/TabBar';
import TextField from '@components/TextField';
import { useSession } from '@context/SessionContext';
import { createPlaylist, fetchPlaylists } from '@api';
import { colors, spacing } from '@theme';
import { useFocusLoad } from '@utils/useFocusLoad';

const FILTERS = [
  { key: 'all', label: 'Todas' },
  { key: 'mine', label: 'Minhas' },
];

export default function PlaylistsScreen({ navigation }) {
  const { session, authed } = useSession();
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);

  const load = useCallback(async (nextPage = 0) => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchPlaylists({ page: nextPage });
      setItems((current) => (nextPage === 0 ? result.items : [...current, ...result.items]));
      setPage(nextPage);
      setTotalPages(result.totalPages);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFirstPage = useCallback(() => load(0), [load]);
  useFocusLoad(loadFirstPage);

  const create = async () => {
    if (!name.trim()) {
      setError('Dê um nome para a playlist.');
      return;
    }
    setCreating(true);
    setError('');
    try {
      const playlist = await authed((current) => createPlaylist({ name: name.trim() }, current.apiKey));
      setName('');
      navigation.navigate('PlaylistDetails', { playlistId: playlist.id, name: playlist.name });
    } catch (createError) {
      setError(createError.message);
    } finally {
      setCreating(false);
    }
  };

  const visible = filter === 'mine' ? items.filter((item) => item.ownerId === session.userId) : items;

  return (
    <Screen title="Playlists" subtitle="Todo mundo vê, só o dono altera." username={session.username}>
      <Section title="Nova playlist">
        <TextField label="Nome" value={name} onChangeText={setName} placeholder="ex: Foco pra estudar" autoCapitalize="sentences" />
        <Button title="Criar playlist" onPress={create} loading={creating} />
      </Section>
      <Section title="Playlists">
        <TabBar tabs={FILTERS} active={filter} onChange={setFilter} />
        <Message type="error" text={error} />
        {loading && items.length === 0 ? <ActivityIndicator color={colors.accent} /> : null}
        {!loading && !error && visible.length === 0 ? (
          <Text style={styles.empty}>
            {filter === 'mine' ? 'Você ainda não criou nenhuma playlist.' : 'Ainda não há playlists.'}
          </Text>
        ) : null}
        <View style={styles.list}>
          {visible.map((item) => (
            <PlaylistItem
              key={item.id}
              name={item.name}
              ownerUsername={item.ownerUsername}
              trackCount={item.tracks.length}
              mine={item.ownerId === session.userId}
              onPress={() => navigation.navigate('PlaylistDetails', { playlistId: item.id, name: item.name })}
            />
          ))}
        </View>
        {page + 1 < totalPages ? (
          <Button title="Carregar mais" variant="secondary" onPress={() => load(page + 1)} loading={loading} />
        ) : null}
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
  empty: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
});
