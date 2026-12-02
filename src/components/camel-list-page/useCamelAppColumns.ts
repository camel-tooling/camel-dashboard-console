import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { SortByDirection } from '@patternfly/react-table';
import { CamelAppKind } from '../../types';
import { CamelDataViewColumn, nameColumnProps } from './CamelDataView';
import {
  getCamelHealth,
  getPressureFilterValue,
  getRuntimeProvider,
  getUpgradeFilterValue,
} from './camelAppAccessors';
import { HealthStatus, getHealthStatus } from './camel-health-utils';
import { sortResourceByCamelVersion } from './camelAppVersion';
import { sortResourceByLastMessage } from './lastMessage';

const HEALTH_SORT_ORDER = [
  HealthStatus.CRITICAL,
  HealthStatus.DEGRADED,
  HealthStatus.HEALTHY,
  HealthStatus.UNKNOWN,
];

export const useCamelAppColumns = (showNamespace: boolean) => {
  const { t } = useTranslation('plugin__camel-dashboard-console');

  return useMemo<CamelDataViewColumn<CamelAppKind>[]>(
    () => [
      { title: t('Name'), id: 'name', sortFunction: 'metadata.name', props: nameColumnProps },
      ...(showNamespace
        ? [{ title: t('Namespace'), id: 'namespace', sortFunction: 'metadata.namespace' }]
        : []),
      { title: t('Status'), id: 'status', sortFunction: 'status.phase' },
      {
        title: t('Camel Health'),
        id: 'health',
        sortFunction: (data: CamelAppKind[], direction: SortByDirection) =>
          [...data].sort((a, b) => {
            const result =
              HEALTH_SORT_ORDER.indexOf(getHealthStatus(getCamelHealth(a))) -
              HEALTH_SORT_ORDER.indexOf(getHealthStatus(getCamelHealth(b)));
            return direction === SortByDirection.asc ? result : -result;
          }),
      },
      {
        title: t('Pressure'),
        id: 'pressure',
        sortFunction: (data: CamelAppKind[], direction: SortByDirection) =>
          [...data].sort((a, b) => {
            const result = getPressureFilterValue(a).localeCompare(getPressureFilterValue(b));
            return direction === SortByDirection.asc ? result : -result;
          }),
      },
      {
        title: t('Runtime Provider'),
        id: 'runtime',
        sortFunction: (data: CamelAppKind[], direction: SortByDirection) =>
          [...data].sort((a, b) => {
            const result = getRuntimeProvider(a).localeCompare(getRuntimeProvider(b));
            return direction === SortByDirection.asc ? result : -result;
          }),
      },
      {
        title: t('Camel Version'),
        id: 'camel',
        sortFunction: (data: CamelAppKind[], direction: SortByDirection) =>
          [...data].sort(sortResourceByCamelVersion(direction)),
      },
      {
        title: t('Upgrade'),
        id: 'upgrade',
        sortFunction: (data: CamelAppKind[], direction: SortByDirection) =>
          [...data].sort((a, b) => {
            const result = getUpgradeFilterValue(a).localeCompare(getUpgradeFilterValue(b));
            return direction === SortByDirection.asc ? result : -result;
          }),
      },
      {
        title: t('Time since the last message'),
        id: 'lastmessage',
        sortFunction: (data: CamelAppKind[], direction: SortByDirection) =>
          [...data].sort(sortResourceByLastMessage(direction)),
      },
    ],
    [t, showNamespace],
  );
};
