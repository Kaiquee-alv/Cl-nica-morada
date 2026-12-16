import { lazy, Suspense } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/Layout";
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const Patients = lazy(() => import("@/pages/Patients"));
const PatientDetail = lazy(() => import("@/pages/PatientDetail"));
const PatientForm = lazy(() => import("@/pages/PatientForm"));
const Appointments = lazy(() => import("@/pages/Appointments"));
const AppointmentForm = lazy(() => import("@/pages/AppointmentForm"));
const Records = lazy(() => import("@/pages/Records"));
const RecordDetail = lazy(() => import("@/pages/RecordDetail"));
const RecordForm = lazy(() => import("@/pages/RecordForm"));
const Payments = lazy(() => import("@/pages/Payments"));
const PaymentForm = lazy(() => import("@/pages/PaymentForm"));
const NotFound = lazy(() => import("@/pages/not-found"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000,
      retry: 1,
    },
  },
});

function Router() {
  return (
    <Layout>
      <Suspense fallback={<div className="p-8 text-center text-muted-foreground" role="status">Carregando página…</div>}>
      <Switch>
        <Route path="/" component={Dashboard} />

        <Route path="/patients/new" component={() => <PatientForm />} />
        <Route path="/patients/:id/edit">
          {(params) => <PatientForm id={params.id} />}
        </Route>
        <Route path="/patients/:id">
          {(params) => <PatientDetail id={params.id} />}
        </Route>
        <Route path="/patients" component={Patients} />

        <Route path="/appointments/new" component={() => <AppointmentForm />} />
        <Route path="/appointments/:id/edit">
          {(params) => <AppointmentForm id={params.id} />}
        </Route>
        <Route path="/appointments" component={Appointments} />

        <Route path="/records/new" component={() => <RecordForm />} />
        <Route path="/records/:id/edit">
          {(params) => <RecordForm id={params.id} />}
        </Route>
        <Route path="/records/:id">
          {(params) => <RecordDetail id={params.id} />}
        </Route>
        <Route path="/records" component={Records} />

        <Route path="/payments/new" component={() => <PaymentForm />} />
        <Route path="/payments/:id/edit">
          {(params) => <PaymentForm id={params.id} />}
        </Route>
        <Route path="/payments" component={Payments} />

        <Route component={NotFound} />
      </Switch>
      </Suspense>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
