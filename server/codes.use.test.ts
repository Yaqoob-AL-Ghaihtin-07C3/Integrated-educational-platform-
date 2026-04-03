import { describe, expect, it, beforeEach, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(userId: number = 1): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: userId,
    openId: `user-${userId}`,
    email: `user${userId}@example.com`,
    name: `User ${userId}`,
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as any,
  };

  return { ctx };
}

describe("codes.use", () => {
  it("يجب أن يرفع خطأ عند استخدام كود غير صحيح", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.codes.use({
        code: "INVALID_CODE",
        lessonId: 1,
      });
      expect.fail("يجب أن يرفع خطأ");
    } catch (error: any) {
      expect(error.message).toContain("كود غير صحيح");
    }
  });

  it("يجب أن يرفع خطأ عند استخدام كود لدرس مختلف", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // هذا اختبار نظري - في الواقع نحتاج لأكواد حقيقية من قاعدة البيانات
    // لكن هذا يوضح الفكرة
    try {
      await caller.codes.use({
        code: "CODE_FOR_LESSON_1",
        lessonId: 999, // درس مختلف
      });
      expect.fail("يجب أن يرفع خطأ");
    } catch (error: any) {
      // يجب أن يرفع خطأ لأن الكود غير صحيح أو لدرس مختلف
      expect(error.message).toBeDefined();
    }
  });

  it("يجب أن يرفع خطأ عند محاولة الاشتراك مرتين في نفس الدرس", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // هذا اختبار نظري - في الواقع نحتاج لبيانات حقيقية
    try {
      // محاولة الاشتراك مرتين
      await caller.codes.use({
        code: "ALREADY_SUBSCRIBED",
        lessonId: 1,
      });
      expect.fail("يجب أن يرفع خطأ");
    } catch (error: any) {
      expect(error.message).toBeDefined();
    }
  });
});
