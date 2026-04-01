import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, BookOpen, ArrowRight } from "lucide-react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { getLoginUrl } from "@/const";

export default function MyLessons() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const { data: lessons, isLoading } = trpc.lessons.studentLessons.useQuery(
    undefined,
    { enabled: isAuthenticated }
  );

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
          <BookOpen className="w-6 h-6 text-blue-600" />
          <h1 className="text-2xl font-bold">دروسي</h1>
        </div>
      </header>

      {/* My Lessons Grid */}
      <section className="container mx-auto px-4 py-8">
        {isLoading ? (
          <div className="flex justify-center">
            <Loader2 className="animate-spin w-8 h-8" />
          </div>
        ) : lessons && lessons.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {lessons.map((item) => (
              <Card
                key={item.subscriptions.id}
                className="hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => setLocation(`/my-lessons/${item.lessons?.id}`)}
              >
                <CardHeader>
                  <CardTitle className="text-right text-lg">
                    {item.lessons?.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-right">
                    <p className="text-sm text-gray-600 mb-2">
                      المادة: <span className="font-semibold">{item.subjects?.name}</span>
                    </p>
                    <p className="text-sm text-gray-600 mb-2">
                      المدرس: <span className="font-semibold">{item.teachers?.name}</span>
                    </p>
                    <p className="text-sm text-gray-600">
                      السعر: <span className="font-semibold">{item.subscriptions.price} ريال</span>
                    </p>
                  </div>
                  <Button className="w-full" variant="default">
                    عرض الدرس
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <BookOpen className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600 mb-4">لم تشترك في أي دروس حتى الآن</p>
            <Button onClick={() => setLocation("/")} variant="default">
              استكشف الدروس
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
