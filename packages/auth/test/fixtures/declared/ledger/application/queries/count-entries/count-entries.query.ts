import { Query } from '@ddd-ts-kit/kernel/application';
import { Public } from '@ddd-ts-kit/kernel/declarations';

@Public()
export class CountEntries extends Query<number> {}
