// Some browsers block storage in private mode. The app then still works, it just forgets.
export function load<T>(key: string, fallback: T): T {
  try {
    const text = localStorage.getItem(key);
    return ((text && JSON.parse(text)) || fallback) as T;
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return;
  }
}

// Settings with several parts. Also kept in memory for browsers that don't allow saving.
// The repair function replaces parts that are damaged or come from an old version.
export function createStore<T extends object>(
  key: string,
  empty: T,
  repair = (saved: T) => saved,
) {
  let current: T | null = null;
  const get = (): T => (current ??= repair({ ...empty, ...load<Partial<T>>(key, {}) }));
  const set = (change: Partial<T>) => {
    current = { ...get(), ...change };
    save(key, current);
  };
  return { get, set };
}
