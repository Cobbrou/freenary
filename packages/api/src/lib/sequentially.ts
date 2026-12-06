export const sequentially = async <T, R>(
  items: readonly T[],
  run: (item: T, index: number) => Promise<R>
): Promise<R[]> => {
  const results: R[] = [];

  for (const [index, item] of items.entries()) {
    // eslint-disable-next-line no-await-in-loop -- this helper exists to run one at a time, in order, stopping at the first rejection
    results.push(await run(item, index));
  }

  return results;
};
