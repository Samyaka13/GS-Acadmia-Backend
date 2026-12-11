const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { gaxios } = require("google-auth-library");
const emailOtpTemplate = require("../mail/templates/emailOtpTemplate");

const settings = {
  GMAIL_USER: "sender@gmail.com",
  GMAIL_CLIENT_ID: "test-client",
  GMAIL_CLIENT_SECRET: "test-secret",
  GMAIL_REFRESH_TOKEN: "test-refresh",
};
const recipient = "student@example.com";
const html = emailOtpTemplate("123456");
let emailSender;

beforeEach((t) => {
  const original = process.env;
  process.env = { ...original, ...settings };
  t.after(() => { process.env = original; });
  // Isolate Google's in-memory access token cache between tests.
  delete require.cache[require.resolve("../utils/emailSender")];
  emailSender = require("../utils/emailSender");
  t.mock.method(console, "error", () => {});
});

function mockGoogle(t, send) {
  return t.mock.method(gaxios.Gaxios.prototype, "request", async (options) => {
    if (options.url === "https://oauth2.googleapis.com/token") {
      return { data: { access_token: "test-access", expires_in: 3600 } };
    }
    return send(options);
  });
}

test("refreshes OAuth once and sends two MIME messages via Gmail HTTPS", async (t) => {
  const request = mockGoogle(t, () => ({ data: { id: "email-1" } }));
  assert.deepEqual(await emailSender(recipient, "Verify", html), { id: "email-1" });
  await emailSender(recipient, "Welcome", "<p>Welcome</p>");
  assert.equal(request.mock.callCount(), 3);
  const [auth, send] = request.mock.calls.map((call) => call.arguments[0]);
  assert.deepEqual(Object.fromEntries(auth.data), {
    grant_type: "refresh_token", refresh_token: settings.GMAIL_REFRESH_TOKEN,
    client_id: settings.GMAIL_CLIENT_ID, client_secret: settings.GMAIL_CLIENT_SECRET,
  });
  assert.equal(send.url, "https://gmail.googleapis.com/gmail/v1/users/me/messages/send");
  assert.equal(send.method, "POST");
  assert.equal(send.headers.get("Authorization"), "Bearer test-access");
  assert.match(send.data.raw, /^[\w-]+$/);
  const message = Buffer.from(send.data.raw, "base64url").toString();
  assert.match(message, /^From: GS Academia <sender@gmail\.com>/m);
  assert.match(message, /^To: student@example\.com/m);
  assert.match(message, /^Subject: Verify/m);
  assert.match(message, /Content-Type: text\/html/i);
  assert.match(message, /123456/);
});

test("rejects failed authorization without logging Google request details", async (t) => {
  const request = t.mock.method(gaxios.Gaxios.prototype, "request", async () => {
    throw Object.assign(new Error("test-secret"), { response: { status: 400, data: { error: "invalid_grant" } } });
  });
  await assert.rejects(emailSender(recipient, "Verify", html), /Failed to send email/);
  assert.equal(request.mock.callCount(), 1);
  assert.doesNotMatch(JSON.stringify(console.error.mock.calls[0].arguments), /test-secret/);
});

test("propagates Gmail failures and rejects missing message IDs", async (t) => {
  const request = mockGoogle(t, () => { throw new Error("Offline"); });
  await assert.rejects(emailSender(recipient, "Verify", html), /Failed to send email/);
  request.mock.mockImplementation(async () => ({ data: {} }));
  await assert.rejects(emailSender(recipient, "Verify", html), /Failed to send email/);
});

test("requires all Gmail settings before making any request", async (t) => {
  const request = mockGoogle(t, () => {});
  for (const key of Object.keys(settings)) {
    process.env[key] = " ";
    await assert.rejects(emailSender(recipient, "Verify", html), /not configured/);
    process.env[key] = settings[key];
  }
  assert.equal(request.mock.callCount(), 0);
});

test("requires a single recipient", async (t) => {
  const request = mockGoogle(t, () => {});
  await assert.rejects(emailSender("a@example.com,b@example.com", "Verify", html), /Invalid email recipient/);
  assert.equal(request.mock.callCount(), 0);
});
