import { notifyOwner } from "./_core/notification";

/**
 * إرسال إشعار للمدرس عند شراء درس
 */
export async function notifyTeacherOnLessonPurchase(
  teacherName: string,
  studentName: string,
  lessonTitle: string,
  price: number
) {
  try {
    const title = "🎉 تم شراء أحد دروسك!";
    const content = `
السلام عليكم ورحمة الله وبركاته

تم شراء درسك بنجاح!

📚 **معلومات الدرس:**
- العنوان: ${lessonTitle}
- المدرس: ${teacherName}
- السعر: ${price} ريال

👤 **بيانات الطالب:**
- الاسم: ${studentName}

شكراً لك على مشاركة محتواك التعليمي الرائع!
    `;

    return await notifyOwner({ title, content });
  } catch (error) {
    console.error("Failed to notify teacher:", error);
    return false;
  }
}

/**
 * إرسال إشعار للطالب عند الاشتراك في درس
 */
export async function notifyStudentOnSubscription(
  studentName: string,
  lessonTitle: string,
  teacherName: string
) {
  try {
    const title = "✅ تم الاشتراك في الدرس بنجاح!";
    const content = `
السلام عليكم ورحمة الله وبركاته

تم اشتراكك في الدرس بنجاح!

📚 **معلومات الدرس:**
- العنوان: ${lessonTitle}
- المدرس: ${teacherName}

يمكنك الآن الوصول إلى محتوى الدرس من قسم "دروسي".

بالتوفيق في دراستك!
    `;

    return await notifyOwner({ title, content });
  } catch (error) {
    console.error("Failed to notify student:", error);
    return false;
  }
}
