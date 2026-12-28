import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { S3Client } from "@aws-sdk/client-s3";
import { storageGet, storageGetSignedUrl, storagePut } from "./storage";

describe("private native agreement storage", () => {
  const path = "transaction-agreements/77/19/71/native-signed-1783000000000.html";
  beforeEach(() => {
    vi.stubEnv("BUILT_IN_FORGE_API_URL", "");
    vi.stubEnv("BUILT_IN_FORGE_API_KEY", "");
    vi.stubEnv("LICENSE_STORAGE_BUCKET", "private-documents");
    vi.stubEnv("LICENSE_STORAGE_ENDPOINT", "https://storage.example.test");
    vi.stubEnv("LICENSE_STORAGE_REGION", "us-east-1");
    vi.stubEnv("LICENSE_STORAGE_ACCESS_KEY_ID", "test-id");
    vi.stubEnv("LICENSE_STORAGE_SECRET_ACCESS_KEY", "test-key");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("saves a private attachment and signs a one-minute download without Forge", async () => {
    const put = vi.spyOn(S3Client.prototype, "send").mockResolvedValue({} as never);
    const body = Buffer.from("<article>Signed</article>");
    const { key, url } = await storagePut(path, body, "text/html");
    expect(url).toBe("");
    expect(key).toMatch(/^private-agreement-v1\/.+_[a-f0-9]{8}\.html$/);
    expect(put.mock.calls[0][0]).toMatchObject({ input: {
      Bucket: "private-documents", Key: key, Body: body, ContentType: "text/html",
      CacheControl: "private, no-store",
      ContentDisposition: 'attachment; filename="DreamCarz-signed-agreement.html"',
    } });
    expect((await storageGet(key)).url).toBe("");
    const download = new URL(await storageGetSignedUrl(key));
    expect(download.pathname).toContain(key);
    expect(download.searchParams.get("X-Amz-Expires")).toBe("60");
    expect(download.searchParams.get("X-Amz-Signature")).toBeTruthy();
  });

  it("keeps the existing license path private and separate", async () => {
    vi.spyOn(S3Client.prototype, "send").mockResolvedValue({} as never);
    const saved = await storagePut("transaction-documents/77/19/license_front_12.jpg", "sample");
    expect(saved.key).toMatch(/^private-license-v1\//);
    expect(new URL(await storageGetSignedUrl(saved.key)).pathname).toContain(saved.key);
  });

  it("fails closed without exposing storage errors or returning a link", async () => {
    vi.spyOn(S3Client.prototype, "send").mockRejectedValue(new Error("private path " + path));
    await expect(storagePut(path, "signed")).rejects.toThrow(/^Secure document storage is temporarily unavailable\.$/);
    vi.stubEnv("LICENSE_STORAGE_ENDPOINT", "http://storage.example.test");
    await expect(storagePut(path, "signed")).rejects.toThrow("requires HTTPS");
  });
});
