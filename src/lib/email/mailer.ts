import nodemailer from 'nodemailer';
import { createEmailLog } from '../../db/queries.ts';
import { renderEmailTemplate, type EmailMergeFields } from './templates.ts';

export interface SendEmailResult {
  deliveryStatus: 'sent_resend' | 'sent_smtp' | 'logged_preview';
  providerMessageId: string | null;
  subject: string;
  templateName: string;
  previewHtml: string;
}

export async function sendAndLogTemplateEmail(params: {
  leadId?: string | null;
  to: string;
  templateNumber: number;
  fields: EmailMergeFields;
}): Promise<SendEmailResult> {
  const rendered = renderEmailTemplate(params.templateNumber, params.fields);
  const fromAddress = process.env['SMTP_FROM']?.trim() || 'TrieSolver <triesolver@gmail.com>';

  let deliveryStatus: SendEmailResult['deliveryStatus'] = 'logged_preview';
  let providerMessageId: string | null = null;

  const resendKey = process.env['RESEND_API_KEY']?.trim();
  const smtpHost = process.env['SMTP_HOST']?.trim();
  const smtpUser = process.env['SMTP_USER']?.trim();
  const smtpPass = process.env['SMTP_PASS']?.trim();

  if (resendKey) {
    try {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [params.to],
          subject: rendered.subject,
          html: rendered.html,
          text: rendered.text,
        }),
      });
      if (resp.ok) {
        const json = (await resp.json()) as { id?: string };
        deliveryStatus = 'sent_resend';
        providerMessageId = json.id ?? null;
      } else {
        console.warn('Resend API returned non-OK status:', resp.status);
      }
    } catch (err) {
      console.warn('Resend delivery failed, falling back to log:', err);
    }
  } else if (smtpHost && smtpUser && smtpPass) {
    try {
      const port = Number(process.env['SMTP_PORT'] || '587');
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port,
        secure: port === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });
      const info = await transporter.sendMail({
        from: fromAddress,
        to: params.to,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
      });
      deliveryStatus = 'sent_smtp';
      providerMessageId = info.messageId ?? null;
    } catch (err) {
      console.warn('SMTP delivery failed, falling back to log:', err);
    }
  }

  await createEmailLog({
    leadId: params.leadId ?? null,
    templateNumber: rendered.templateNumber,
    templateName: rendered.templateName,
    recipientEmail: params.to,
    subject: rendered.subject,
    deliveryStatus,
    providerMessageId,
  });

  return {
    deliveryStatus,
    providerMessageId,
    subject: rendered.subject,
    templateName: rendered.templateName,
    previewHtml: rendered.html,
  };
}
