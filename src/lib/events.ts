/**
 * Tiny publish/subscribe helper.
 * The database layer calls emitDataChange('orders') after it changes orders,
 * and screens such as the employee dashboard listen and reload themselves.
 */
export type DataTopic = 'orders' | 'menu' | 'reviews' | 'cart';

type Listener = (topic: DataTopic) => void;

const listeners = new Set<Listener>();

export function emitDataChange(topic: DataTopic): void {
  listeners.forEach((listener) => {
    try {
      listener(topic);
    } catch {
      // A broken listener must never break a database write.
    }
  });
}

export function subscribeToDataChanges(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
