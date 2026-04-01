import { useLocation, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ArrowRight } from "lucide-react";

export default function TeacherPage() {
  const [match, params] = useRoute("/teacher/:teacherId/subject/:subjectId");
  const [, setLocation] = useLocation();
  const teacherId = params?.teacherId ? parseInt(params.teacherId) : null;
  const subjectId = params?.subjectId ? parseInt(params.subjectId) : null;

  const { data: grades, isLoading } = trpc.teachers.grades.useQuery(
    { teacherId: teacherId!, subjectId: subjectId! },
    { enabled: !!teacherId && !!subjectId }
  );

  if (!teacherId || !subjectId) {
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
            onClick={() => setLocation(`/subject/${subjectId}`)}
          >
            <ArrowRight className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-bold">الصفوف الدراسية</h1>
        </div>
      </header>

      {/* Grades Grid */}
      <section className="container mx-auto px-4 py-8">
        {isLoading ? (
          <div className="flex justify-center">
            <Loader2 className="animate-spin w-8 h-8" />
          </div>
        ) : grades && grades.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {grades.map((item) => (
              <Card
                key={item.grades.id}
                className="hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() =>
                  setLocation(
                    `/teacher/${teacherId}/grade/${item.grades.id}`
                  )
                }
              >
                <CardHeader>
                  <CardTitle className="text-right">
                    {item.grades.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Button className="w-full" variant="default">
                    عرض الدروس
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-600">لا توجد صفوف متاحة</p>
          </div>
        )}
      </section>
    </div>
  );
}
