import { useLocation, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ArrowRight, AlertCircle } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export default function LessonPage() {
  const [match, params] = useRoute("/lesson/:id");
  const [, setLocation] = useLocation();
  const lessonId = params?.id ? parseInt(params.id) : null;
  const { user, isAuthenticated } = useAuth();
  const [showCodeDialog, setShowCodeDialog] = useState(false);
  const [code, setCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: lesson, isLoading } = trpc.lessons.details.useQuery(
    { id: lessonId! },
    { enabled: !!lessonId }
  );

  const { data: subscription } = trpc.lessons.studentLessons.useQuery(
    undefined,
    { enabled: isAuthenticated }
  );

  const usePurchaseCodeMutation = trpc.codes.use.useMutation();

  const isSubscribed = subscription?.some(
    (sub) => sub.subscriptions.lessonId === lessonId
  );

  const handlePurchaseCode = async () => {
    if (!code.trim()) {
      toast.error("الرجاء إدخال الكود");
      return;
    }

    setIsSubmitting(true);
    try {
      await usePurchaseCodeMutation.mutateAsync({
        code: code.trim(),
        lessonId: lessonId!,
      });
      toast.success("تم تفعيل الكود بنجاح!");
      setShowCodeDialog(false);
      setCode("");
      // Refresh subscription data
      window.location.reload();
    } catch (error: any) {
      toast.error(error.message || "حدث خطأ في تفعيل الكود");
    } finally {
      setIsSubmitting(false);
    }
  };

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
            onClick={() => window.history.back()}
          >
            <ArrowRight className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-bold">تفاصيل الدرس</h1>
        </div>
      </header>

      {/* Lesson Details */}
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
                  {/* Video/Content Preview */}
                  {lesson.lessons.videoUrl ? (
                    <div className="bg-gray-900 rounded-lg aspect-video flex items-center justify-center">
                      <p className="text-white">محتوى الفيديو</p>
                    </div>
                  ) : (
                    <div className="bg-gray-200 rounded-lg aspect-video flex items-center justify-center">
                      <p className="text-gray-600">لا يوجد فيديو متاح</p>
                    </div>
                  )}

                  {/* Description */}
                  <div className="text-right">
                    <h3 className="font-bold mb-2">وصف الدرس</h3>
                    <p className="text-gray-700">
                      {lesson.lessons.description || "لا يوجد وصف متاح"}
                    </p>
                  </div>

                  {/* Teacher Info */}
                  {lesson.teachers && (
                    <div className="bg-blue-50 p-4 rounded-lg text-right">
                      <h3 className="font-bold mb-2">المدرس</h3>
                      <p className="text-gray-700">{lesson.teachers.name}</p>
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

            {/* Sidebar - Purchase Section */}
            <div>
              <Card className="sticky top-24">
                <CardHeader>
                  <CardTitle className="text-right">
                    {lesson.lessons.price} ريال
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {isSubscribed ? (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-right">
                      <p className="text-green-700 font-semibold">
                        ✓ أنت مشترك في هذا الدرس
                      </p>
                      <Button
                        className="w-full mt-4"
                        variant="default"
                        onClick={() => setLocation(`/my-lessons/${lessonId}`)}
                      >
                        عرض الدرس
                      </Button>
                    </div>
                  ) : isAuthenticated ? (
                    <Button
                      className="w-full"
                      onClick={() => setShowCodeDialog(true)}
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          جاري المعالجة...
                        </>
                      ) : (
                        "أدخل كود الشراء"
                      )}
                    </Button>
                  ) : (
                    <Button asChild className="w-full">
                      <a href={getLoginUrl()}>تسجيل الدخول</a>
                    </Button>
                  )}

                  {/* Subject and Grade Info */}
                  <div className="border-t pt-4 space-y-2 text-right text-sm">
                    {lesson.subjects && (
                      <div>
                        <span className="text-gray-600">المادة: </span>
                        <span className="font-semibold">{lesson.subjects.name}</span>
                      </div>
                    )}
                    {lesson.grades && (
                      <div>
                        <span className="text-gray-600">الصف: </span>
                        <span className="font-semibold">{lesson.grades.name}</span>
                      </div>
                    )}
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

      {/* Code Dialog */}
      <Dialog open={showCodeDialog} onOpenChange={setShowCodeDialog}>
        <DialogContent className="text-right">
          <DialogHeader className="text-right">
            <DialogTitle>أدخل كود الشراء</DialogTitle>
            <DialogDescription>
              أدخل الكود الذي تلقيته من المدرس لتفعيل الدرس
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              placeholder="أدخل الكود هنا"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              disabled={isSubmitting}
              className="text-right"
            />
            <Button
              onClick={handlePurchaseCode}
              disabled={isSubmitting}
              className="w-full"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  جاري التفعيل...
                </>
              ) : (
                "تفعيل الكود"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
