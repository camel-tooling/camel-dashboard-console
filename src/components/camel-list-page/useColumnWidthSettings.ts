import { useCallback } from 'react';
import { useUserPreference } from '@openshift-console/dynamic-plugin-sdk';
import type { DataViewThResizableProps } from '@patternfly/react-data-view';

const COLUMN_WIDTHS_PREFERENCE_KEY = 'camel-dashboard-console.tableColumnsWidth';
const TABLE_ID = 'camelmonitors.camel.apache.org';

type ColumnWidths = Record<string, Record<string, number>>;

export const useColumnWidthSettings = () => {
  const [columnWidths, setColumnWidths] = useUserPreference<ColumnWidths>(
    COLUMN_WIDTHS_PREFERENCE_KEY,
    {},
  );

  const setColumnWidth = useCallback(
    (columnId: string, width: number) => {
      setColumnWidths((prev) => ({
        ...(prev ?? {}),
        [TABLE_ID]: {
          ...(prev?.[TABLE_ID] ?? {}),
          [columnId]: width,
        },
      }));
    },
    [setColumnWidths],
  );

  const getResizableProps = useCallback(
    (columnId: string, label: string): DataViewThResizableProps => ({
      isResizable: true,
      width: columnWidths?.[TABLE_ID]?.[columnId],
      onResize: (_event, _id, width) => setColumnWidth(columnId, width),
      resizeButtonAriaLabel: `Resize ${label} column`,
    }),
    [columnWidths, setColumnWidth],
  );

  const resetAllColumnWidths = useCallback(() => {
    setColumnWidths((prev) => {
      const next = { ...(prev ?? {}) };
      delete next[TABLE_ID];
      return next;
    });
  }, [setColumnWidths]);

  return { getResizableProps, resetAllColumnWidths };
};
