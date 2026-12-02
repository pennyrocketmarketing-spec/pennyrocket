"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Appointment, BillingEvent, CallRecord, Lead, Receptionist, Subscription, WebhookTest } from "@/lib/types";

export interface DashboardData {
  user: { id: string; name: string; email: string; role: "owner" | "customer" } | null;
  receptionists: { id: string; businessName: string; plan: string; kind: string; sample: boolean }[];
  active: Receptionist | null;
  calls: CallRecord[];
  leads: Lead[];
  appointments: Appointment[];
  webhookTests: WebhookTest[];
  billingEvents: BillingEvent[];
  subscriptions: Subscription[];
  needsSetup: boolean;
  stats: {
    totalCalls: number;
    leadsCaptured: number;
    appointmentsBooked: number;
    avgDuration: number;
    monthCalls: number;
    callLimit: number | null;
    planName: string;
  };
  system: {
    store: string;
    llm: boolean;
    tts: boolean;
    twilio: boolean;
    stripe: boolean;
    locked: boolean;
    supabaseConfigured: boolean;
    supabaseConnected: boolean;
    stripeBilling: { paymentLinksConfigured: boolean; webhookConfigured: boolean };
  };
}

interface WorkspaceValue {
  data: DashboardData | null;
  error: string;
  loading: boolean;
  reload: () => Promise<void>;
  setActiveId: (id: string) => void;
}

const WorkspaceContext = createContext<WorkspaceValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    const selected = window.localStorage.getItem("pr-receptionist") || "";
    const response = await fetch(`/api/dashboard${selected ? `?receptionistId=${encodeURIComponent(selected)}` : ""}`);
    if (response.status === 401) {
      window.location.href = `/sign-in?next=${encodeURIComponent(window.location.pathname)}`;
      return;
    }
    const json = (await response.json()) as DashboardData & { error?: string };
    if (!response.ok) {
      setError(json.error || "Could not load the dashboard.");
      setLoading(false);
      return;
    }
    setData(json);
    setError("");
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const setActiveId = useCallback((id: string) => {
    window.localStorage.setItem("pr-receptionist", id);
    void reload();
  }, [reload]);

  return <WorkspaceContext.Provider value={{ data, error, loading, reload, setActiveId }}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("Dashboard data is only available inside the dashboard.");
  return value;
}
