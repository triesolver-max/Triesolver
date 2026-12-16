export function escapeHtml(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export interface EmailWrapperOptions {
  preheader: string;
  heading: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaHref?: string;
}

export function wrapEmailHtml(opts: EmailWrapperOptions): string {
  const ctaBlock =
    opts.ctaLabel && opts.ctaHref
      ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 8px 0;">
          <tr>
            <td style="border-radius:8px;background-color:#2dd4bf;">
              <a href="${escapeHtml(opts.ctaHref)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 22px;font-family:'Plus Jakarta Sans',Arial,sans-serif;font-size:14px;font-weight:700;color:#0b1430;text-decoration:none;border-radius:8px;">
                ${escapeHtml(opts.ctaLabel)}
              </a>
            </td>
          </tr>
        </table>`
      : '';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light dark" />
  <title>${escapeHtml(opts.heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f8fb;font-family:'Plus Jakarta Sans',Arial,sans-serif;color:#0f1b3d;">
  <span style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(opts.preheader)}</span>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f5f8fb;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#ffffff;border:1px solid #d9e2ec;border-radius:12px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="background-color:#0f1b3d;padding:22px 28px;border-bottom:2px solid #2dd4bf;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td valign="middle">
                    <span style="display:inline-block;vertical-align:middle;margin-right:10px;">
                      <svg width="28" height="28" viewBox="0 0 1600 1600" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="TrieSolver">
                        <line x1="800" y1="499" x2="492" y2="807" stroke="#7480a8" stroke-width="58" stroke-linecap="round"/>
                        <line x1="800" y1="499" x2="1108" y2="807" stroke="#7480a8" stroke-width="58" stroke-linecap="round"/>
                        <line x1="800" y1="499" x2="800" y2="1087" stroke="#2dd4bf" stroke-width="78" stroke-linecap="round"/>
                        <circle cx="800" cy="499" r="84" fill="#2dd4bf"/>
                        <circle cx="492" cy="807" r="70" fill="#7480a8"/>
                        <circle cx="1108" cy="807" r="70" fill="#7480a8"/>
                        <circle cx="800" cy="807" r="84" fill="#2dd4bf"/>
                        <circle cx="800" cy="1087" r="98" fill="#2dd4bf"/>
                      </svg>
                    </span>
                    <span style="display:inline-block;vertical-align:middle;font-size:20px;font-weight:700;letter-spacing:-0.02em;color:#e6edf7;">
                      Trie<span style="color:#2dd4bf;">Solver</span>
                    </span>
                  </td>
                  <td align="right" valign="middle" style="font-size:12px;color:#9aa5c0;">
                    Silchar, Assam
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:28px;font-size:15px;line-height:1.6;color:#0f1b3d;">
              <h1 style="margin:0 0 16px 0;font-size:20px;line-height:1.3;font-weight:700;color:#0f1b3d;">
                ${escapeHtml(opts.heading)}
              </h1>
              ${opts.bodyHtml}
              ${ctaBlock}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color:#f5f8fb;padding:20px 28px;border-top:1px solid #d9e2ec;font-size:12px;line-height:1.6;color:#475569;">
              <p style="margin:0 0 6px 0;font-style:italic;color:#0f1b3d;">
                "Choose the Right Path. Solve Your Problem."
              </p>
              <p style="margin:0;">
                TrieSolver &middot; Silchar, Assam, India<br />
                Email: <a href="mailto:triesolver@gmail.com" style="color:#0d7f7c;text-decoration:none;">triesolver@gmail.com</a>
                &middot; Instagram: @Triesolver_official
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
