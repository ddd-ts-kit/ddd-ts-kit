import { Query } from '../../../../../../../../src/application';
import { Public } from '../../../../../../../../src/declarations';

@Public()
export class SearchOpeningHours extends Query<readonly string[]> {}
