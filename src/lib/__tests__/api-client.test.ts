import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import { fetchWords } from "@/lib/api-client";

const requests: string[] = [];

const server = setupServer(
  http.get("/api/words", ({ request }) => {
    const url = new URL(request.url);
    requests.push(url.search);
    return HttpResponse.json([
      {
        id: 1,
        word: "morning",
        phonetic: "/ˈmɔːrnɪŋ/",
        definition: "早晨；上午",
        definition_en: "the early part of the day",
        audio_url: "/api/audio?text=morning&type=2",
        decomposed: true,
        segments: [],
      },
    ]);
  }),
);

beforeAll(() => server.listen());
afterEach(() => {
  requests.length = 0;
  server.resetHandlers();
});
afterAll(() => server.close());

describe("api client", () => {
  it("fetches words with stable query params for filters", async () => {
    const words = await fetchWords({
      q: "morn",
      frag: "morn",
      type: "root",
      status: "done",
    });

    expect(words).toHaveLength(1);
    expect(words[0]?.word).toBe("morning");
    expect(requests[0]).toBe("?q=morn&frag=morn&type=root&status=done");
  });

  it("throws a readable error when the API fails", async () => {
    server.use(
      http.get("/api/words", () => HttpResponse.json({ error: "broken" }, { status: 500 })),
    );

    await expect(fetchWords({ status: "all" })).rejects.toThrow("GET /api/words failed: 500");
  });
});
