import * as React from 'react';
import { CamelAppKind } from '../../types';
import {
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
  Divider,
  Grid,
  GridItem,
  Label,
  PageSection,
  Title,
} from '@patternfly/react-core';
import { useTranslation } from 'react-i18next';
import {
  GreenCheckCircleIcon,
  K8sResourceConditionStatus,
  ResourceLink,
  YellowExclamationTriangleIcon,
} from '@openshift-console/dynamic-plugin-sdk';
import { ArrowCircleUpIcon } from '@patternfly/react-icons';
import { camelMonitorGVK } from '../../const';
import CamelAppStatusPod from './CamelAppStatusPod';
import CamelAppHealthCard from './CamelAppHealthCard';
import CamelAppPodsSummary from './CamelAppPodsSummary';
import { getCondition, getUpgradeAvailableCondition } from '../camel-list-page/camelAppAccessors';

type CamelAppDetailsProps = {
  obj: CamelAppKind;
};

const CamelAppDetails: React.FC<CamelAppDetailsProps> = ({ obj: camelInt }) => {
  const { t } = useTranslation('plugin__camel-dashboard-console');

  // operator 1.0.x reports metrics availability through the former 'Monitored' condition
  const metricsAvailable =
    getCondition(camelInt, 'MetricsAvailable') ?? getCondition(camelInt, 'Monitored');
  const upgradeAvailable = getUpgradeAvailableCondition(camelInt);

  return (
    <>
      <PageSection data-test="camelapp-details-tab">
        <Title headingLevel="h2">{t('Camel Monitor Details')}</Title>
      </PageSection>
      <PageSection>
        <Grid hasGutter>
          <GridItem md={6} lg={6}>
            <Card isFullHeight>
              <CardHeader>
                <CardTitle>{t('Overview')}</CardTitle>
              </CardHeader>
              <CardBody>
                <DescriptionList>
                  <DescriptionListGroup>
                    <DescriptionListTerm>{t('Resource')}:</DescriptionListTerm>
                    <DescriptionListDescription>
                      <ResourceLink
                        displayName={camelInt.metadata.name}
                        groupVersionKind={camelMonitorGVK}
                        name={camelInt.metadata.name}
                        namespace={camelInt.metadata.namespace}
                      />
                    </DescriptionListDescription>
                  </DescriptionListGroup>
                  <DescriptionListGroup>
                    <DescriptionListTerm>{t('Image')}:</DescriptionListTerm>
                    <DescriptionListDescription>
                      {camelInt.status?.image ? (
                        <div className="co-break-all co-select-to-copy">
                          {camelInt.status.image}
                        </div>
                      ) : (
                        'unknown'
                      )}
                    </DescriptionListDescription>
                  </DescriptionListGroup>
                  <DescriptionListGroup>
                    <DescriptionListTerm>{t('Metrics')}:</DescriptionListTerm>
                    <DescriptionListDescription>
                      {metricsAvailable?.status === K8sResourceConditionStatus.True ? (
                        <Label color="green" icon={<GreenCheckCircleIcon />} isCompact>
                          {t('Available')}
                        </Label>
                      ) : (
                        <Label color="orange" icon={<YellowExclamationTriangleIcon />} isCompact>
                          {t('Not available')}
                          {metricsAvailable?.message && ` - ${metricsAvailable.message}`}
                        </Label>
                      )}
                    </DescriptionListDescription>
                  </DescriptionListGroup>
                  {upgradeAvailable &&
                    upgradeAvailable.status === K8sResourceConditionStatus.True && (
                      <DescriptionListGroup>
                        <DescriptionListTerm>{t('Upgrade')}:</DescriptionListTerm>
                        <DescriptionListDescription>
                          <Label color="blue" icon={<ArrowCircleUpIcon />} isCompact>
                            {upgradeAvailable.message}
                          </Label>
                        </DescriptionListDescription>
                      </DescriptionListGroup>
                    )}
                </DescriptionList>
              </CardBody>
            </Card>
          </GridItem>
          <GridItem md={6} lg={6}>
            <CamelAppHealthCard obj={camelInt} />
          </GridItem>
        </Grid>
      </PageSection>
      <Divider />
      <PageSection>
        <Title headingLevel="h3">
          {t('Pods')} ({camelInt.status?.pods?.length || 0})
        </Title>
        <div className="camel-section-spacing">
          <CamelAppPodsSummary obj={camelInt} />
        </div>
        <Grid hasGutter sm={12} md={6} lg={6} xl={6} xl2={4}>
          {camelInt.status?.pods
            ? camelInt.status.pods.map((pod, i) => {
                return (
                  <GridItem key={i}>
                    <CamelAppStatusPod obj={camelInt} pod={pod} />
                  </GridItem>
                );
              })
            : ''}
        </Grid>
      </PageSection>
    </>
  );
};

export default CamelAppDetails;
