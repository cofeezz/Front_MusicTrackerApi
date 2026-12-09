import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useListenQueue } from '@context/ListenQueueContext';
import { captureSupported } from '../../modules/music-capture';
import { lastfmConfigured } from '../lastfm';
import { colors } from '../theme';
import Button from './Button';
import Message from './Message';
import Section from './Section';
import TextField from './TextField';

function formatTime(timestamp) {
  if (!timestamp) {
    return 'ainda não verificado';
  }
  return new Date(timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export default function LastfmCard() {
  const { lastfm, connectLastfm, disconnectLastfm, syncLastfm } = useListenQueue();
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (captureSupported || !lastfmConfigured()) {
    return null;
  }

  const run = async (action) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  };

  if (!lastfm) {
    return (
      <Section
        title="Last.fm"
        subtitle="Use o Spotify ou o Apple Music no iPhone e deixe o Last.fm contar as músicas. O Music Tracker importa sozinho."
      >
        <Text style={styles.text}>
          Crie uma conta gratuita no Last.fm, conecte o Spotify (ou use um app que envie o Apple Music para o Last.fm) e deixe a atividade recente pública. Depois informe o seu usuário abaixo.
        </Text>
        <Text style={styles.text}>
          O Last.fm informa que a música foi ouvida, mas não por quanto tempo: o app estima o tempo pela duração da faixa. Entram as escutas das últimas 24 horas em diante.
        </Text>
        <TextField label="Usuário do Last.fm" value={username} onChangeText={setUsername} />
        <Button title="Conectar" onPress={() => run(() => connectLastfm(username))} loading={busy} />
        <Message type="error" text={error} />
      </Section>
    );
  }

  return (
    <Section title="Last.fm">
      <Message type="success" text={`Conectado como ${lastfm.username}. Última verificação: ${formatTime(lastfm.checkedAt)}.`} />
      <Message type="error" text={lastfm.error || error} />
      <Button title="Sincronizar agora" variant="secondary" onPress={() => run(syncLastfm)} loading={busy} />
      <Button title="Desconectar" variant="ghost" onPress={() => run(disconnectLastfm)} disabled={busy} />
    </Section>
  );
}

const styles = StyleSheet.create({
  text: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
  },
});
