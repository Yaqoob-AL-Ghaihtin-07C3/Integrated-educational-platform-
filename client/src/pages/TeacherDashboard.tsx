import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, BarChart3, Plus, ArrowRight } from "lucide-react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { getLoginUrl } from "@/const";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

export default function TeacherDashboard() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [showRegisterDialog, setShowRegisterDialog] = useState(false);
  const [teacherName, setTeacherName] = useState("");
  const [teacherBio, setTeacherBio] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: teacherInfo } = trpc.teachers.info.useQuery(
    { userId: user?.id! },
    { enabled: isAuthenticated && !!user?.id }
  );

  const { data: salesStats } = trpc.teachers.salesStats.useQuery(
    undefined,
    { enabled: isAuthenticated && !!teacherInfo }
  );

  const registerTeacherMutation = trpc.teachers.register.useMutation();

  const handleRegisterTeacher = async () => {
    if (!teacherName.trim()) {
      toast.error("الرجاء إدخال اسم المدرس");
      return;
    }

    setIsSubmitting(true);
    try {
      await registerTeacherMutation.mutateAsync({
        name: teacherName,
        bio: teacherBio || undefined,
      });
      toast.success("تم التسجيل كمدرس بنجاح!");
      setShowRegisterDialog(false);
      setTeacherName("");
      setTeacherBio("");
      window.location.reload();
    } catch (error: any) {
      toast.error(error.message || "حدث خطأ في التسجيل");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin w-8 h-8" />
      </div>
    );
  }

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

  if (!teacherInfo) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white border-b sticky top-0 z-50">
          <div className="container mx-auto px-4 py-4 flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setLocation("/")}
            >
              <ArrowRight className="w-5 h-5" />
            </Button>
            <h1 className="text-2xl font-bold">لوحة تحكم المدرسين</h1>
          </div>
        </header>

        <section className="container mx-auto px-4 py-12">
          <Card className="max-w-md mx-auto">
            <CardHeader className="text-center">
              <CardTitle>تسجيل كمدرس</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 mb-6 text-center">
                قم بتسجيل نفسك كمدرس لتتمكن من إضافة ونشر الدروس
              </p>
              <Button
                onClick={() => setShowRegisterDialog(true)}
                className="w-full"
              >
                <Plus className="w-4 h-4 mr-2" />
                تسجيل كمدرس
              </Button>
            </CardContent>
          </Card>
        </section>

        <Dialog open={showRegisterDialog} onOpenChange={setShowRegisterDialog}>
          <DialogContent className="text-right">
            <DialogHeader className="text-right">
              <DialogTitle>تسجيل كمدرس</DialogTitle>
              <DialogDescription>
                أدخل معلوماتك الأساسية كمدرس
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                placeholder="اسم المدرس"
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                disabled={isSubmitting}
                className="text-right"
              />
              <Textarea
                placeholder="نبذة عن المدرس (اختياري)"
                value={teacherBio}
                onChange={(e) => setTeacherBio(e.target.value)}
                disabled={isSubmitting}
                className="text-right"
              />
              <Button
                onClick={handleRegisterTeacher}
                disabled={isSubmitting}
                className="w-full"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    جاري التسجيل...
                  </>
                ) : (
                  "تسجيل"
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLocation("/")}
          >
            <ArrowRight className="w-5 h-5" />
          </Button>
          <BarChart3 className="w-6 h-6 text-blue-600" />
          <h1 className="text-2xl font-bold">لوحة التحكم</h1>
        </div>
      </header>

      {/* Dashboard Content */}
      <section className="container mx-auto px-4 py-8">
        {/* Welcome Card */}
        <Card className="mb-8 bg-blue-50 border-blue-200">
          <CardHeader>
            <CardTitle className="text-right">مرحباً، {teacherInfo.name}</CardTitle>
          </CardHeader>
          <CardContent className="text-right">
            <p className="text-gray-700">{teacherInfo.bio || "مدرس متخصص"}</p>
          </CardContent>
        </Card>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-right text-sm text-gray-600">
                إجمالي المبيعات
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-right">
                {(salesStats as any)?.totalSales || 0}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-right text-sm text-gray-600">
                إجمالي الإيرادات
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-right">
                {(salesStats as any)?.totalRevenue || 0} ريال
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-right text-sm text-gray-600">
                عدد الدروس
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-right">
                {(salesStats as any)?.totalLessons || 0}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-right">الإجراءات</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button className="w-full justify-end" variant="outline">
              <Plus className="w-4 h-4 mr-2" />
              إضافة درس جديد
            </Button>
            <Button className="w-full justify-end" variant="outline">
              إدارة الدروس
            </Button>
            <Button className="w-full justify-end" variant="outline">
              عرض الأكواد
            </Button>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
