import { EMAIL_RE, MESSAGES } from './subscribe-core';

type Result = { ok: boolean; message?: string; error?: string };
type ToolResult = { content: { type: 'text'; text: string }[]; isError: boolean };
interface ModelContext {
  registerTool(tool: {
    name: string;
    description: string;
    inputSchema: Record<string, unknown>;
    execute(input: unknown): Promise<ToolResult>;
  }): void | Promise<void>;
}

/** Register once per page, after the ordinary form handler is ready. */
export async function registerNewsletterTool(
  context: ModelContext | undefined,
  submit: (email: string) => Promise<Result>,
): Promise<void> {
  if (!context || typeof context.registerTool !== 'function') return;
  const result = (value: Result): ToolResult => ({
    content: [{ type: 'text', text: value.ok ? value.message || MESSAGES.pending : value.error || MESSAGES.error }],
    isError: !value.ok,
  });
  try {
    await context.registerTool({
      name: 'subscribe_newsletter',
      description: 'Sign up for BabySaleSeason’s free weekly baby-gear deals newsletter. Only call when the user asks to subscribe, using their supplied email. Sends a Mailchimp confirmation email; signup is pending until the user clicks its link. Does not subscribe to individual product alerts or include saved baby details.',
      inputSchema: {
        type: 'object',
        properties: { email: { type: 'string', format: 'email', maxLength: 254, description: 'Email address the user wants to subscribe.' } },
        required: ['email'],
        additionalProperties: false,
      },
      async execute(input) {
        const email = input && typeof input === 'object' && 'email' in input ? input.email : undefined;
        if (typeof email !== 'string' || !EMAIL_RE.test(email.trim()) || email.trim().length > 254) {
          return result({ ok: false, error: MESSAGES.invalid });
        }
        try { return result(await submit(email.trim())); }
        catch { return result({ ok: false, error: MESSAGES.error }); }
      },
    });
  } catch { /* An unavailable experimental API must never break the normal form. */ }
}

// Both surfaces have been used by WebMCP browser implementations.
export function newsletterModelContext(): ModelContext | undefined {
  return (document as Document & { modelContext?: ModelContext }).modelContext
    ?? (navigator as Navigator & { modelContext?: ModelContext }).modelContext;
}
