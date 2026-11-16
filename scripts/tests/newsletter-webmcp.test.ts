import assert from 'node:assert/strict';
import { registerNewsletterTool } from '../../src/lib/newsletter-webmcp';

let tool: any;
const emails: string[] = [];
let response: { ok: boolean; message?: string; error?: string } = { ok: true, message: 'Check your inbox to confirm.' };
const submit = async (email: string) => { emails.push(email); return response; };
await registerNewsletterTool(undefined, submit);
assert.equal(Boolean(tool), false);
await registerNewsletterTool({ registerTool(value) { tool = value; } }, submit);
assert.equal(tool.name, 'subscribe_newsletter');
assert.deepEqual(tool.inputSchema.required, ['email']);
assert.equal(tool.inputSchema.additionalProperties, false);
for (const input of [null, {}, { email: 123 }, { email: 'bad' }, { email: 'a'.repeat(255) + '@example.com' }]) {
  assert.equal((await tool.execute(input)).isError, true);
}
assert.deepEqual(emails, []);
assert.deepEqual(await tool.execute({ email: ' person@example.com ' }), {
  content: [{ type: 'text', text: 'Check your inbox to confirm.' }], isError: false,
});
assert.deepEqual(emails, ['person@example.com']);
response = { ok: true, message: "You're already on the list. Thanks!" };
assert.equal((await tool.execute({ email: 'person@example.com' })).content[0].text, response.message);
response = { ok: false, error: 'Please try again later.' };
assert.deepEqual(await tool.execute({ email: 'person@example.com' }), {
  content: [{ type: 'text', text: response.error }], isError: true,
});
await registerNewsletterTool({ registerTool(value) { tool = value; } }, async () => { throw new Error('offline'); });
assert.equal((await tool.execute({ email: 'person@example.com' })).isError, true);
await registerNewsletterTool({ registerTool() { throw new Error('unsupported'); } }, submit);
console.log('newsletter-webmcp: all tests passed');
