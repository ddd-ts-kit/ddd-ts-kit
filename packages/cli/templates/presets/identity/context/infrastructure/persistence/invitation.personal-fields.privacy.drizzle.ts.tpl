import { personalFields, type PersonalFieldsOptions } from '@ddd-ts-kit/kernel/application';
import { invitations } from '{{alias.context}}/infrastructure/persistence/{{context.kebab}}.schema{{alias.ext}}';

type InvitationRow = typeof invitations.$inferSelect;

/**
 * What an invitation keeps of the person invited, who has no account yet and is named by the
 * invitation alone: the address it was sent to. The row leaves thirty days after the invitation
 * expired, answered or not, by the nightly purge of the platform.
 */
const declaration: PersonalFieldsOptions<InvitationRow> = {
  subject: 'id',
  fields: ['email'],
  erasure: 'row',
  retention: { after: 'expiresAt', days: 30 },
};

export const InvitationPersonalFields = personalFields(invitations, declaration);
