import type { OutputsSummary, OutputRow, OutputScope, ListOptions } from '../api-types.js';
import type { Page } from '../types.js';
import { ProjectResource } from './project.js';
export class OutputsResource extends ProjectResource {
  summary(scope?: OutputScope): Promise<OutputsSummary> {
    return this.json('GET', ['outputs', 'summary'], undefined, { scope });
  }
  list(
    params: Pick<ListOptions, 'page' | 'limit' | 'q' | 'type' | 'scope'> = {},
  ): Promise<Page<OutputRow>> {
    return this.page(['outputs'], params);
  }
}
