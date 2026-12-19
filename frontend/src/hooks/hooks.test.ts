import { afterEach, describe, expect, it } from "vitest";
import { buildMockAdvisoryParse } from "@/hooks/useAiParse";
import {
  MAX_UPLOAD_SIZE_BYTES,
  sanitizeFileName,
  validateUploadFile,
} from "@/hooks/usePresignedUpload";
import { createDevDemoUser } from "@/lib/auth";
import {
  computeMockStats,
  getMockRequestDetail,
  resetMockStore,
} from "@/lib/mockData";

describe("privacy & ethics guardrails in data hooks", () => {
  afterEach(() => {
    resetMockStore();
  });

  it("redacts exact delivery address for anonymous users and donors", () => {
    const anonDetail = getMockRequestDetail("req-003", null);
    const donorDetail = getMockRequestDetail("req-003", createDevDemoUser("donor"));

    expect(anonDetail?.deliveryDetails).toBeUndefined();
    expect(donorDetail?.deliveryDetails).toBeUndefined();
  });

  it("reveals exact delivery address ONLY to assigned volunteer or admin", () => {
    const assignedVolunteer = createDevDemoUser("volunteer"); // sub: dev-volunteer-001
    const otherVolunteer = { ...assignedVolunteer, sub: "dev-volunteer-999" };
    const admin = createDevDemoUser("admin");

    expect(getMockRequestDetail("req-003", otherVolunteer)?.deliveryDetails).toBeUndefined();
    expect(getMockRequestDetail("req-003", assignedVolunteer)?.deliveryDetails?.exactAddress).toContain(
      "Oakwood Crest"
    );
    expect(getMockRequestDetail("req-003", admin)?.deliveryDetails?.exactAddress).toContain(
      "Oakwood Crest"
    );
  });

  it("enforces advisory-only flag on AI request parsing", () => {
    const parsed = buildMockAdvisoryParse(
      "Urgent: freezing tonight, elderly neighbor has no heat and needs a warm winter coat."
    );
    expect(parsed.advisory).toBe(true);
    expect(parsed.urgencyAdvisory).toBe("high");
    expect(parsed.category).toBe("winter_clothing");
  });

  it("validates upload MIME allowlist, size limit, and sanitizes file names", () => {
    expect(
      validateUploadFile({ name: "script.exe", type: "application/x-msdownload", size: 512 })
    ).toMatch(/Unsupported file type/i);
    expect(
      validateUploadFile({
        name: "huge.png",
        type: "image/png",
        size: MAX_UPLOAD_SIZE_BYTES + 1,
      })
    ).toMatch(/5 MB/i);
    expect(
      validateUploadFile({ name: "receipt.pdf", type: "application/pdf", size: 2048 })
    ).toBeNull();
    expect(sanitizeFileName("../../etc/passwd?a=1.jpg")).toBe("passwd_a_1.jpg");
  });

  it("computes real stats dynamically from stored records", () => {
    const stats = computeMockStats();
    const sumByStatus = stats.byStatus.reduce((sum, entry) => sum + entry.count, 0);
    expect(stats.totalRequests).toBe(sumByStatus);
  });
});
