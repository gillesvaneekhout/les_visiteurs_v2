/**
 * Compagnie-invite email template.
 *
 * Wave 4b. Renders to a single HTML string ready for Resend.
 *
 * Why a string-template (and not react-dom/server.renderToStaticMarkup):
 *   - Next.js' App Router refuses to bundle `react-dom/server` in a
 *     route handler — the build errors with "you're importing a
 *     component that imports react-dom/server". The recommended path
 *     is server components, but those don't make sense for an offline
 *     HTML payload destined for Resend.
 *   - We don't need a real React tree here. The output is a static
 *     HTML document; nothing animates, nothing rehydrates. A tagged
 *     template literal is one less moving part and zero new
 *     dependencies.
 *   - Tests assert against substrings of the output — which works the
 *     same way whether the source is JSX or a template literal.
 *
 * Email-client compatibility rules baked into this file:
 *   - <table>-based layout, no flexbox / grid
 *   - inline `style="..."` attributes only — no <style> tags
 *   - web-safe fonts in declarations, no @import, no link rel
 *   - fixed pixel widths on the outer container so Outlook stays
 *     predictable
 *   - cream parchment background (the dark-coal of the app proper
 *     renders unreliably across Gmail / iOS Mail / Outlook web)
 *
 * Brand notes:
 *   - The seal sigil sits in a 44×44 dark cell, gold glyph — a tiny
 *     echo of the in-app wax seal without a real radial gradient
 *     (some clients drop CSS gradients).
 *   - The CTA is a fat anchor styled as a button: "S'asseoir au feu".
 *   - The 5-letter invite code is also displayed in case the deep link
 *     gets mangled by a corporate mail filter — fallback retention.
 *   - All copy is French, in register, lifted from the prototype's
 *     `NotifEmail` mock + the README's "A note on tone" section.
 *
 * The .tsx extension is preserved per the Wave 4b brief — lets future
 * authors switch to react-email or a JSX renderer without a rename.
 */

// ─────────────────────────────────────────────────────────────────
// Style palette — kept in one place so the template stays readable.
// ─────────────────────────────────────────────────────────────────
const COLORS = {
  pageBg: "#F5F1E6",
  parchment: "#FBF9F2",
  ink: "#1A130A",
  inkSoft: "#2B1D11",
  body: "#444444",
  subtle: "#888888",
  goldBright: "#FFD66B",
  gold: "#E9B949",
  goldDeep: "#6E5E3A",
  border: "rgba(0,0,0,0.08)",
} as const;

// Web-safe font stack — no Cinzel here. Display font would require a
// @font-face declaration that a lot of clients refuse anyway.
const FONT_STACK =
  '"Helvetica Neue", Helvetica, Arial, "Segoe UI", sans-serif';

const MONO_STACK =
  '"SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace';

export type InviteTemplateData = {
  /** display_name of the user sending the invite. e.g. "Bertrand". */
  inviter_display_name: string;
  /** The compagnie's name. e.g. "Les Mille". */
  compagnie_name: string;
  /** Single emoji/glyph crest. e.g. "⚜". */
  compagnie_sigil: string;
  /** The 5-letter invite code. e.g. "TWIST". */
  invite_code: string;
  /** Absolute URL the CTA links to: ${APP_URL}/compagnie/join?code=<code>. */
  join_url: string;
};

// ─────────────────────────────────────────────────────────────────
// Minimal HTML escape — only escapes the four characters that change
// HTML parsing semantics (& < > "). Anything else (including emoji
// glyphs and accented French) is fine to pass through untouched.
//
// Why we escape: the inviter's display_name + compagnie name come from
// user input. Sigils are a curated set but we treat them the same way
// for safety. The invite code passes through a regex CHECK at the DB
// level so it's always [A-Z]{5} — but escaping it costs nothing.
// ─────────────────────────────────────────────────────────────────
function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Render the invite template to a single HTML string ready for Resend.
 *
 * The HTML5 doctype is on its own line because some email clients
 * (Outlook desktop) behave differently in quirks vs standards mode,
 * so the doctype matters even for the email use case.
 */
export function renderInviteEmailHtml(data: InviteTemplateData): string {
  const inviter = escapeHtml(data.inviter_display_name);
  const compagnie = escapeHtml(data.compagnie_name);
  const sigil = escapeHtml(data.compagnie_sigil);
  const code = escapeHtml(data.invite_code);
  const url = escapeHtml(data.join_url);

  return `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${inviter} t'invite à sa compagnie de Montmirail</title>
  </head>
  <body style="margin:0;padding:0;background-color:${COLORS.pageBg};font-family:${FONT_STACK};color:${COLORS.body};-webkit-text-size-adjust:100%;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;background-color:${COLORS.pageBg};">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <!-- Content column -->
          <table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;width:100%;max-width:560px;background-color:${COLORS.parchment};border:1px solid ${COLORS.border};border-radius:4px;">
            <!-- Header strip with seal + sender meta -->
            <tr>
              <td style="padding:20px 24px 14px;border-bottom:1px solid ${COLORS.border};">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
                  <tr>
                    <td width="48" style="width:48px;padding-right:14px;vertical-align:middle;">
                      <table role="presentation" width="44" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;background-color:${COLORS.ink};border-radius:6px;">
                        <tr>
                          <td align="center" height="44" style="width:44px;height:44px;color:${COLORS.goldBright};font-family:${FONT_STACK};font-size:22px;font-weight:900;text-align:center;vertical-align:middle;">${sigil}</td>
                        </tr>
                      </table>
                    </td>
                    <td style="vertical-align:middle;">
                      <div style="font-family:${FONT_STACK};font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:${COLORS.goldDeep};font-weight:700;">Le Grimoire de Montmirail</div>
                      <div style="margin-top:4px;font-family:${FONT_STACK};font-size:12px;color:${COLORS.subtle};">Une missive de <strong style="color:${COLORS.ink};">${inviter}</strong></div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Headline -->
            <tr>
              <td style="padding:26px 24px 6px;">
                <h1 style="margin:0;font-family:${FONT_STACK};font-size:22px;line-height:28px;font-weight:900;color:${COLORS.ink};letter-spacing:-0.005em;">${inviter} t&rsquo;invite à rejoindre <span style="text-transform:uppercase;">${compagnie}</span></h1>
              </td>
            </tr>

            <!-- Body copy (in-character) -->
            <tr>
              <td style="padding:8px 24px 4px;">
                <p style="margin:0;font-family:${FONT_STACK};font-size:14px;line-height:22px;color:${COLORS.body};">«&nbsp;Ohé, gentil chevalier&nbsp;! Une compagnie s&rsquo;est formée autour du feu de <strong style="color:${COLORS.ink};">${inviter}</strong>. Rations partagées, classement à la nuit. Te joindras-tu à elle, mortecouille&nbsp;?&nbsp;»</p>
              </td>
            </tr>

            <!-- Invite code block — large, copy-friendly -->
            <tr>
              <td style="padding:20px 24px 4px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;background-color:rgba(0,0,0,0.04);border:1px solid ${COLORS.border};border-radius:3px;">
                  <tr>
                    <td align="center" style="padding:14px 12px;">
                      <div style="font-family:${FONT_STACK};font-size:10px;letter-spacing:0.22em;text-transform:uppercase;color:${COLORS.goldDeep};font-weight:700;">◆ Mot de passe du feu</div>
                      <div style="margin-top:8px;font-family:${MONO_STACK};font-size:28px;letter-spacing:0.3em;font-weight:900;color:${COLORS.ink};">${code}</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- CTA — anchor styled as a button -->
            <tr>
              <td align="center" style="padding:22px 24px 4px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
                  <tr>
                    <td align="center" style="background-color:${COLORS.ink};border-radius:2px;">
                      <a href="${url}" style="display:inline-block;padding:14px 22px;font-family:${FONT_STACK};font-size:13px;font-weight:700;color:${COLORS.goldBright};text-decoration:none;letter-spacing:0.12em;text-transform:uppercase;">⚔ S&rsquo;asseoir au feu</a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Plain URL fallback -->
            <tr>
              <td align="center" style="padding:10px 24px 22px;">
                <p style="margin:0;font-family:${FONT_STACK};font-size:11px;color:${COLORS.subtle};">Ou colle ce lien dans ton navigateur&nbsp;:<br /><a href="${url}" style="color:${COLORS.inkSoft};text-decoration:underline;word-break:break-all;">${url}</a></p>
              </td>
            </tr>

            <!-- Signature / footer note -->
            <tr>
              <td style="padding:16px 24px 22px;border-top:1px solid ${COLORS.border};">
                <p style="margin:0;font-family:${FONT_STACK};font-size:11px;font-style:italic;color:${COLORS.subtle};">«&nbsp;Si vous ne souhaitez plus recevoir ces missives, ignorez-la simplement&nbsp;: aucun feu ne se rallumera sans votre accord.&nbsp;»</p>
                <p style="margin:10px 0 0;font-family:${FONT_STACK};font-size:11px;color:${COLORS.goldDeep};letter-spacing:0.16em;text-transform:uppercase;font-weight:700;">◆ Le Grimoire de Montmirail</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

/**
 * Plain-text fallback for clients that strip HTML, or for users who
 * prefer text-only mail. We mirror the HTML's content order: greeting →
 * code → CTA URL → footnote.
 *
 * Extracted as a named export so tests can assert against it
 * separately from the HTML render.
 */
export function renderInviteEmailText(data: InviteTemplateData): string {
  const {
    inviter_display_name,
    compagnie_name,
    invite_code,
    join_url,
  } = data;

  return [
    `${inviter_display_name} t'invite à rejoindre ${compagnie_name}.`,
    "",
    `« Ohé, gentil chevalier ! Une compagnie s'est formée autour du feu de ${inviter_display_name}. Te joindras-tu à elle, mortecouille ? »`,
    "",
    `Mot de passe du feu : ${invite_code}`,
    "",
    `S'asseoir au feu : ${join_url}`,
    "",
    "— Le Grimoire de Montmirail",
  ].join("\n");
}

/** Subject helper kept alongside the template so they evolve together. */
export function inviteEmailSubject(inviter_display_name: string): string {
  return `${inviter_display_name} t'invite à sa compagnie de Montmirail`;
}
