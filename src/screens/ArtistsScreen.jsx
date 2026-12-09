import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Button from '@components/Button';
import GenrePicker from '@components/GenrePicker';
import Message from '@components/Message';
import Screen from '@components/Screen';
import Section from '@components/Section';
import TextField from '@components/TextField';
import TrackItem from '@components/TrackItem';
import { useSession } from '@context/SessionContext';
import { deleteArtist, searchArtists, updateArtist } from '@api';
import { confirmAction } from '@utils/confirm';
import { genreLabel } from '@utils/genres';
import { colors, radius, spacing } from '@theme';

export default function ArtistsScreen({ navigation }) {
  const { session, authed } = useSession();
  const [query, setQuery] = useState('');
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [name, setName] = useState('');
  const [genre, setGenre] = useState('OTHER');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: 'info', text: '' });

  const load = useCallback(async (term) => {
    setLoading(true);
    try {
      setArtists(await searchArtists(term, 30));
      setFeedback({ type: 'info', text: '' });
    } catch (error) {
      setFeedback({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load('');
  }, [load]);

  const open = (artist) => {
    setFeedback({ type: 'info', text: '' });
    if (selectedId === artist.id) {
      setSelectedId(null);
      return;
    }
    setSelectedId(artist.id);
    setName(artist.name);
    setGenre(artist.genre);
  };

  const run = async (action, successText) => {
    setBusy(true);
    setFeedback({ type: 'info', text: '' });
    try {
      await action();
      setFeedback({ type: 'success', text: successText });
    } catch (error) {
      setFeedback({ type: 'error', text: error.message });
    } finally {
      setBusy(false);
    }
  };

  const save = () =>
    run(async () => {
      if (!name.trim()) {
        throw new Error('Informe o nome do artista.');
      }
      const saved = await authed((current) => updateArtist(selectedId, { name: name.trim(), genre }, current.apiKey));
      setArtists((previous) => previous.map((artist) => (artist.id === selectedId ? saved : artist)));
    }, 'Artista atualizado.');

  const remove = () =>
    confirmAction('Apagar artista', 'Só é possível apagar artistas sem músicas cadastradas.', 'Apagar', () =>
      run(async () => {
        await authed((current) => deleteArtist(selectedId, current.apiKey));
        setArtists((previous) => previous.filter((artist) => artist.id !== selectedId));
        setSelectedId(null);
      }, 'Artista apagado.')
    );

  return (
    <Screen title="Catálogo" subtitle="Os artistas são cadastrados automaticamente. Aqui você corrige os que cadastrou." username={session.username} onBack={navigation.goBack} dock={false}>
      <Section title="Buscar artista">
        <TextField label="Nome" value={query} onChangeText={setQuery} placeholder="ex: Queen" autoCapitalize="words" />
        <Button title="Buscar" variant="secondary" onPress={() => load(query.trim())} loading={loading} />
      </Section>

      <Section title="Artistas">
        {loading ? <ActivityIndicator color={colors.accent} /> : null}
        {!loading && artists.length === 0 ? <Text style={styles.hint}>Nenhum artista encontrado.</Text> : null}
        {artists.map((artist) =>
          artist.id === selectedId ? (
            <View key={artist.id} style={styles.editor}>
              <TextField label="Nome" value={name} onChangeText={setName} autoCapitalize="words" />
              <GenrePicker value={genre} onChange={setGenre} />
              <Button title="Salvar alterações" onPress={save} loading={busy} />
              <Button title="Apagar artista" variant="danger" onPress={remove} disabled={busy} />
              <Button title="Fechar" variant="ghost" onPress={() => setSelectedId(null)} disabled={busy} />
            </View>
          ) : (
            <TrackItem key={artist.id} name={artist.name} artistName={genreLabel(artist.genre)} selected={false} onPress={() => open(artist)} />
          )
        )}
        <Message type={feedback.type} text={feedback.text} />
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: {
    color: colors.muted,
    fontSize: 14,
  },
  editor: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
});
