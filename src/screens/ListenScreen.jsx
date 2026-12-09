import AutoCaptureCard from '@components/AutoCaptureCard';
import LastfmCard from '@components/LastfmCard';
import PlayerSection from '@components/PlayerSection';
import QueueCard from '@components/QueueCard';
import Screen from '@components/Screen';
import { useSession } from '@context/SessionContext';

export default function ListenScreen() {
  const { session } = useSession();

  return (
    <Screen title="Escutar" username={session.username}>
      <AutoCaptureCard />
      <LastfmCard />
      <PlayerSection />
      <QueueCard />
    </Screen>
  );
}
