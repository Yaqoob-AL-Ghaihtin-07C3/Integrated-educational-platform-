import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ArrowRight, AlertCircle } from "lucide-react";
import { useLocation, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { getLoginUrl } from "@/const";

export default function ViewLesson() {
  const [match, params] = useRoute("/my-lessons/:id");
  const [, setLocation] = useLocation();
  const lessonId = params?.id ? parseInt(params.id) : null;
  const { user, isAuthenticated } = useAuth();

  const { data: lesson, isLoading } = trpc.lessons.details.useQuery(
    { id: lessonId! },
    { enabled: !!lessonId }
  );

  const { data: subscriptions } = trpc.lessons.studentLessons.useQuery(
    undefined,
    { enabled: isAuthenticated }
  );

  // التحقق من أن الطالب مشترك في هذا الدرس
  const isSubscribed = subscriptions?.some(
    (sub) => sub.subscriptions.lessonId === lessonId
  );

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-lg text-gray-600">يجب تسجيل الدخول أولاً</p>
        <Button asChild>
          <a href={getLoginUrl()}>تسجيل الدخول</a>
        </Button>
      </div>
    );
  }

  if (!isSubscribed) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <AlertCircle className="w-12 h-12 text-red-500" />
        <p className="text-lg text-gray-600">أنت لم تشترك في هذا الدرس</p>
        <Button onClick={() => setLocation("/my-lessons")} variant="outline">
          العودة لدروسي
        </Button>
      </div>
    );
  }

  if (!lessonId) {
    return <div>الدرس غير موجود</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLocation("/my-lessons")}
          >
            <ArrowRight className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-bold">الدرس</h1>
        </div>
      </header>

      {/* Lesson Content */}
      <section className="container mx-auto px-4 py-8">
        {isLoading ? (
          <div className="flex justify-center">
            <Loader2 className="animate-spin w-8 h-8" />
          </div>
        ) : lesson ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-right text-3xl">
                    {lesson.lessons.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Video Player */}
                  {lesson.lessons.videoUrl ? (
                    <div className="bg-gray-900 rounded-lg aspect-video flex items-center justify-center overflow-hidden">
                      <video
                        controls
                        className="w-full h-full"
                        src={lesson.lessons.videoUrl}
                      >
                        متصفحك لا يدعم تشغيل الفيديو
                      </video>
                    </div>
                  ) : (
                    <div className="bg-gray-200 rounded-lg aspect-video flex items-center justify-center">
                      <p className="text-gray-600">لا يوجد فيديو متاح</p>
                    </div>
                  )}

                  {/* Description */}
                  <div className="text-right">
                    <h3 className="font-bold text-lg mb-2">وصف الدرس</h3>
                    <p className="text-gray-700 whitespace-pre-wrap">
                      {lesson.lessons.description || "لا يوجد وصف متاح"}
                    </p>
                  </div>

                  {/* Materials */}
                  {lesson.lessons.fileUrl && (
                    <div className="bg-blue-50 p-4 rounded-lg text-right">
                      <h3 className="font-bold mb-2">المواد التعليمية</h3>
                      <Button
                        variant="outline"
                        asChild
                        className="w-full"
                      >
                        <a
                          href={lesson.lessons.fileUrl}
                          download
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          تحميل الملفات
                        </a>
                      </Button>
                    </div>
                  )}

                  {/* Teacher Info */}
                  {lesson.teachers && (
                    <div className="bg-green-50 p-4 rounded-lg text-right border border-green-200">
                      <h3 className="font-bold mb-2">المدرس</h3>
                      <p className="text-gray-700 font-semibold">
                        {lesson.teachers.name}
                      </p>
                      {lesson.teachers.bio && (
                        <p className="text-sm text-gray-600 mt-2">
                          {lesson.teachers.bio}
                        </p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Sidebar - Lesson Info */}
            <div>
              <Card className="sticky top-24">
                <CardHeader>
                  <CardTitle className="text-right">معلومات الدرس</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-right">
                  {lesson.subjects && (
                    <div>
                      <span className="text-gray-600">المادة: </span>
                      <span className="font-semibold block mt-1">
                        {lesson.subjects.name}
                      </span>
                    </div>
                  )}

                  {lesson.grades && (
                    <div className="border-t pt-4">
                      <span className="text-gray-600">الصف: </span>
                      <span className="font-semibold block mt-1">
                        {lesson.grades.name}
                      </span>
                    </div>
                  )}

                  <div className="border-t pt-4">
                    <span className="text-gray-600">السعر: </span>
                    <span className="font-semibold block mt-1">
                      {lesson.lessons.price} ريال
                    </span>
                  </div>

                  <div className="border-t pt-4 bg-green-50 p-3 rounded">
                    <p className="text-green-700 font-semibold text-center">
                      ✓ أنت مشترك في هذا الدرس
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        ) : (
          <div className="text-center py-12">
            <AlertCircle className="w-12 h-12 mx-auto text-red-500 mb-4" />
            <p className="text-gray-600">الدرس غير موجود</p>
          </div>
        )}
      </section>
    </div>
  );
}
