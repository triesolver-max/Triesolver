import { desc, eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  adminCredentials,
  agreementAcceptances,
  emailLogs,
  leads,
  users,
  type AdminCredentialRow,
  type DecisionTriageData,
  type LeadRow,
  type NewLeadRow,
} from './schema.ts';

export async function getOrCreateUser(uid: string, email: string, displayName?: string | null) {
  try {
    const result = await db
      .insert(users)
      .values({ uid, email, displayName: displayName ?? null })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, displayName: displayName ?? null },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getNextSaleId(): Promise<string> {
  try {
    const result = await db.execute<{ max_num: string | null }>(
      sql`SELECT MAX(CAST(SUBSTRING(sale_id FROM 4) AS INTEGER))::text AS max_num FROM leads WHERE sale_id ~ '^TS-[0-9]+$'`,
    );
    const maxNumRaw = result.rows?.[0]?.max_num;
    const nextNum = maxNumRaw ? parseInt(maxNumRaw, 10) + 1 : 1;
    return `TS-${String(nextNum).padStart(4, '0')}`;
  } catch (error) {
    console.error('Failed to compute next saleId:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createLeadRecord(data: Omit<NewLeadRow, 'id' | 'createdAt'>): Promise<LeadRow> {
  try {
    const result = await db.insert(leads).values(data).returning();
    return result[0];
  } catch (error) {
    console.error('Failed to insert lead:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listLeads(): Promise<LeadRow[]> {
  try {
    return await db.select().from(leads).orderBy(desc(leads.createdAt));
  } catch (error) {
    console.error('Failed to list leads:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getLeadById(id: string): Promise<LeadRow | undefined> {
  try {
    const result = await db.select().from(leads).where(eq(leads.id, id));
    return result[0];
  } catch (error) {
    console.error('Failed to get lead by id:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateLeadFields(
  id: string,
  updates: Partial<{
    projectStatus: LeadRow['projectStatus'];
    paymentStatus: LeadRow['paymentStatus'];
    assignedFounder: string;
    notes: string | null;
    decisionTriage: DecisionTriageData | null;
  }>,
): Promise<LeadRow | undefined> {
  try {
    const result = await db.update(leads).set(updates).where(eq(leads.id, id)).returning();
    return result[0];
  } catch (error) {
    console.error('Failed to update lead:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createAgreementAcceptance(data: {
  leadId?: string | null;
  typedName: string;
  businessName: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}) {
  try {
    const result = await db
      .insert(agreementAcceptances)
      .values({
        leadId: data.leadId ?? null,
        typedName: data.typedName,
        businessName: data.businessName,
        ipAddress: data.ipAddress ?? null,
        userAgent: data.userAgent ?? null,
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Failed to record agreement acceptance:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createEmailLog(data: {
  leadId?: string | null;
  templateNumber: number;
  templateName: string;
  recipientEmail: string;
  subject: string;
  deliveryStatus: string;
  providerMessageId?: string | null;
}) {
  try {
    const result = await db
      .insert(emailLogs)
      .values({
        leadId: data.leadId ?? null,
        templateNumber: data.templateNumber,
        templateName: data.templateName,
        recipientEmail: data.recipientEmail,
        subject: data.subject,
        deliveryStatus: data.deliveryStatus,
        providerMessageId: data.providerMessageId ?? null,
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Failed to log email:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listEmailLogsForLead(leadId: string) {
  try {
    return await db
      .select()
      .from(emailLogs)
      .where(eq(emailLogs.leadId, leadId))
      .orderBy(desc(emailLogs.sentAt));
  } catch (error) {
    console.error('Failed to list email logs:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getAdminCredential(): Promise<AdminCredentialRow | undefined> {
  try {
    const result = await db
      .select()
      .from(adminCredentials)
      .where(eq(adminCredentials.id, 1));
    return result[0];
  } catch (error) {
    console.error('Failed to read admin credential:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function claimInitialAdminCredential(
  email: string,
  passwordHash: string,
): Promise<AdminCredentialRow | null> {
  try {
    const result = await db
      .insert(adminCredentials)
      .values({
        id: 1,
        email: email.trim().toLowerCase(),
        passwordHash,
      })
      .onConflictDoNothing({ target: adminCredentials.id })
      .returning();
    return result[0] ?? null;
  } catch (error) {
    console.error('Failed to initialize admin credential:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateAdminCredential(
  email: string,
  passwordHash: string,
): Promise<AdminCredentialRow | undefined> {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const result = await db
      .insert(adminCredentials)
      .values({
        id: 1,
        email: normalizedEmail,
        passwordHash,
      })
      .onConflictDoUpdate({
        target: adminCredentials.id,
        set: {
          email: normalizedEmail,
          passwordHash,
          updatedAt: new Date(),
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Failed to update admin credential:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
