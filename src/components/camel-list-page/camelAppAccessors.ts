import { K8sResourceCondition } from '@openshift-console/dynamic-plugin-sdk';
import { CamelAppKind } from '../../types';
import { HealthStatus, getHealthStatus } from './camel-health-utils';

export const getStatus = (obj: CamelAppKind): string => obj.status?.phase ?? 'Unknown';

export const getRunningPodsCount = (obj: CamelAppKind): number =>
  obj.status?.pods?.filter((pod) => pod.status === 'Running').length ?? 0;

// Display the number of running Pods next to the status, e.g. "Running (2)".
export const getStatusDisplay = (obj: CamelAppKind): string => {
  const status = getStatus(obj);
  if (status !== 'Running') {
    return status;
  }
  const runningPods = getRunningPodsCount(obj);
  return runningPods > 0 ? `${status} (${runningPods})` : status;
};

export const getRuntimeProvider = (obj: CamelAppKind): string =>
  obj.status?.pods?.[0]?.runtime?.runtimeProvider ?? '';

export const getCamelHealth = (obj: CamelAppKind): string =>
  obj.status?.sliExchangeSuccessRate?.status ?? '';

export const getHealthFilterValue = (health: string): HealthStatus => {
  return getHealthStatus(health);
};

export const getCondition = (obj: CamelAppKind, type: string): K8sResourceCondition | undefined =>
  obj.status?.conditions?.find((condition) => condition.type === type);

export const getUpgradeAvailableCondition = (obj: CamelAppKind): K8sResourceCondition | undefined =>
  getCondition(obj, 'UpgradeAvailable');

// Pressure condition types aggregated by the operator into the 'Pressure' condition
export const PRESSURE_CONDITION_TYPES = ['MemoryPressure', 'CPUPressure'];

export const getPressureCondition = (obj: CamelAppKind): K8sResourceCondition | undefined => {
  const pressure = getCondition(obj, 'Pressure');
  if (pressure) return pressure;

  // operator 1.0.x does not aggregate the pressure conditions: compute it the same way
  const conditions = PRESSURE_CONDITION_TYPES.map((type) => getCondition(obj, type)).filter(
    Boolean,
  );
  if (conditions.length === 0) return undefined;

  const underPressure = conditions.filter((c) => c.status === 'True').map((c) => c.type);
  return {
    type: 'Pressure',
    status: underPressure.length > 0 ? 'True' : 'False',
    message:
      underPressure.length > 0
        ? `Pressure detected: ${underPressure.join(', ')}`
        : 'No pressure detected',
  };
};

export const getPressureFilterValue = (obj: CamelAppKind): string => {
  const condition = getPressureCondition(obj);
  if (condition?.status === 'True') return 'Pressure';
  if (condition?.status === 'False') return 'No pressure';
  return 'Unknown';
};

export const getUpgradeFilterValue = (obj: CamelAppKind): string => {
  const condition = getUpgradeAvailableCondition(obj);
  if (!condition) return 'Unknown';
  if (condition.status === 'True') return 'Available';
  if (condition.status === 'False') return 'Up to date';
  return 'Unknown';
};

export const getRuntimeFilterValue = (obj: CamelAppKind): string => {
  const provider = getRuntimeProvider(obj)?.toLowerCase();
  if (!provider) return 'unknown';
  if (provider.includes('spring')) return 'Spring-Boot';
  if (provider.includes('quarkus')) return 'Quarkus';
  return 'Camel Main';
};
