import { useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useSession } from '@context/SessionContext';

export function useFocusLoad(load) {
  const { session } = useSession();
  useFocusEffect(
    useCallback(() => {
      if (session) {
        load();
      }
    }, [load, session])
  );
}
