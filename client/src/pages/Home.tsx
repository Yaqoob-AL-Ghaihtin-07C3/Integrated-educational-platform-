import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, BookOpen } from "lucide-react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { getLoginUrl } from "@/const";

export default function Home() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const { data: subjects, isLoading } = trpc.subjects.list.useQuery();

  const subjectIcons: Record<string, string> = {
    "رياضيات": "📐",
    "إنجليزي": "🌍",
    "فيزياء": "⚛️",
    "كيمياء": "🧪",
    "أحياء": "🔬",
    "عربي": "📖",
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin w-8 h-8" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* Header */}
      <header className="border-b bg-white sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <BookOpen className="w-8 h-8 text-blue-600" />
            <h1 className="text-2xl font-bold text-blue-600">منصة الدروس التعليمية</h1>
          </div>
          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <div className="flex items-center gap-4">
                <span className="text-sm text-gray-600">{user?.name}</span>
                <Button
                  variant="outline"
                  onClick={() => setLocation("/my-lessons")}
                  className="text-right"
                >
                  دروسي
                </Button>
              </div>
            ) : (
              <Button asChild>
                <a href={getLoginUrl()}>تسجيل الدخول</a>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-12 text-center">
        <h2 className="text-4xl font-bold mb-4 text-gray-900">اختر المادة الدراسية</h2>
        <p className="text-lg text-gray-600 mb-8">
          اختر المادة التي تريد تعلمها واكتشف أفضل المدرسين والدروس المتاحة
        </p>
      </section>

      {/* Subjects Grid */}
      <section className="container mx-auto px-4 pb-12">
        {isLoading ? (
          <div className="flex justify-center">
            <Loader2 className="animate-spin w-8 h-8" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {subjects?.map((subject) => (
              <Card
                key={subject.id}
                className="hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => setLocation(`/subject/${subject.id}`)}
              >
                <CardHeader>
                  <div className="text-4xl mb-2">
                    {subjectIcons[subject.name] || "📚"}
                  </div>
                  <CardTitle className="text-right">{subject.name}</CardTitle>
                  <CardDescription className="text-right">
                    {subject.description || "اكتشف دروس هذه المادة"}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button className="w-full" variant="default">
                    اختر المادة
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="bg-gray-50 border-t mt-12">
        <div className="container mx-auto px-4 py-8 text-center text-gray-600">
          <p>© 2024 منصة الدروس التعليمية. جميع الحقوق محفوظة.</p>
        </div>
      </footer>
    </div>
  );
}
