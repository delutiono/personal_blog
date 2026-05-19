import { describe, expect, it, vi } from "vitest";
import { getStoragePublicUrl, mediaObjectPath } from "../src/lib/cms/storage";

describe("CMS storage helpers", () => {
  it("builds safe media object paths", () => {
    vi.setSystemTime(new Date("2026-05-19T00:00:00.000Z"));

    expect(mediaObjectPath("uploads", "Shanghai Night 01.JPG")).toBe("uploads/1779148800000-shanghai-night-01.jpg");

    vi.useRealTimers();
  });

  it("returns storage public URLs", () => {
    const supabase = {
      storage: {
        from(bucket: string) {
          expect(bucket).toBe("display");
          return {
            getPublicUrl(path: string) {
              return { data: { publicUrl: `https://cdn.example/${path}` } };
            },
          };
        },
      },
    };

    expect(getStoragePublicUrl(supabase as never, "display", "uploads/photo.jpg")).toBe(
      "https://cdn.example/uploads/photo.jpg",
    );
  });
});
