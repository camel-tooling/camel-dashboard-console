import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { CamelAppKind } from '../../types';
import { getCondition, PRESSURE_CONDITION_TYPES } from './camelAppAccessors';

type PressureLabels = { pressure: string; ok: string };

export const usePressureLabels = () => {
  const { t } = useTranslation('plugin__camel-dashboard-console');

  const labels = useMemo<Record<string, PressureLabels>>(
    () => ({
      MemoryPressure: { pressure: t('Memory Pressure'), ok: t('Memory OK') },
      CPUPressure: { pressure: t('CPU Pressure'), ok: t('CPU OK') },
    }),
    [t],
  );

  // translated names of the pressure conditions reported True
  const getPressureDetails = useCallback(
    (obj: CamelAppKind): string =>
      PRESSURE_CONDITION_TYPES.filter((type) => getCondition(obj, type)?.status === 'True')
        .map((type) => labels[type]?.pressure ?? type)
        .join(', '),
    [labels],
  );

  return { labels, getPressureDetails };
};
