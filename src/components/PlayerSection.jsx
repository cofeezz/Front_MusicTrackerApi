import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useListenQueue } from '@context/ListenQueueContext';
import { colors, spacing } from '../theme';
import { readTrackMeta } from '../utils/readTags';
import { MIN_SECONDS, finishSession, formatTime, startSession, tickSession } from '../utils/playSession';
import Button from './Button';
import Message from './Message';
import Section from './Section';
import TrackItem from './TrackItem';
import TrackMetaForm from './TrackMetaForm';

const MAX_FILES = 50;

export default function PlayerSection() {
  const { enqueue } = useListenQueue();
  const player = useAudioPlayer(null, { updateInterval: 500 });
  const status = useAudioPlayerStatus(player);
  const [files, setFiles] = useState([]);
  const [current, setCurrent] = useState(-1);
  const [editing, setEditing] = useState(-1);
  const [counted, setCounted] = useState(0);
  const [feedback, setFeedback] = useState({ type: 'info', text: '' });
  const session = useRef(null);
  const live = useRef({ files: [], current: -1, duration: 0, playing: false });
  const commitRef = useRef(null);

  live.current = { files, current, duration: status.duration, playing: status.playing };

  const commit = useCallback(
    (restart) => {
      const { files: list, current: index, duration, playing } = live.current;
      const finished = finishSession(session.current, duration);
      session.current = restart && playing ? startSession(Date.now()) : null;
      setCounted(0);
      if (finished && list[index]) {
        try {
          enqueue({
            title: list[index].title,
            artist: list[index].artist,
            durationSeconds: finished.durationSeconds,
            startedAt: finished.startedAt,
          });
          setFeedback({ type: 'success', text: `Escuta de "${list[index].title}" contabilizada (${formatTime(finished.durationSeconds)}).` });
        } catch (error) {
          setFeedback({ type: 'error', text: error.message });
        }
      }
    },
    [enqueue]
  );

  commitRef.current = commit;

  const play = useCallback(
    (index) => {
      commit(false);
      const file = live.current.files[index];
      if (!file) {
        return;
      }
      live.current.current = index;
      setCurrent(index);
      player.replace({ uri: file.uri });
      session.current = startSession(Date.now());
      player.play();
    },
    [commit, player]
  );

  useEffect(() => {
    if (session.current) {
      session.current = tickSession(session.current, { playing: status.playing, now: Date.now() });
      setCounted(Math.floor(session.current.playedMs / 1000));
    }
    if (status.didJustFinish) {
      const next = live.current.current + 1;
      if (next < live.current.files.length) {
        play(next);
      } else {
        commit(false);
      }
    }
  }, [status]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active' && session.current) {
        commitRef.current(true);
      }
    });
    return () => {
      subscription.remove();
      commitRef.current(false);
    };
  }, []);

  const pick = async () => {
    setFeedback({ type: 'info', text: '' });
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'audio/*', multiple: true });
      if (result.canceled) {
        return;
      }
      const added = await Promise.all(
        result.assets.map(async (asset, index) => ({
          id: `${Date.now()}-${index}`,
          uri: asset.uri,
          ...(await readTrackMeta(asset)),
        }))
      );
      setFiles((previous) => [...previous, ...added].slice(0, MAX_FILES));
    } catch (error) {
      setFeedback({ type: 'error', text: 'Não foi possível abrir os arquivos de áudio.' });
    }
  };

  const toggle = () => {
    if (status.playing) {
      player.pause();
    } else {
      if (!session.current) {
        session.current = startSession(Date.now());
      }
      player.play();
    }
  };

  const stop = () => {
    player.pause();
    commit(false);
    live.current.current = -1;
    setCurrent(-1);
  };

  const saveMeta = (meta) => {
    setFiles((previous) => previous.map((file, index) => (index === editing ? { ...file, ...meta } : file)));
    setEditing(-1);
  };

  const track = files[current];

  return (
    <Section
      title="Player"
      subtitle={`Escolha músicas baixadas no aparelho. A escuta é contabilizada automaticamente a partir de ${MIN_SECONDS} segundos de reprodução, e o tempo vem só do player.`}
    >
      <Button title="Escolher músicas" variant="secondary" onPress={pick} />

      {track ? (
        <View style={styles.now}>
          <Text style={styles.nowTitle} numberOfLines={1}>{track.title}</Text>
          <Text style={styles.nowArtist} numberOfLines={1}>{track.artist}</Text>
          <Text style={styles.time}>
            {formatTime(status.currentTime)} / {formatTime(status.duration)}
          </Text>
          <Text style={styles.counted}>
            Tempo contabilizado: {formatTime(counted)}
            {counted < MIN_SECONDS ? ` (conta a partir de ${formatTime(MIN_SECONDS)})` : ''}
          </Text>
          <Button title={status.playing ? 'Pausar' : 'Tocar'} onPress={toggle} />
          <Button title="Parar e registrar" variant="ghost" onPress={stop} />
        </View>
      ) : null}

      {files.length === 0 ? (
        <Text style={styles.hint}>Nenhuma música escolhida ainda.</Text>
      ) : (
        files.map((file, index) =>
          index === editing ? (
            <TrackMetaForm key={file.id} file={file} onSave={saveMeta} onCancel={() => setEditing(-1)} />
          ) : (
            <TrackItem
              key={file.id}
              name={file.title}
              artistName={file.artist}
              selected={index === current}
              onPress={() => play(index)}
              onEdit={() => setEditing(index)}
            />
          )
        )
      )}

      <Message type={feedback.type} text={feedback.text} />
    </Section>
  );
}

const styles = StyleSheet.create({
  now: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.accentSoft,
  },
  nowTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  nowArtist: {
    color: colors.muted,
    fontSize: 14,
  },
  time: {
    color: colors.text,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  counted: {
    color: colors.accentDark,
    fontSize: 13,
    fontWeight: '600',
  },
  hint: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
});
