import { useLocation, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, ArrowRight } from "lucide-react";

export default function GradePage() {
  const [match, params] = useRoute("/teacher/:teacherId/grade/:gradeId");
  const [, setLocation] = useLocation();
  const teacherId = params?.teacherId ? parseInt(params.teacherId) : null;
  const gradeId = params?.gradeId ? parseInt(params.gradeId) : null;

  const { data: lessons, isLoading } = trpc.grades.lessons.useQuery(
    { teacherId: teacherId!, gradeId: gradeId! },
    { enabled: !!teacherId && !!gradeId }
  );

  if (!teacherId || !gradeId) {
    return <div>البيانات غير صحيحة</div>;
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
          <h1 className="text-2xl font-bold">الدروس المتاحة</h1>
        </div>
      </header>

      {/* Lessons Grid */}
      <section className="container mx-auto px-4 py-8">
        {isLoading ? (
          <div className="flex justify-center">
            <Loader2 className="animate-spin w-8 h-8" />
          </div>
        ) : lessons && lessons.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {lessons.map((lesson) => (
              <Card
                key={lesson.id}
                className="hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => setLocation(`/lesson/${lesson.id}`)}
              >
                <CardHeader>
                  <CardTitle className="text-right text-lg">
                    {lesson.title}
                  </CardTitle>
                  <CardDescription className="text-right">
                    {lesson.price} ريال
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 mb-4 text-right line-clamp-2">
                    {lesson.description || "درس متخصص"}
                  </p>
                  <Button className="w-full" variant="default">
                    عرض التفاصيل
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-600">لا توجد دروس متاحة</p>
          </div>
        )}
      </section>
    </div>
  );
}
