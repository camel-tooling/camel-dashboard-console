import * as React from 'react';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { K8sResourceConditionStatus } from '@openshift-console/dynamic-plugin-sdk';
import { Label, Tooltip } from '@patternfly/react-core';
import {
  ArrowCircleUpIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  MinusIcon,
  UnknownIcon,
} from '@patternfly/react-icons';
import { Link } from 'react-router';
import { CamelAppKind } from '../../types';
import { CamelDataViewColumn, CamelDataViewTd, nameCellProps } from './CamelDataView';
import CamelAppHealth from './CamelAppHealth';
import CamelAppLastMessage from '../CamelAppLastMessage';
import CamelAppStatus from '../CamelAppStatus';
import CamelImage from '@images/camel.svg';
import {
  getStatus,
  getStatusDisplay,
  getRuntimeProvider,
  getCamelHealth,
  getUpgradeAvailableCondition,
  getPressureCondition,
} from './camelAppAccessors';
import { getCamelVersionAsString } from './camelAppVersion';
import { getLastMessageTimestamp } from './lastMessage';
import { usePressureLabels } from './usePressureLabels';

export const useCamelAppRows = () => {
  const { t } = useTranslation('plugin__camel-dashboard-console');
  const { getPressureDetails } = usePressureLabels();

  return useCallback(
    (
      data: CamelAppKind[],
      tableColumns: CamelDataViewColumn<CamelAppKind>[],
    ): CamelDataViewTd[][] => {
      return data.map((obj) => {
        const lastMessageDate = getLastMessageTimestamp(obj);
        const upgradeCondition = getUpgradeAvailableCondition(obj);
        const pressureCondition = getPressureCondition(obj);

        const rowCells: Record<string, { cell: React.ReactNode; props?: Record<string, unknown> }> =
          {
            name: {
              cell: (
                <span className="co-resource-item co-resource-item--truncate">
                  <span className="co-m-resource-icon co-m-resource-camel">
                    <img src={CamelImage} alt="Camel" className="camel-icon" />
                  </span>
                  <Link
                    to={`/camel/app/ns/${obj.metadata.namespace}/name/${obj.metadata.name}`}
                    className="co-resource-item__resource-name"
                    title={obj.metadata.name}
                    data-test="camelapp-link"
                  >
                    {obj.metadata.name}
                  </Link>
                </span>
              ),
              props: nameCellProps,
            },
            namespace: {
              cell: (
                <span className="co-break-word co-line-clamp">
                  {obj.metadata?.namespace || (
                    <Label color="grey" icon={<MinusIcon />} isCompact>
                      {t('No namespace')}
                    </Label>
                  )}
                </span>
              ),
            },
            status: {
              cell: <CamelAppStatus status={getStatus(obj)} title={getStatusDisplay(obj)} />,
            },
            health: {
              cell: <CamelAppHealth health={getCamelHealth(obj)} />,
            },
            pressure: {
              cell:
                pressureCondition?.status === K8sResourceConditionStatus.True ? (
                  <Tooltip content={getPressureDetails(obj) || pressureCondition.message}>
                    <Label color="orange" icon={<ExclamationTriangleIcon />} isCompact>
                      {t('Pressure')}
                    </Label>
                  </Tooltip>
                ) : pressureCondition?.status === K8sResourceConditionStatus.False ? (
                  <Label color="green" icon={<CheckCircleIcon />} isCompact>
                    {t('No pressure')}
                  </Label>
                ) : (
                  <Label color="grey" icon={<UnknownIcon />} isCompact>
                    {t('Unknown')}
                  </Label>
                ),
            },
            runtime: {
              cell: getRuntimeProvider(obj) || (
                <Label color="grey" icon={<MinusIcon />} isCompact>
                  {t('No runtime provider')}
                </Label>
              ),
            },
            camel: {
              cell: getCamelVersionAsString(obj, 'asc') || (
                <Label color="grey" icon={<MinusIcon />} isCompact>
                  {t('No camel version')}
                </Label>
              ),
            },
            upgrade: {
              cell:
                upgradeCondition?.status === K8sResourceConditionStatus.True ? (
                  <Tooltip content={upgradeCondition.message}>
                    <Label color="blue" icon={<ArrowCircleUpIcon />} isCompact>
                      {t('Available')}
                    </Label>
                  </Tooltip>
                ) : upgradeCondition?.status === K8sResourceConditionStatus.False ? (
                  <Label color="green" icon={<CheckCircleIcon />} isCompact>
                    {t('Up to date')}
                  </Label>
                ) : (
                  <Label color="grey" icon={<UnknownIcon />} isCompact>
                    {t('Unknown')}
                  </Label>
                ),
            },
            lastmessage: {
              cell: lastMessageDate ? <CamelAppLastMessage timestamp={lastMessageDate} /> : '-',
            },
          };

        return tableColumns.map(({ id }) => ({
          id,
          cell: rowCells[id]?.cell ?? '-',
          props: rowCells[id]?.props,
        }));
      });
    },
    [t, getPressureDetails],
  );
};
