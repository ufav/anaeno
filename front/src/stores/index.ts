import { appStore } from './appStore';
import { apiStore } from './apiStore';

// Экспортируем все stores
export { appStore, apiStore };

// Создаем корневой store для удобства
export class RootStore {
  app = appStore;
  api = apiStore;

  constructor() {
    // Здесь можно добавить инициализацию stores
  }
}

// Создаем единственный экземпляр корневого store
export const rootStore = new RootStore();
