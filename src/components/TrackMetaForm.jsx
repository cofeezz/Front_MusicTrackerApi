import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '../theme';
import Button from './Button';
import Message from './Message';
import TextField from './TextField';

export default function TrackMetaForm({ file, onSave, onCancel }) {
  const [title, setTitle] = useState(file.title);
  const [artist, setArtist] = useState(file.artist);
  const [error, setError] = useState('');

  const save = () => {
    if (!title.trim() || !artist.trim()) {
      setError('Informe o título e o artista.');
      return;
    }
    onSave({ title: title.trim(), artist: artist.trim() });
  };

  return (
    <View style={styles.box}>
      <TextField label="Título" value={title} onChangeText={setTitle} autoCapitalize="words" />
      <TextField label="Artista" value={artist} onChangeText={setArtist} autoCapitalize="words" />
      <Message type="error" text={error} />
      <Button title="Salvar" onPress={save} />
      <Button title="Cancelar" variant="ghost" onPress={onCancel} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
});
