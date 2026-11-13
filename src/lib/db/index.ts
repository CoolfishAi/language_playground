import { createLocalRepository } from './repository';
import type { LocalRepository } from './repository';
export type AppRepository = LocalRepository;
export type { Backup } from './repository';
let repository: AppRepository | undefined;
let demoRepository: AppRepository | undefined;
/** Creates the repository lazily; IndexedDB is opened only by an async operation. */
export function getBrowserRepository(scope: 'published' | 'demo' = 'published'): AppRepository {
 if (scope === 'demo') return demoRepository ??= createLocalRepository({ name: 'language-playground-demo' });
 return repository ??= createLocalRepository();
}
