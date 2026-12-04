import type { AuditStamp } from '@ddd-ts-kit/kernel/application';
import { aggregateMapper } from '@ddd-ts-kit/kernel/infrastructure';
import { Organisation } from '{{alias.context}}/domain/aggregates/organisation.aggregate{{alias.ext}}';
import { OrganisationName } from '{{alias.context}}/domain/value-objects/organisation-name.vo{{alias.ext}}';
import type { {{context.pascal}}Organisation as OrganisationRow } from '{{alias.generated}}/prisma/client{{alias.ext}}';

export type OrganisationColumns = Omit<OrganisationRow, 'version' | keyof AuditStamp>;

export const OrganisationMapper = aggregateMapper({
  toDomain(row: OrganisationRow): Organisation {
    return Organisation.rehydrate(row.id, {
      name: OrganisationName.create(row.name),
      openedBy: row.openedBy,
      openedAt: row.openedAt,
    });
  },

  toRow(saved: Organisation): OrganisationColumns {
    const state = saved.toState();

    return { id: saved.id, name: state.name.value, openedBy: state.openedBy, openedAt: state.openedAt };
  },
});
