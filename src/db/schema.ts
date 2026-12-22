import {
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

export const projectStatusEnum = pgEnum('project_status', [
  'NOT_STARTED',
  'IN_PROGRESS',
  'AWAITING_CLIENT',
  'COMPLETED',
  'ON_HOLD',
  'CANCELLED',
]);

export const paymentStatusEnum = pgEnum('payment_status', [
  'UNPAID',
  'ADVANCE_PAID',
  'PARTIAL',
  'PAID',
]);

export interface DecisionTriageData {
  containsSensitiveCredentials: {
    flagged: boolean;
    probability: number;
    confidence: number;
  };
  founderRouting: {
    founder: string;
    confidence: number;
    probabilities: Record<string, number>;
  };
  recommendedTrack: {
    trackId: string;
    confidence: number;
    probabilities: Record<string, number>;
  };
  briefReadiness: {
    score: number;
    normalized: number;
    levelLabel: string;
    confidence: number;
  };
  scoredAt: string;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const leads = pgTable('leads', {
  id: uuid('id').defaultRandom().primaryKey(),
  saleId: text('sale_id').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  clientName: text('client_name').notNull(),
  businessName: text('business_name').notNull(),
  phoneWhatsapp: text('phone_whatsapp').notNull(),
  email: text('email').notNull(),
  addressArea: text('address_area').notNull(),
  preferredChannel: text('preferred_channel').notNull(),
  businessType: text('business_type').notNull(),
  servicesSelected: text('services_selected').array().notNull(),
  preferredPackage: text('preferred_package').notNull(),
  assignedFounder: text('assigned_founder').notNull(),
  projectStatus: projectStatusEnum('project_status').default('NOT_STARTED').notNull(),
  paymentStatus: paymentStatusEnum('payment_status').default('UNPAID').notNull(),
  formPayload: jsonb('form_payload').$type<Record<string, unknown>>().notNull(),
  fileUrls: text('file_urls').array().notNull(),
  notes: text('notes'),
  decisionTriage: jsonb('decision_triage').$type<DecisionTriageData | null>(),
});

export const agreementAcceptances = pgTable('agreement_acceptances', {
  id: uuid('id').defaultRandom().primaryKey(),
  leadId: text('lead_id'),
  typedName: text('typed_name').notNull(),
  businessName: text('business_name').notNull(),
  acceptedAt: timestamp('accepted_at').defaultNow().notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
});

export const emailLogs = pgTable('email_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  leadId: uuid('lead_id').references(() => leads.id, { onDelete: 'cascade' }),
  templateNumber: integer('template_number').notNull(),
  templateName: text('template_name').notNull(),
  recipientEmail: text('recipient_email').notNull(),
  subject: text('subject').notNull(),
  sentAt: timestamp('sent_at').defaultNow().notNull(),
  deliveryStatus: text('delivery_status').notNull(),
  providerMessageId: text('provider_message_id'),
});

export const adminCredentials = pgTable('admin_credentials', {
  id: integer('id').primaryKey(),
  email: text('email').notNull(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type LeadRow = typeof leads.$inferSelect;
export type NewLeadRow = typeof leads.$inferInsert;
export type AgreementAcceptanceRow = typeof agreementAcceptances.$inferSelect;
export type EmailLogRow = typeof emailLogs.$inferSelect;
export type AdminCredentialRow = typeof adminCredentials.$inferSelect;
