/**
 * Writes the last value given, once the calls pause for `delay` ms; `flush`
 * writes it now when it is still waiting (the page or the forge is left).
 */
export type Saver<T> = { save: (value: T) => void; flush: () => void };

export function createSaver<T>(write: (value: T) => void, delay: number): Saver<T> {
  let waiting: { value: T } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const flush = () => {
    clearTimeout(timer);
    if (!waiting) return;
    const { value } = waiting;
    waiting = null;
    write(value);
  };
  return {
    save(value) {
      waiting = { value };
      clearTimeout(timer);
      timer = setTimeout(flush, delay);
    },
    flush,
  };
}
