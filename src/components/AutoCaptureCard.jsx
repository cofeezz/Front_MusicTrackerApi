import { useEffect, useState } from 'react';
import { AppState, Platform, StyleSheet, Text } from 'react-native';
import { captureSupported, isAccessGranted, openAccessSettings } from '../../modules/music-capture';
import { colors } from '../theme';
import Button from './Button';
import Message from './Message';
import Section from './Section';

function unsupportedText() {
  if (Platform.OS === 'android') {
    return 'A captura automática só funciona no app instalado pelo APK, não no Expo Go. Enquanto isso, use o player abaixo.';
  }
  if (Platform.OS === 'ios') {
    return 'O iPhone não permite que um app veja o que toca em outros aplicativos. Use o player abaixo: a escuta é contabilizada automaticamente enquanto você toca as músicas por aqui.';
  }
  return 'A captura automática existe só no app Android instalado. Use o player abaixo.';
}

export default function AutoCaptureCard() {
  const [granted, setGranted] = useState(() => isAccessGranted());

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') {
        setGranted(isAccessGranted());
      }
    });
    return () => subscription.remove();
  }, []);

  if (!captureSupported) {
    return (
      <Section title="Captura automática">
        <Text style={styles.text}>{unsupportedText()}</Text>
      </Section>
    );
  }

  if (!granted) {
    return (
      <Section title="Captura automática" subtitle="Para registrar o que você ouve em outros apps, libere o acesso às notificações.">
        <Text style={styles.text}>
          O app só lê o título, o artista e o estado do player. Nada é enviado antes de 30 segundos de reprodução, e o tempo escutado vem sempre do player.
        </Text>
        <Button title="Liberar acesso às notificações" onPress={openAccessSettings} />
        <Message
          type="info"
          text="Se a opção aparecer bloqueada, abra as informações do app, toque nos três pontos e escolha Permitir configurações restritas."
        />
      </Section>
    );
  }

  return (
    <Section title="Captura automática">
      <Message
        type="success"
        text="Ativa. As músicas que você ouve em outros apps de música são registradas a partir de 30 segundos e enviadas ao servidor sozinhas."
      />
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
