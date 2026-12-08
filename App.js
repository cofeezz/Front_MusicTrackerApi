import { SafeAreaProvider } from 'react-native-safe-area-context';
import Routes from '@routes';
import { ListenQueueProvider } from '@context/ListenQueueContext';
import { SessionProvider } from '@context/SessionContext';

export default function App() {
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <ListenQueueProvider>
          <Routes />
        </ListenQueueProvider>
      </SessionProvider>
    </SafeAreaProvider>
  );
}
