import type {
  InfiniteData,
  UseInfiniteQueryResult,
  UseQueryResult,
} from "@tanstack/react-query";

export interface WidgetQuery<T> {
  data: T | undefined;
  isError: boolean;
  isPending: boolean;
  isRetrying: boolean;
  handleRetry: () => void;
}

export const widgetQuery = <T>(
  queryState: UseQueryResult<T>
): WidgetQuery<T> => ({
  data: queryState.data,
  handleRetry: () => {
    void queryState.refetch();
  },
  isError: queryState.isError && queryState.data === undefined,
  isPending: queryState.isPending,
  isRetrying: queryState.isFetching,
});

export const firstPageWidgetQuery = <Page, T>(
  queryState: UseInfiniteQueryResult<InfiniteData<Page>>,
  read: (page: Page) => T
): WidgetQuery<T> => {
  const [firstPage] = queryState.data?.pages ?? [];

  return {
    data: firstPage === undefined ? undefined : read(firstPage),
    handleRetry: () => {
      void queryState.refetch();
    },
    isError: queryState.isError && queryState.data === undefined,
    isPending: queryState.isPending,
    isRetrying: queryState.isFetching,
  };
};

export const mapQuery = <T, U>(
  query: WidgetQuery<T>,
  read: (data: T) => U
): WidgetQuery<U> => ({
  ...query,
  data: query.data === undefined ? undefined : read(query.data),
});

export const bothQueries = <A, B>(
  first: WidgetQuery<A>,
  second: WidgetQuery<B>
): WidgetQuery<[A, B]> => ({
  data:
    first.data === undefined || second.data === undefined
      ? undefined
      : [first.data, second.data],
  handleRetry: () => {
    first.handleRetry();
    second.handleRetry();
  },
  isError: first.isError || second.isError,
  isPending: first.isPending || second.isPending,
  isRetrying: first.isRetrying || second.isRetrying,
});
