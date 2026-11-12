import { createStore, type StoreApi } from 'zustand/vanilla';
import { createTrainingEngine, type TrainingEngine } from '../features/training/engine';
import type { TrainingPorts, TrainingState } from '../types/training';

export interface TrainingStore {
  store: StoreApi<TrainingState>;
  engine: TrainingEngine;
  dispose(): void;
}

export function createTrainingStore(ports: TrainingPorts): TrainingStore {
  const engine = createTrainingEngine(ports);
  const store = createStore<TrainingState>(() => engine.getState());
  const unsubscribe = engine.subscribe(() => store.setState(engine.getState(), true));
  let disposed = false;

  return {
    store,
    engine,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      unsubscribe();
      engine.dispose();
    },
  };
}
