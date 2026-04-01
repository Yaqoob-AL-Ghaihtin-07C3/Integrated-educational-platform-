import { useLocation, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ArrowRight } from "lucide-react";

export default function SubjectPage() {
  const [match, params] = useRoute("/subject/:id");
  const [, setLocation] = useLocation();
  const subjectId = params?.id ? parseInt(params.id) : null;

  const { data: teachers, isLoading } = trpc.teachers.bySubject.useQuery(
    { subjectId: subjectId! },
    { enabled: !!subjectId }
  );

  if (!subjectId) {
    return <div>المادة غير موجودة</div>;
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
          <h1 className="text-2xl font-bold">المدرسين</h1>
        </div>
      </header>

      {/* Teachers Grid */}
      <section className="container mx-auto px-4 py-8">
        {isLoading ? (
          <div className="flex justify-center">
            <Loader2 className="animate-spin w-8 h-8" />
          </div>
        ) : teachers && teachers.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {teachers.map((item) => (
              <Card
                key={item.teachers.id}
                className="hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() =>
                  setLocation(
                    `/teacher/${item.teachers.id}/subject/${subjectId}`
                  )
                }
              >
                <CardHeader>
                  <CardTitle className="text-right">
                    {item.teachers.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 mb-4 text-right">
                    {item.teachers.bio || "مدرس متخصص"}
                  </p>
                  <Button className="w-full" variant="default">
                    عرض الدروس
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-600">لا توجد مدرسين متاحين حالياً</p>
          </div>
        )}
      </section>
    </div>
  );
}
