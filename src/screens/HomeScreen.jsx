import { useCallback, useState } from 'react';
import Button from '@components/Button';
import RankingSection from '@components/RankingSection';
import Screen from '@components/Screen';
import { useSession } from '@context/SessionContext';
import { fetchRanking } from '@api';
import { useFocusLoad } from '@utils/useFocusLoad';

const PERIODS = [
  { key: 'all', label: 'De sempre' },
  { key: 'month', label: 'Este mês' },
];

export default function HomeScreen({ navigation }) {
  const { session, authed } = useSession();
  const [period, setPeriod] = useState('all');
  const [ranking, setRanking] = useState({ items: [], loading: false, error: '' });

  const load = useCallback(async () => {
    setRanking((current) => ({ ...current, loading: true, error: '' }));
    try {
      const items = await authed((current) =>
        fetchRanking(
          { userId: current.userId, monthly: period === 'month', limit: period === 'month' ? 3 : 10 },
          current.apiKey
        )
      );
      setRanking({ items, loading: false, error: '' });
    } catch (error) {
      setRanking({ items: [], loading: false, error: error.message });
    }
  }, [authed, period]);

  useFocusLoad(load);

  return (
    <Screen title="Início" subtitle={`Olá, ${session.username}!`} username={session.username}>
      <RankingSection
        title="Suas faixas mais ouvidas"
        subtitle="O ranking é pessoal: conta só as suas escutas."
        periods={PERIODS}
        period={period}
        onPeriodChange={setPeriod}
        items={ranking.items}
        loading={ranking.loading}
        error={ranking.error}
        onRefresh={load}
      />
      <Button title="Comparar com a comunidade" variant="secondary" onPress={() => navigation.navigate('Community')} />
    </Screen>
  );
}
