import * as React from 'react';
import { useCallback, useMemo, useRef, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ResponsiveAction,
  ResponsiveActions,
  SkeletonTableBody,
} from '@patternfly/react-component-groups';
import { Bullseye, Pagination, PaginationVariant, Tooltip } from '@patternfly/react-core';
import {
  DataView,
  DataViewFilters,
  DataViewState,
  DataViewTable,
  DataViewTextFilter,
  DataViewToolbar,
} from '@patternfly/react-data-view';
import type { DataViewThResizableProps } from '@patternfly/react-data-view';
import { UndoIcon } from '@patternfly/react-icons';
import { useDataViewFilters, useDataViewPagination } from '@patternfly/react-data-view';
import { InnerScrollContainer, SortByDirection, Tbody, Td, Tr } from '@patternfly/react-table';
import type { ThProps } from '@patternfly/react-table';
import * as _ from 'lodash';
import { useSearchParams } from './useSearchParams';
import { useCamelDataViewSort, getSortByDirection } from './useCamelDataViewSort';

export type CamelDataViewColumn<TData> = {
  id: string;
  title: string;
  sortFunction?: string | ((data: TData[], direction: SortByDirection) => TData[]);
  props?: ThProps;
  resizableProps?: DataViewThResizableProps;
};

export type CamelDataViewTd = {
  id: string;
  cell: React.ReactNode;
  props?: Record<string, unknown>;
};

type BaseFilters = {
  name: string;
};

export type CamelDataViewFilterRef<TFilters> = {
  onSetFilters: (filters: Partial<TFilters>) => void;
};

type CamelDataViewProps<TData, TFilters extends BaseFilters> = {
  label?: string;
  data: TData[];
  loaded: boolean;
  loadError?: string;
  columns: CamelDataViewColumn<TData>[];
  getDataViewRows: (data: TData[], columns: CamelDataViewColumn<TData>[]) => CamelDataViewTd[][];
  initialFilters: TFilters;
  filterRef?: React.MutableRefObject<CamelDataViewFilterRef<TFilters> | null>;
  additionalFilterNodes?: React.ReactNode[];
  matchesAdditionalFilters?: (obj: TData, filters: TFilters) => boolean;
  getObjectName?: (obj: TData) => string;
  isResizable?: boolean;
  resetAllColumnWidths?: () => void;
};

export const nameColumnProps = {
  isStickyColumn: true,
  stickyMinWidth: '0',
  modifier: 'nowrap' as const,
};

export const nameCellProps = {
  isStickyColumn: true,
  stickyMinWidth: '0',
  hasRightBorder: true,
};

const toSortableValue = (value: unknown): string | number =>
  typeof value === 'number' ? value : value == null ? '' : String(value);

const sortByValue =
  <TData,>(direction: SortByDirection, getter: (obj: TData) => unknown) =>
  (a: TData, b: TData) => {
    const aVal = toSortableValue(getter(a));
    const bVal = toSortableValue(getter(b));
    const result =
      typeof aVal === 'number' && typeof bVal === 'number'
        ? aVal - bVal
        : String(aVal).localeCompare(String(bVal));
    return direction === SortByDirection.asc ? result : -result;
  };

const defaultGetName = (obj: unknown): string =>
  (obj as { metadata?: { name?: string } })?.metadata?.name ?? '';

export const CamelDataView = <TData, TFilters extends BaseFilters>({
  label,
  data,
  loaded,
  loadError,
  columns,
  getDataViewRows,
  initialFilters,
  filterRef,
  additionalFilterNodes,
  matchesAdditionalFilters,
  getObjectName = defaultGetName,
  isResizable,
  resetAllColumnWidths,
}: CamelDataViewProps<TData, TFilters>) => {
  const { t } = useTranslation('plugin__camel-dashboard-console');
  const [searchParams, setSearchParams] = useSearchParams();
  const [tableKey, setTableKey] = useState(0);

  const handleResetColumnWidths = useCallback(() => {
    resetAllColumnWidths?.();
    setTableKey((key) => key + 1);
  }, [resetAllColumnWidths]);

  const { filters, onSetFilters, clearAllFilters } = useDataViewFilters<TFilters>({
    initialFilters,
    searchParams,
    setSearchParams,
  });

  useEffect(() => {
    if (filterRef) {
      filterRef.current = { onSetFilters };
    }
  }, [filterRef, onSetFilters]);

  const filteredData = useMemo(
    () =>
      data?.filter((resource) => {
        const resourceName = getObjectName(resource);
        const matchesName =
          !filters.name || resourceName.toLowerCase().includes(filters.name.toLowerCase());

        return matchesName && (matchesAdditionalFilters?.(resource, filters) ?? true);
      }) ?? [],
    [data, filters, getObjectName, matchesAdditionalFilters],
  );

  const pagination = useDataViewPagination({
    perPage: 50,
    searchParams,
    setSearchParams,
  });

  const prevFiltersRef = useRef(filters);
  useEffect(() => {
    if (!_.isEqual(prevFiltersRef.current, filters) && pagination.page > 1) {
      setSearchParams((prev) => {
        const newParams = new URLSearchParams(prev);
        newParams.set('page', '1');
        return newParams;
      });
    }
    prevFiltersRef.current = filters;
  }, [filters, pagination.page, setSearchParams]);

  const dataViewColumns = useMemo(
    () =>
      columns.map(({ id, title, sortFunction, props: columnProps, resizableProps }, index) => {
        const headerProps: ThProps = { dataLabel: title, ...columnProps };

        if (sortFunction) {
          headerProps.sort = {
            columnIndex: index,
            sortBy: {
              index: 0,
              direction: SortByDirection.asc,
              defaultDirection: SortByDirection.asc,
            },
          };
        }

        return {
          id,
          title,
          sortFunction,
          props: headerProps,
          resizableProps: isResizable ? resizableProps : undefined,
          cell: (
            <span
              // PF's SortColumn shows a tooltip on focus when the header text is truncated;
              // the re-render between mousedown and mouseup swallows the first click.
              onMouseDown={sortFunction ? (event) => event.preventDefault() : undefined}
            >
              {title}
            </span>
          ),
        };
      }),
    [columns, isResizable],
  );

  const { sortBy, onSort } = useCamelDataViewSort<TData>({ columns: dataViewColumns });

  const sortedData = useMemo(() => {
    const sortColumn = dataViewColumns[sortBy.index];
    if (!sortColumn?.sortFunction) return filteredData;

    const direction = getSortByDirection(sortBy.direction);

    if (typeof sortColumn.sortFunction === 'string') {
      return [...filteredData].sort(
        sortByValue(direction, (obj) => _.get(obj, sortColumn.sortFunction as string)),
      );
    }

    if (typeof sortColumn.sortFunction === 'function') {
      return sortColumn.sortFunction([...filteredData], direction);
    }

    return filteredData;
  }, [dataViewColumns, filteredData, sortBy.direction, sortBy.index]);

  const paginatedData = useMemo(
    () =>
      sortedData.slice(
        (pagination.page - 1) * pagination.perPage,
        pagination.page * pagination.perPage,
      ),
    [sortedData, pagination.page, pagination.perPage],
  );

  const dataViewRows = useMemo(
    () => getDataViewRows(paginatedData, dataViewColumns),
    [getDataViewRows, paginatedData, dataViewColumns],
  );

  const columnsWithSort = useMemo(
    () =>
      dataViewColumns.map((column) => {
        if (!column.sortFunction || !column.props.sort) return column;
        return {
          ...column,
          props: {
            ...column.props,
            sort: {
              ...column.props.sort,
              sortBy: {
                ...column.props.sort.sortBy,
                index: sortBy.index,
                direction: sortBy.direction,
              },
              onSort,
            },
          },
        };
      }),
    [dataViewColumns, sortBy.index, sortBy.direction, onSort],
  );

  const activeState = useMemo(() => {
    if (!loaded) return DataViewState.loading;
    if (filteredData.length === 0) return DataViewState.empty;
    return undefined;
  }, [filteredData.length, loaded]);

  const bodyLoading = useMemo(
    () => <SkeletonTableBody rowsCount={5} columnsCount={columns.length} />,
    [columns.length],
  );

  const bodyEmpty = useMemo(
    () => (
      <Tbody>
        <Tr>
          <Td colSpan={columns.length}>
            <Bullseye>{label ? t('No {{label}} found', { label }) : t('None found')}</Bullseye>
          </Td>
        </Tr>
      </Tbody>
    ),
    [columns.length, label, t],
  );

  const paginationTitles = useMemo(
    () => ({
      paginationAriaLabel: t('Pagination'),
      ofWord: t('of'),
      itemsPerPage: t('Items per page'),
      perPageSuffix: t('per page'),
    }),
    [t],
  );

  const filterNodes = useMemo<React.ReactNode[]>(() => {
    const basicFilters: React.ReactNode[] = [
      <DataViewTextFilter key="name" filterId="name" title={t('Name')} />,
    ];

    return additionalFilterNodes?.length > 0
      ? [...basicFilters, ...additionalFilterNodes]
      : basicFilters;
  }, [additionalFilterNodes, t]);

  if (loadError) {
    return (
      <Bullseye>
        <span>{t('Error loading data: {{error}}', { error: loadError })}</span>
      </Bullseye>
    );
  }

  return (
    <DataView activeState={activeState}>
      <DataViewToolbar
        filters={
          <DataViewFilters values={filters} onChange={(_e, values) => onSetFilters(values)}>
            {filterNodes}
          </DataViewFilters>
        }
        clearAllFilters={clearAllFilters}
        actions={
          isResizable &&
          resetAllColumnWidths && (
            <ResponsiveActions breakpoint="lg">
              <ResponsiveAction
                isPersistent
                variant="plain"
                onClick={handleResetColumnWidths}
                aria-label={t('Reset column widths')}
                data-test="reset-column-widths"
              >
                <Tooltip content={t('Reset column widths')} trigger="mouseenter">
                  <UndoIcon />
                </Tooltip>
              </ResponsiveAction>
            </ResponsiveActions>
          )
        }
        pagination={
          <Pagination
            itemCount={filteredData.length}
            titles={paginationTitles}
            variant={PaginationVariant.top}
            {...pagination}
          />
        }
      />
      <InnerScrollContainer>
        <DataViewTable
          key={tableKey}
          aria-label={t('{{label}} table', { label })}
          columns={columnsWithSort}
          rows={dataViewRows}
          bodyStates={{ empty: bodyEmpty, loading: bodyLoading }}
          gridBreakPoint=""
          isResizable={isResizable}
        />
      </InnerScrollContainer>
      <Pagination
        itemCount={filteredData.length}
        titles={paginationTitles}
        variant={PaginationVariant.bottom}
        {...pagination}
      />
    </DataView>
  );
};
