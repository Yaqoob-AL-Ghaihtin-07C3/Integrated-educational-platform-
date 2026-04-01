import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import {
  getAllSubjects,
  getTeachersBySubject,
  getGradesByTeacherAndSubject,
  getLessonsByTeacherAndGrade,
  getLessonDetails,
  validatePurchaseCode,
  usePurchaseCode,
  checkStudentSubscription,
  getStudentLessons,
  getTeacherLessons,
  getTeacherSalesStats,
  createTeacher,
  getTeacherInfo,
} from "./db";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // المواد الدراسية
  subjects: router({
    list: publicProcedure.query(async () => getAllSubjects()),
  }),

  // المدرسين
  teachers: router({
    bySubject: publicProcedure
      .input(z.object({ subjectId: z.number() }))
      .query(async ({ input }) => getTeachersBySubject(input.subjectId)),
    grades: publicProcedure
      .input(z.object({ teacherId: z.number(), subjectId: z.number() }))
      .query(async ({ input }) =>
        getGradesByTeacherAndSubject(input.teacherId, input.subjectId)
      ),
    info: publicProcedure
      .input(z.object({ userId: z.number() }))
      .query(async ({ input }) => getTeacherInfo(input.userId)),
    lessons: publicProcedure
      .input(z.object({ teacherId: z.number() }))
      .query(async ({ input }) => getTeacherLessons(input.teacherId)),
    salesStats: protectedProcedure.query(async ({ ctx }) => {
      const teacherInfo = await getTeacherInfo(ctx.user.id);
      if (!teacherInfo) return null;
      return getTeacherSalesStats(teacherInfo.id);
    }),
    register: protectedProcedure
      .input(z.object({ name: z.string(), bio: z.string().optional() }))
      .mutation(async ({ ctx, input }) => {
        return createTeacher(ctx.user.id, input.name, input.bio);
      }),
  }),

  // الصفوف الدراسية
  grades: router({
    lessons: publicProcedure
      .input(z.object({ teacherId: z.number(), gradeId: z.number() }))
      .query(async ({ input }) =>
        getLessonsByTeacherAndGrade(input.teacherId, input.gradeId)
      ),
  }),

  // الدروس
  lessons: router({
    details: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => getLessonDetails(input.id)),
    studentLessons: protectedProcedure.query(async ({ ctx }) =>
      getStudentLessons(ctx.user.id)
    ),
  }),

  // نظام الأكواد والشراء
  codes: router({
    validate: publicProcedure
      .input(z.object({ code: z.string() }))
      .query(async ({ input }) => validatePurchaseCode(input.code)),
    use: protectedProcedure
      .input(
        z.object({
          code: z.string(),
          lessonId: z.number(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const purchaseCode = await validatePurchaseCode(input.code);
        if (!purchaseCode) {
          throw new Error("كود غير صحيح أو منتهي الصلاحية");
        }

        // التحقق من أن الكود مرتبط بنفس الدرس
        if (purchaseCode.lessonId !== input.lessonId) {
          throw new Error("هذا الكود غير مخصص لهذا الدرس");
        }

        // التحقق من عدم الاشتراك السابق
        const existingSubscription = await checkStudentSubscription(
          ctx.user.id,
          input.lessonId
        );
        if (existingSubscription) {
          throw new Error("أنت ما زال مشتركا في هذا الدرس");
        }

        return usePurchaseCode(
          purchaseCode.id,
          ctx.user.id,
          input.lessonId,
          purchaseCode.price
        );
      }),
  }),
});

export type AppRouter = typeof appRouter;
