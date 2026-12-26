import { NextRequest } from "next/server";
import { POST as loginPost } from "../../app/api/login/route";
import { GET as sessionGet } from "../../app/api/session/route";
import { SESSION_COOKIE } from "../../server/auth";

describe("Authentication HTTP route integration", () => {
  beforeAll(() => {
    process.env.APP_PIN = "1234";
  });

  test("rejects an invalid JSON login", async () => {
    const request = new NextRequest("http://localhost/api/login", {
      method: "POST",
      body: "{}",
      headers: { "content-type": "application/json" },
    });
    const response = await loginPost(request);
    expect(response.status).toBe(400);
  });

  test("rejects an incorrect PIN", async () => {
    const request = new NextRequest("http://localhost/api/login", {
      method: "POST",
      body: JSON.stringify({ pin: "9999" }),
      headers: { "content-type": "application/json", "x-forwarded-for": "jest-invalid-pin" },
    });
    const response = await loginPost(request);
    expect(response.status).toBe(401);
  });

  test("creates a session and authenticates subsequent session requests", async () => {
    const loginRequest = new NextRequest("http://localhost/api/login", {
      method: "POST",
      body: JSON.stringify({ pin: "1234" }),
      headers: { "content-type": "application/json", "x-forwarded-for": "jest-valid-pin" },
    });
    const loginResponse = await loginPost(loginRequest);
    expect(loginResponse.status).toBe(200);

    const token = loginResponse.cookies.get(SESSION_COOKIE)?.value;
    expect(token).toBeTruthy();

    const sessionRequest = new NextRequest("http://localhost/api/session", {
      headers: { cookie: `${SESSION_COOKIE}=${token}` },
    });
    const sessionResponse = await sessionGet(sessionRequest);
    expect(sessionResponse.status).toBe(200);
    await expect(sessionResponse.json()).resolves.toEqual({ authenticated: true });
  });
});
