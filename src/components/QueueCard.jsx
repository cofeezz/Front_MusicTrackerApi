import { StyleSheet, Text } from 'react-native';
import { useListenQueue } from '@context/ListenQueueContext';
import { colors } from '../theme';
import Button from './Button';
import Message from './Message';
import Section from './Section';

export default function QueueCard() {
  const { pending, failed, syncing, lastError, flush, dismissFailed } = useListenQueue();

  const summary =
    pending.length === 0
      ? 'Tudo sincronizado.'
      : `${pending.length} ${pending.length === 1 ? 'escuta aguardando' : 'escutas aguardando'} envio. Elas são enviadas sozinhas quando houver conexão.`;

  return (
    <Section title="Fila de escutas" subtitle="As escutas ficam guardadas no aparelho e sobem para o servidor assim que possível.">
      <Text style={styles.summary}>{summary}</Text>
      {pending.length > 0 ? <Button title="Sincronizar agora" variant="secondary" onPress={flush} loading={syncing} /> : null}
      {failed.length > 0 ? (
        <>
          <Message
            type="error"
            text={`${failed.length} ${failed.length === 1 ? 'escuta foi recusada' : 'escutas foram recusadas'} pelo servidor: ${failed[0].error}`}
          />
          <Button title="Descartar recusadas" variant="ghost" onPress={dismissFailed} />
        </>
      ) : null}
      <Message type="error" text={lastError} />
    </Section>
  );
}

const styles = StyleSheet.create({
  summary: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
  },
});
