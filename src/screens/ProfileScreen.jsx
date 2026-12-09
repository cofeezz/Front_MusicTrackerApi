import { useCallback, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Button from '@components/Button';
import Message from '@components/Message';
import Screen from '@components/Screen';
import Section from '@components/Section';
import TextField from '@components/TextField';
import { useListenQueue } from '@context/ListenQueueContext';
import { useSession } from '@context/SessionContext';
import { deleteAccount, deleteProfile, fetchAccount, fetchProfile, saveProfile } from '@api';
import { confirmAction } from '@utils/confirm';
import { colors, spacing } from '@theme';
import { useFocusLoad } from '@utils/useFocusLoad';

export default function ProfileScreen({ navigation }) {
  const { session, authed, logout, accountDeleted } = useSession();
  const { forgetAccount } = useListenQueue();
  const [account, setAccount] = useState(null);
  const [profile, setProfile] = useState(null);
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: 'info', text: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [accountData, profileData] = await authed((current) =>
        Promise.all([fetchAccount(current.userId, current.apiKey), fetchProfile(current.userId, current.apiKey)])
      );
      setAccount(accountData);
      setProfile(profileData);
      setAvatarFailed(false);
      setBio(profileData && profileData.bio ? profileData.bio : '');
      setAvatarUrl(profileData && profileData.avatarUrl ? profileData.avatarUrl : '');
    } catch (error) {
      setFeedback({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  }, [authed]);

  useFocusLoad(load);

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

  const save = () =>
    run(async () => {
      const saved = await authed((current) =>
        saveProfile(
          { id: profile ? profile.id : null, userId: current.userId, bio: bio.trim(), avatarUrl: avatarUrl.trim() },
          current.apiKey
        )
      );
      setProfile(saved);
    }, 'Perfil salvo.');

  const removeProfile = () =>
    confirmAction('Apagar perfil', 'Sua bio e seu avatar serão removidos.', 'Apagar', () =>
      run(async () => {
        await authed((current) => deleteProfile(profile.id, current.apiKey));
        setProfile(null);
        setBio('');
        setAvatarUrl('');
      }, 'Perfil apagado.')
    );

  const removeAccount = () =>
    confirmAction(
      'Apagar conta',
      'Sua conta, chaves, perfil, escutas e playlists serão apagados. Essa ação não pode ser desfeita.',
      'Apagar tudo',
      () =>
        run(async () => {
          await authed((current) => deleteAccount(current.userId, current.apiKey));
          await forgetAccount();
          accountDeleted();
        })
    );

  return (
    <Screen title="Perfil" username={session.username}>
      {loading ? <ActivityIndicator color={colors.accent} /> : null}
      <Message type={feedback.type} text={feedback.text} />
      <Section title="Sua conta" subtitle="Só você vê estes dados.">
        <View style={styles.identity}>
          {profile && profile.avatarUrl && !avatarFailed ? (
            <Image
              source={{ uri: profile.avatarUrl }}
              style={styles.avatar}
              accessibilityLabel="Seu avatar"
              onError={() => setAvatarFailed(true)}
            />
          ) : (
            <View style={styles.avatarFallback}>
              <Ionicons name="person" size={34} color={colors.accentDark} />
            </View>
          )}
          <View style={styles.identityTexts}>
            <Text style={styles.username}>{account ? account.username : session.username}</Text>
            <Text style={styles.email}>{account ? account.email : ''}</Text>
          </View>
        </View>
      </Section>
      <Section title="Seu perfil" subtitle={profile ? 'Edite a sua bio e o seu avatar.' : 'Você ainda não criou o seu perfil.'}>
        <TextField label="Bio (até 300 caracteres)" value={bio} onChangeText={setBio} placeholder="conte um pouco sobre você" multiline autoCapitalize="sentences" />
        <TextField label="URL do avatar" value={avatarUrl} onChangeText={setAvatarUrl} placeholder="https://..." keyboardType="url" />
        <Button title={profile ? 'Salvar perfil' : 'Criar perfil'} onPress={save} loading={busy} />
        {profile ? <Button title="Apagar perfil" variant="secondary" onPress={removeProfile} disabled={busy} /> : null}
      </Section>
      <Section title="Catálogo" subtitle="Veja e corrija os artistas que você cadastrou.">
        <Button title="Abrir catálogo de artistas" variant="secondary" onPress={() => navigation.navigate('Artists')} />
      </Section>
      <Section title="Sessão e conta">
        <Button title="Sair" variant="secondary" onPress={logout} disabled={busy} />
        <Button title="Apagar minha conta" variant="danger" onPress={removeAccount} disabled={busy} />
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    borderColor: colors.white,
    backgroundColor: colors.accentSoft,
  },
  avatarFallback: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.white,
    backgroundColor: colors.accentSoft,
  },
  identityTexts: {
    flex: 1,
    gap: 2,
  },
  username: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
  },
  email: {
    color: colors.muted,
    fontSize: 14,
  },
});
