import { aggregateMapper } from '@ddd-ts-kit/kernel/infrastructure';
import { Organisation } from '{{alias.context}}/domain/aggregates/organisation.aggregate{{alias.ext}}';
import { OrganisationName } from '{{alias.context}}/domain/value-objects/organisation-name.vo{{alias.ext}}';
import type {
  OrganisationColumns,
  OrganisationRow,
} from '{{alias.context}}/infrastructure/persistence/organisation-row.schema{{alias.ext}}';

export const OrganisationMapper = aggregateMapper({
  toDomain(row: OrganisationRow): Organisation {
    return Organisation.rehydrate(row.id, {
      name: OrganisationName.create(row.name),
      openedBy: row.opened_by,
      openedAt: row.opened_at,
    });
  },

  toRow(saved: Organisation): OrganisationColumns {
    const state = saved.toState();

    return { id: saved.id, name: state.name.value, opened_by: state.openedBy, opened_at: state.openedAt };
  },
});
