import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import SubjectPage from "./pages/SubjectPage";
import TeacherPage from "./pages/TeacherPage";
import GradePage from "./pages/GradePage";
import LessonPage from "./pages/LessonPage";
import MyLessons from "./pages/MyLessons";
import ViewLesson from "./pages/ViewLesson";
import TeacherDashboard from "./pages/TeacherDashboard";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/subject/:id" component={SubjectPage} />
      <Route path="/teacher/:teacherId/subject/:subjectId" component={TeacherPage} />
      <Route path="/teacher/:teacherId/grade/:gradeId" component={GradePage} />
      <Route path="/lesson/:id" component={LessonPage} />
      <Route path="/my-lessons" component={MyLessons} />
      <Route path="/my-lessons/:id" component={ViewLesson} />
      <Route path="/teacher-dashboard" component={TeacherDashboard} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
