import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { notifyTeacherOnLessonPurchase } from "./notifications";
import { uploadLessonVideo, uploadLessonFile, validateFileSize, validateFileType } from "./upload";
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
  createLesson,
  updateLesson,
  deleteLesson,
  createPurchaseCode,
  getLessonCodes,
  getTeacherCodes,
  isLessonOwnedByTeacher,
  canStudentAccessLesson,
  getProtectedLessonContent,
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

        const result = await usePurchaseCode(
          purchaseCode.id,
          ctx.user.id,
          input.lessonId,
          purchaseCode.price
        );
        
        // إرسال إشعار للمدرس
        const lessonDetails = await getLessonDetails(input.lessonId);
        if (lessonDetails && ctx.user.name) {
          await notifyTeacherOnLessonPurchase(
            lessonDetails.teachers?.name || "المدرس",
            ctx.user.name,
            lessonDetails.lessons.title,
            purchaseCode.price
          );
        }
        
        return result;
      }),
  }),

  // إدارة الدروس
  lessonManagement: router({
    create: protectedProcedure
      .input(
        z.object({
          subjectId: z.number(),
          gradeId: z.number(),
          title: z.string(),
          description: z.string().optional(),
          price: z.number().optional(),
          videoUrl: z.string().optional(),
          fileUrl: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const teacherInfo = await getTeacherInfo(ctx.user.id);
        if (!teacherInfo) {
          throw new Error("يجب أن تكون مدرساً لإضافة دروس");
        }
        return createLesson(
          teacherInfo.id,
          input.subjectId,
          input.gradeId,
          input.title,
          input.description,
          input.price,
          input.videoUrl,
          input.fileUrl
        );
      }),
    update: protectedProcedure
      .input(
        z.object({
          lessonId: z.number(),
          title: z.string().optional(),
          description: z.string().optional(),
          price: z.number().optional(),
          videoUrl: z.string().optional(),
          fileUrl: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const teacherInfo = await getTeacherInfo(ctx.user.id);
        if (!teacherInfo) {
          throw new Error("يجب أن تكون مدرساً لتحرير الدروس");
        }
        
        // التحقق من ملكية الدرس
        const isOwned = await isLessonOwnedByTeacher(input.lessonId, teacherInfo.id);
        if (!isOwned) {
          throw new Error("ليس لديك صلاحية لتحرير هذا الدرس");
        }
        
        return updateLesson(input.lessonId, {
          title: input.title,
          description: input.description,
          price: input.price,
          videoUrl: input.videoUrl,
          fileUrl: input.fileUrl,
        });
      }),
    delete: protectedProcedure
      .input(z.object({ lessonId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const teacherInfo = await getTeacherInfo(ctx.user.id);
        if (!teacherInfo) {
          throw new Error("يجب أن تكون مدرساً لحذف الدروس");
        }
        
        // التحقق من ملكية الدرس
        const isOwned = await isLessonOwnedByTeacher(input.lessonId, teacherInfo.id);
        if (!isOwned) {
          throw new Error("ليس لديك صلاحية لحذف هذا الدرس");
        }
        
        return deleteLesson(input.lessonId);
      }),
  }),

  // إدارة الأكواد
  codeManagement: router({
    create: protectedProcedure
      .input(
        z.object({
          lessonId: z.number(),
          code: z.string(),
          price: z.number(),
          expiresAt: z.date().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const teacherInfo = await getTeacherInfo(ctx.user.id);
        if (!teacherInfo) {
          throw new Error("يجب أن تكون مدرساً لإنشاء أكواد");
        }
        
        // التحقق من ملكية الدرس
        const isOwned = await isLessonOwnedByTeacher(input.lessonId, teacherInfo.id);
        if (!isOwned) {
          throw new Error("ليس لديك صلاحية لإنشاء أكواد لهذا الدرس");
        }
        
        return createPurchaseCode(
          input.lessonId,
          input.code,
          input.price,
          input.expiresAt
        );
      }),
    getTeacherCodes: protectedProcedure.query(async ({ ctx }) => {
      const teacherInfo = await getTeacherInfo(ctx.user.id);
      if (!teacherInfo) return [];
      return getTeacherCodes(teacherInfo.id);
    }),
    getLessonCodes: protectedProcedure
      .input(z.object({ lessonId: z.number() }))
      .query(async ({ ctx, input }) => {
        const teacherInfo = await getTeacherInfo(ctx.user.id);
        if (!teacherInfo) return [];
        
        const isOwned = await isLessonOwnedByTeacher(input.lessonId, teacherInfo.id);
        if (!isOwned) return [];
        
        return getLessonCodes(input.lessonId);
      }),
  }),

  // حارس المحتوى المحمي
  protectedContent: router({
    getLessonContent: protectedProcedure
      .input(z.object({ lessonId: z.number() }))
      .query(async ({ ctx, input }) => {
        // التحقق من وصول الطالب للدرس
        const hasAccess = await canStudentAccessLesson(
          ctx.user.id,
          input.lessonId
        );
        if (!hasAccess) {
          throw new Error("ليس لديك وصول لهذا الدرس");
        }

        // إرجاع محتوى الدرس المحمي
        return getProtectedLessonContent(ctx.user.id, input.lessonId);
      }),
  }),

  // رفع الملفات والفيديوهات
  upload: router({
    uploadVideo: protectedProcedure
      .input(
        z.object({
          lessonId: z.number(),
          fileName: z.string(),
          fileData: z.string(), // base64 encoded
        })
      )
      .mutation(async ({ ctx, input }) => {
        const teacherInfo = await getTeacherInfo(ctx.user.id);
        if (!teacherInfo) {
          throw new Error("يجب أن تكون مدرساً لرفع الفيديوهات");
        }

        // التحقق من ملكية الدرس
        const isOwned = await isLessonOwnedByTeacher(input.lessonId, teacherInfo.id);
        if (!isOwned) {
          throw new Error("ليس لديك صلاحية لرفع فيديو لهذا الدرس");
        }

        try {
          const fileBuffer = Buffer.from(input.fileData, "base64");
          
          // التحقق من حجم الملف (500 MB)
          if (!validateFileSize(fileBuffer.length, 500)) {
            throw new Error("حجم الملف كبير جداً (الحد الأقصى 500 MB)");
          }

          const videoUrl = await uploadLessonVideo(
            input.lessonId,
            fileBuffer,
            input.fileName
          );

          // تحديث الدرس برابط الفيديو
          await updateLesson(input.lessonId, { videoUrl });

          return { success: true, videoUrl };
        } catch (error: any) {
          throw new Error(error.message || "فشل رفع الفيديو");
        }
      }),

    uploadFile: protectedProcedure
      .input(
        z.object({
          lessonId: z.number(),
          fileName: z.string(),
          fileData: z.string(), // base64 encoded
          mimeType: z.string(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const teacherInfo = await getTeacherInfo(ctx.user.id);
        if (!teacherInfo) {
          throw new Error("يجب أن تكون مدرساً لرفع الملفات");
        }

        // التحقق من ملكية الدرس
        const isOwned = await isLessonOwnedByTeacher(input.lessonId, teacherInfo.id);
        if (!isOwned) {
          throw new Error("ليس لديك صلاحية لرفع ملف لهذا الدرس");
        }

        try {
          const fileBuffer = Buffer.from(input.fileData, "base64");
          
          // التحقق من حجم الملف (500 MB)
          if (!validateFileSize(fileBuffer.length, 500)) {
            throw new Error("حجم الملف كبير جداً (الحد الأقصى 500 MB)");
          }

          // التحقق من نوع الملف
          const allowedTypes = [
            "application/pdf",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "text/plain",
            "application/vnd.ms-excel",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          ];
          
          if (!validateFileType(input.mimeType, allowedTypes)) {
            throw new Error("نوع الملف غير مدعوم");
          }

          const fileUrl = await uploadLessonFile(
            input.lessonId,
            fileBuffer,
            input.fileName,
            input.mimeType
          );

          // تحديث الدرس برابط الملف
          await updateLesson(input.lessonId, { fileUrl });

          return { success: true, fileUrl };
        } catch (error: any) {
          throw new Error(error.message || "فشل رفع الملف");
        }
      }),
  }),
});

export type AppRouter = typeof appRouter;
