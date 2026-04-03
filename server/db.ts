import { and, eq, gt, isNull, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  subjects,
  teachers,
  grades,
  lessons,
  purchaseCodes,
  subscriptions,
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

/**
 * الحصول على جميع المواد الدراسية
 */
export async function getAllSubjects() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(subjects);
}

/**
 * الحصول على المدرسين لمادة معينة
 */
export async function getTeachersBySubject(subjectId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .selectDistinct()
    .from(teachers)
    .innerJoin(lessons, eq(lessons.teacherId, teachers.id))
    .where(eq(lessons.subjectId, subjectId));
}

/**
 * الحصول على الصفوف الدراسية لمدرس ومادة معينة
 */
export async function getGradesByTeacherAndSubject(
  teacherId: number,
  subjectId: number
) {
  const db = await getDb();
  if (!db) return [];
  return db
    .selectDistinct()
    .from(grades)
    .innerJoin(lessons, eq(lessons.gradeId, grades.id))
    .where(
      and(
        eq(lessons.teacherId, teacherId),
        eq(lessons.subjectId, subjectId)
      )
    );
}

/**
 * الحصول على الدروس لمدرس وصف معين
 */
export async function getLessonsByTeacherAndGrade(
  teacherId: number,
  gradeId: number
) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(lessons)
    .where(
      and(
        eq(lessons.teacherId, teacherId),
        eq(lessons.gradeId, gradeId),
        eq(lessons.isActive, 1)
      )
    );
}

/**
 * الحصول على درس معين مع معلومات المدرس والمادة
 */
export async function getLessonDetails(lessonId: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db
    .select()
    .from(lessons)
    .leftJoin(teachers, eq(lessons.teacherId, teachers.id))
    .leftJoin(subjects, eq(lessons.subjectId, subjects.id))
    .leftJoin(grades, eq(lessons.gradeId, grades.id))
    .where(eq(lessons.id, lessonId));
  return result.length > 0 ? result[0] : null;
}

/**
 * التحقق من صحة كود الشراء
 */
export async function validatePurchaseCode(code: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db
    .select()
    .from(purchaseCodes)
    .where(
      and(
        eq(purchaseCodes.code, code),
        eq(purchaseCodes.isUsed, 0),
        or(
          isNull(purchaseCodes.expiresAt),
          gt(purchaseCodes.expiresAt, new Date())
        )
      )
    )
    .limit(1);
  return result.length > 0 ? result[0] : null;
}

/**
 * استخدام كود الشراء
 */
export async function usePurchaseCode(
  codeId: number,
  userId: number,
  lessonId: number,
  price: number
) {
  const db = await getDb();
  if (!db) return null;

  try {
    // تحديث الكود كمستخدم
    await db
      .update(purchaseCodes)
      .set({
        isUsed: 1,
        usedBy: userId,
        usedAt: new Date(),
      })
      .where(eq(purchaseCodes.id, codeId));

    // إنشاء اشتراك جديد
    const result = await db.insert(subscriptions).values({
      studentId: userId,
      lessonId: lessonId,
      codeId: codeId,
      price: price,
    });

    return result;
  } catch (error) {
    console.error("[Database] Failed to use purchase code:", error);
    throw error;
  }
}

/**
 * التحقق من اشتراك الطالب في درس معين
 */
export async function checkStudentSubscription(
  studentId: number,
  lessonId: number
) {
  const db = await getDb();
  if (!db) return null;
  const result = await db
    .select()
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.studentId, studentId),
        eq(subscriptions.lessonId, lessonId)
      )
    )
    .limit(1);
  return result.length > 0 ? result[0] : null;
}

/**
 * الحصول على دروس الطالب المشتراة
 */
export async function getStudentLessons(studentId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(subscriptions)
    .leftJoin(lessons, eq(subscriptions.lessonId, lessons.id))
    .leftJoin(teachers, eq(lessons.teacherId, teachers.id))
    .leftJoin(subjects, eq(lessons.subjectId, subjects.id))
    .where(eq(subscriptions.studentId, studentId));
}

/**
 * الحصول على دروس المدرس
 */
export async function getTeacherLessons(teacherId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(lessons)
    .leftJoin(subjects, eq(lessons.subjectId, subjects.id))
    .leftJoin(grades, eq(lessons.gradeId, grades.id))
    .where(eq(lessons.teacherId, teacherId));
}

/**
 * الحصول على إحصائيات مبيعات المدرس
 */
export async function getTeacherSalesStats(teacherId: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db
    .select({
      totalSales: sql`COUNT(DISTINCT ${subscriptions.id})`,
      totalRevenue: sql`SUM(${subscriptions.price})`,
      totalLessons: sql`COUNT(DISTINCT ${lessons.id})`,
    })
    .from(lessons)
    .leftJoin(subscriptions, eq(lessons.id, subscriptions.lessonId))
    .where(eq(lessons.teacherId, teacherId));
  return result.length > 0 ? result[0] : null;
}

/**
 * إنشاء مدرس جديد
 */
export async function createTeacher(
  userId: number,
  name: string,
  bio?: string,
  avatar?: string
) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(teachers).values({
    userId,
    name,
    bio,
    avatar,
  });
  return result;
}

/**
 * الحصول على معلومات المدرس
 */
export async function getTeacherInfo(userId: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db
    .select()
    .from(teachers)
    .where(eq(teachers.userId, userId))
    .limit(1);
  return result.length > 0 ? result[0] : null;
}

/**
 * إنشاء درس جديد
 */
export async function createLesson(
  teacherId: number,
  subjectId: number,
  gradeId: number,
  title: string,
  description?: string,
  price?: number,
  videoUrl?: string,
  fileUrl?: string
) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(lessons).values({
    teacherId,
    subjectId,
    gradeId,
    title,
    description,
    price: price || 0,
    videoUrl,
    fileUrl,
  });
  return result;
}

/**
 * تحديث درس
 */
export async function updateLesson(
  lessonId: number,
  data: {
    title?: string;
    description?: string;
    price?: number;
    videoUrl?: string;
    fileUrl?: string;
    isActive?: number;
  }
) {
  const db = await getDb();
  if (!db) return null;
  const result = await db
    .update(lessons)
    .set(data)
    .where(eq(lessons.id, lessonId));
  return result;
}

/**
 * حذف درس
 */
export async function deleteLesson(lessonId: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db
    .update(lessons)
    .set({ isActive: 0 })
    .where(eq(lessons.id, lessonId));
  return result;
}

/**
 * التحقق من أن الدرس يخص مدرساً معيناً
 */
export async function isLessonOwnedByTeacher(
  lessonId: number,
  teacherId: number
) {
  const db = await getDb();
  if (!db) return false;
  const result = await db
    .select()
    .from(lessons)
    .where(and(eq(lessons.id, lessonId), eq(lessons.teacherId, teacherId)))
    .limit(1);
  return result.length > 0;
}

/**
 * إنشاء أكواد شراء
 */
export async function createPurchaseCode(
  lessonId: number,
  code: string,
  price: number,
  expiresAt?: Date
) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(purchaseCodes).values({
    lessonId,
    code,
    price,
    expiresAt,
  });
  return result;
}

/**
 * الحصول على أكواد الدرس
 */
export async function getLessonCodes(lessonId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(purchaseCodes)
    .where(eq(purchaseCodes.lessonId, lessonId));
}

/**
 * الحصول على أكواد المدرس
 */
export async function getTeacherCodes(teacherId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(purchaseCodes)
    .leftJoin(lessons, eq(purchaseCodes.lessonId, lessons.id))
    .where(eq(lessons.teacherId, teacherId));
}

/**
 * التحقق من وصول الطالب للدرس
 */
export async function canStudentAccessLesson(
  studentId: number,
  lessonId: number
) {
  const db = await getDb();
  if (!db) return false;

  const result = await db
    .select()
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.studentId, studentId),
        eq(subscriptions.lessonId, lessonId)
      )
    )
    .limit(1);

  return result.length > 0;
}

/**
 * الحصول على محتوى الدرس المحمي (فقط للمشتركين)
 */
export async function getProtectedLessonContent(
  studentId: number,
  lessonId: number
) {
  const db = await getDb();
  if (!db) return null;

  // التحقق من الوصول أولاً
  const hasAccess = await canStudentAccessLesson(studentId, lessonId);
  if (!hasAccess) return null;

  // إرجاع محتوى الدرس فقط للمشتركين
  const result = await db
    .select()
    .from(lessons)
    .where(eq(lessons.id, lessonId))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}
