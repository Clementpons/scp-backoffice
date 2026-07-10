"use client";

import { useState } from "react";
import { useGetToday } from "@/features/dashboard/api/use-get-today";
import { useCurrent } from "@/features/auth/api/use-current";
import { PaymentDialog } from "@/features/reservations/components/payment-dialog";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  LoaderIcon,
  MountainIcon2,
  AirplaneIcon,
  CalendarIcon,
  PhoneIcon,
  WeightIcon2,
  RulerIcon2,
  VideoIcon,
  UsersIcon,
  ExternalLinkIcon,
  EuroSignIcon,
  FileTextIcon,
} from "@/lib/icons";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { useRouter } from "next/navigation";

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function getStageLastDay(startDate: string | Date, duration: number): Date {
  const start = new Date(startDate);
  const last = new Date(start);
  last.setDate(start.getDate() + duration - 1);
  return last;
}

function PaymentBadge({
  isFullyPaid,
  remainingAmount,
  effectiveRemainingAmount,
}: {
  isFullyPaid: boolean;
  remainingAmount: number | null;
  effectiveRemainingAmount: number | null;
}) {
  if (isFullyPaid) {
    return (
      <Badge className="bg-green-100 text-green-800 hover:bg-green-100 border-green-200 shrink-0">
        Soldé
      </Badge>
    );
  }
  const balance = effectiveRemainingAmount ?? remainingAmount ?? 0;
  if (balance > 0) {
    return (
      <Badge className="bg-orange-100 text-orange-800 hover:bg-orange-100 border-orange-200 shrink-0">
        {formatCurrency(balance)} dû
      </Badge>
    );
  }
  return (
    <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100 border-blue-200 shrink-0">
      Acompte payé
    </Badge>
  );
}

function Initials({ firstName, lastName }: { firstName: string; lastName: string }) {
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  return (
    <div className="h-10 w-10 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-semibold text-sm shrink-0">
      {initials}
    </div>
  );
}

type Moniteur = { id: string; name: string };

type Stage = {
  id: string;
  type: string;
  startDate: string | Date;
  duration: number;
  places: number;
  bookingsCount: number;
  moniteurs: Moniteur[];
  participants: Array<{
    bookingId: string;
    orderItemId: string | null;
    firstName: string;
    lastName: string;
    phone: string;
    weight: number | null;
    height: number | null;
    bookingType: string;
    isFullyPaid: boolean;
    remainingAmount: number | null;
    effectiveRemainingAmount: number | null;
  }>;
};

type Bapteme = {
  id: string;
  date: string | Date;
  duration: number;
  places: number;
  bookingsCount: number;
  categories: string[];
  moniteurs: Moniteur[];
  participants: Array<{
    bookingId: string;
    orderItemId: string | null;
    firstName: string;
    lastName: string;
    phone: string;
    weight: number | null;
    height: number | null;
    category: string;
    hasVideo: boolean;
    isFullyPaid: boolean;
    remainingAmount: number | null;
    effectiveRemainingAmount: number | null;
  }>;
};

function MoniteursList({ moniteurs }: { moniteurs: Moniteur[] }) {
  if (moniteurs.length === 0) return null;
  return (
    <div className="flex items-center gap-1.5 flex-wrap mt-1">
      {moniteurs.map((m) => (
        <span key={m.id} className="text-xs text-muted-foreground/80 bg-white/60 rounded px-1.5 py-0.5 border border-white/40">
          {m.name}
        </span>
      ))}
    </div>
  );
}

function StageCard({
  stage,
  today,
  router,
  isAdmin,
  currentUserId,
  onPayment,
}: {
  stage: Stage;
  today: Date;
  router: ReturnType<typeof useRouter>;
  isAdmin: boolean;
  currentUserId?: string;
  onPayment: (orderItemId: string, remainingAmount: number) => void;
}) {
  const lastDay = getStageLastDay(stage.startDate, stage.duration);
  const isLastDay = isSameDay(today, lastDay);
  const isAssigned = currentUserId
    ? stage.moniteurs.some((m) => m.id === currentUserId)
    : true;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3 bg-blue-50 border-b border-blue-100">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <MountainIcon2 className="h-4 w-4 text-blue-600 shrink-0" />
              <CardTitle className="text-base text-blue-900">
                Stage {stage.type}
              </CardTitle>
              <span className="text-xs text-blue-600">
                · {stage.duration} jour{stage.duration !== 1 ? "s" : ""}
              </span>
              {isAdmin && !isAssigned && (
                <Badge className="bg-slate-200 text-slate-600 hover:bg-slate-200 border-slate-300 text-xs">
                  Vous n&apos;êtes pas assigné à ce stage
                </Badge>
              )}
            </div>
            {isAdmin && <MoniteursList moniteurs={stage.moniteurs} />}
          </div>
          <Badge variant="secondary" className="flex items-center gap-1 shrink-0 mt-0.5">
            <UsersIcon className="h-3 w-3" />
            {stage.bookingsCount}/{stage.places}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {stage.participants.length === 0 ? (
          <p className="px-6 py-4 text-sm text-muted-foreground italic">
            Aucun participant inscrit.
          </p>
        ) : (
          <div className="divide-y">
            {stage.participants.map((p) => {
              const balance = p.effectiveRemainingAmount ?? p.remainingAmount ?? 0;
              const hasDue = !p.isFullyPaid && balance > 0;
              return (
                <div key={p.bookingId} className="px-4 py-3.5 space-y-3">
                  <div className="flex items-start gap-3">
                    <Initials firstName={p.firstName} lastName={p.lastName} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-base leading-tight truncate">
                          {p.firstName} {p.lastName}
                        </p>
                        <PaymentBadge
                          isFullyPaid={p.isFullyPaid}
                          remainingAmount={p.remainingAmount}
                          effectiveRemainingAmount={p.effectiveRemainingAmount}
                        />
                      </div>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        {p.weight != null && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <WeightIcon2 className="h-3 w-3" />{p.weight} kg
                          </span>
                        )}
                        {p.height != null && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <RulerIcon2 className="h-3 w-3" />{p.height} cm
                          </span>
                        )}
                        <span className="text-xs text-muted-foreground/50">·</span>
                        <span className="text-xs text-muted-foreground">{p.bookingType}</span>
                      </div>
                      {p.phone && (
                        <a
                          href={`tel:${p.phone}`}
                          className="flex items-center gap-1.5 mt-1.5 text-xs text-blue-600 hover:underline"
                        >
                          <PhoneIcon className="h-3 w-3" />{p.phone}
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => router.push(`/dashboard/reservations/${p.bookingId}`)}
                      className="gap-1.5"
                    >
                      <ExternalLinkIcon className="h-3.5 w-3.5" />
                      Voir le détail
                    </Button>
                    {hasDue && p.orderItemId && (
                      <Button
                        size="sm"
                        className="gap-1.5 bg-zinc-900 hover:bg-zinc-800 text-white"
                        onClick={() => onPayment(p.orderItemId!, balance)}
                      >
                        <EuroSignIcon className="h-3.5 w-3.5" />
                        Enregistrer un paiement / une réduction
                      </Button>
                    )}
                    {isLastDay && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1.5 border-violet-300 text-violet-700 hover:bg-violet-50"
                        disabled
                      >
                        <FileTextIcon className="h-3.5 w-3.5" />
                        Questionnaire de fin de stage
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function BaptemeCard({
  bapteme,
  router,
  isAdmin,
  currentUserId,
  onPayment,
}: {
  bapteme: Bapteme;
  router: ReturnType<typeof useRouter>;
  isAdmin: boolean;
  currentUserId?: string;
  onPayment: (orderItemId: string, remainingAmount: number) => void;
}) {
  const isAssigned = currentUserId
    ? bapteme.moniteurs.some((m) => m.id === currentUserId)
    : true;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3 bg-sky-50 border-b border-sky-100">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <AirplaneIcon className="h-4 w-4 text-sky-600 shrink-0" />
              <CardTitle className="text-base text-sky-900">
                Baptême {format(new Date(bapteme.date), "HH:mm", { locale: fr })}
              </CardTitle>
              <span className="text-xs text-sky-600">· {bapteme.duration} min</span>
              {isAdmin && !isAssigned && (
                <Badge className="bg-slate-200 text-slate-600 hover:bg-slate-200 border-slate-300 text-xs">
                  Vous n&apos;êtes pas assigné à ce baptême
                </Badge>
              )}
            </div>
            {isAdmin && <MoniteursList moniteurs={bapteme.moniteurs} />}
          </div>
          <Badge variant="secondary" className="flex items-center gap-1 shrink-0 mt-0.5">
            <UsersIcon className="h-3 w-3" />
            {bapteme.bookingsCount}/{bapteme.places}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {bapteme.participants.length === 0 ? (
          <p className="px-6 py-4 text-sm text-muted-foreground italic">
            Aucun participant inscrit.
          </p>
        ) : (
          <div className="divide-y">
            {bapteme.participants.map((p) => {
              const balance = p.effectiveRemainingAmount ?? p.remainingAmount ?? 0;
              const hasDue = !p.isFullyPaid && balance > 0;
              return (
                <div key={p.bookingId} className="px-4 py-3.5 space-y-3">
                  <div className="flex items-start gap-3">
                    <Initials firstName={p.firstName} lastName={p.lastName} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-base leading-tight truncate">
                          {p.firstName} {p.lastName}
                        </p>
                        <PaymentBadge
                          isFullyPaid={p.isFullyPaid}
                          remainingAmount={p.remainingAmount}
                          effectiveRemainingAmount={p.effectiveRemainingAmount}
                        />
                      </div>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        {p.weight != null && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <WeightIcon2 className="h-3 w-3" />{p.weight} kg
                          </span>
                        )}
                        {p.height != null && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <RulerIcon2 className="h-3 w-3" />{p.height} cm
                          </span>
                        )}
                        <span className="text-xs text-muted-foreground/50">·</span>
                        <span className="text-xs text-muted-foreground">{p.category}</span>
                        {p.hasVideo && (
                          <>
                            <span className="text-xs text-muted-foreground/50">·</span>
                            <span className="flex items-center gap-1 text-xs text-violet-600">
                              <VideoIcon className="h-3 w-3" />Vidéo
                            </span>
                          </>
                        )}
                      </div>
                      {p.phone && (
                        <a
                          href={`tel:${p.phone}`}
                          className="flex items-center gap-1.5 mt-1.5 text-xs text-blue-600 hover:underline"
                        >
                          <PhoneIcon className="h-3 w-3" />{p.phone}
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => router.push(`/dashboard/reservations/${p.bookingId}`)}
                      className="gap-1.5"
                    >
                      <ExternalLinkIcon className="h-3.5 w-3.5" />
                      Voir le détail
                    </Button>
                    {hasDue && p.orderItemId && (
                      <Button
                        size="sm"
                        className="gap-1.5 bg-zinc-900 hover:bg-zinc-800 text-white"
                        onClick={() => onPayment(p.orderItemId!, balance)}
                      >
                        <EuroSignIcon className="h-3.5 w-3.5" />
                        Enregistrer un paiement / une réduction
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function TodayPage() {
  const router = useRouter();
  const { data, isLoading, refetch } = useGetToday();
  const { data: currentUser } = useCurrent();
  const today = new Date();

  const [paymentTarget, setPaymentTarget] = useState<{
    orderItemId: string;
    remainingAmount: number;
  } | null>(null);

  const handlePayment = (orderItemId: string, remainingAmount: number) => {
    setPaymentTarget({ orderItemId, remainingAmount });
  };

  const isAdmin = currentUser?.role === "ADMIN";
  const currentUserId = currentUser?.id;

  const totalParticipants =
    (data?.stages?.reduce((s, st) => s + st.participants.length, 0) ?? 0) +
    (data?.baptemes?.reduce((s, b) => s + b.participants.length, 0) ?? 0);

  const dateLabel = data?.date
    ? format(new Date(data.date + "T12:00:00"), "EEEE d MMMM yyyy", { locale: fr })
    : format(new Date(), "EEEE d MMMM yyyy", { locale: fr });

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="flex items-center gap-2 text-muted-foreground">
          <LoaderIcon className="h-5 w-5 animate-spin" />
          <span>Chargement des activités du jour…</span>
        </div>
      </div>
    );
  }

  const hasNoActivities =
    !data || (data.stages.length === 0 && data.baptemes.length === 0);

  const sortActivities = <T extends { moniteurs: Moniteur[]; bookingsCount: number }>(
    list: T[]
  ): T[] => {
    if (!isAdmin || !currentUserId) return list;
    return [...list].sort((a, b) => {
      const aAssigned = a.moniteurs.some((m) => m.id === currentUserId) ? 0 : 1;
      const bAssigned = b.moniteurs.some((m) => m.id === currentUserId) ? 0 : 1;
      if (aAssigned !== bAssigned) return aAssigned - bAssigned;
      // même statut d'assignation → ceux avec réservations en premier
      const aHasBookings = a.bookingsCount > 0 ? 0 : 1;
      const bHasBookings = b.bookingsCount > 0 ? 0 : 1;
      return aHasBookings - bHasBookings;
    });
  };

  const stages = sortActivities((data?.stages ?? []) as Stage[]);
  const baptemes = sortActivities((data?.baptemes ?? []) as Bapteme[]);

  const showSeparator = isAdmin && !!currentUserId;

  const assignedStages = showSeparator
    ? stages.filter((s) => s.moniteurs.some((m) => m.id === currentUserId))
    : stages;
  const unassignedStages = showSeparator
    ? stages.filter((s) => !s.moniteurs.some((m) => m.id === currentUserId))
    : [];

  const assignedBaptemes = showSeparator
    ? baptemes.filter((b) => b.moniteurs.some((m) => m.id === currentUserId))
    : baptemes;
  const unassignedBaptemes = showSeparator
    ? baptemes.filter((b) => !b.moniteurs.some((m) => m.id === currentUserId))
    : [];

  const hasStageSeparator = showSeparator && assignedStages.length > 0 && unassignedStages.length > 0;
  const hasBaptSeparator = showSeparator && assignedBaptemes.length > 0 && unassignedBaptemes.length > 0;

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6">

      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight capitalize">
          Activités du jour
        </h2>
        <p className="text-sm text-muted-foreground mt-1 capitalize">
          {dateLabel} · {totalParticipants} participant{totalParticipants !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Empty state */}
      {hasNoActivities && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <CalendarIcon className="h-12 w-12 text-muted-foreground/40 mb-4" />
            <CardTitle className="text-lg mb-2">Aucune activité aujourd&apos;hui</CardTitle>
            <CardDescription>
              Pas de stage ni de baptême programmé pour aujourd&apos;hui.
            </CardDescription>
          </CardContent>
        </Card>
      )}

      {assignedStages.map((stage) => (
        <StageCard
          key={stage.id}
          stage={stage}
          today={today}
          router={router}
          isAdmin={isAdmin}
          currentUserId={currentUserId}
          onPayment={handlePayment}
        />
      ))}

      {hasStageSeparator && (
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-border" />
          <span className="text-xs text-muted-foreground shrink-0">Non assignés</span>
          <div className="flex-1 h-px bg-border" />
        </div>
      )}

      {unassignedStages.map((stage) => (
        <StageCard
          key={stage.id}
          stage={stage}
          today={today}
          router={router}
          isAdmin={isAdmin}
          currentUserId={currentUserId}
          onPayment={handlePayment}
        />
      ))}

      {assignedBaptemes.map((bapteme) => (
        <BaptemeCard
          key={bapteme.id}
          bapteme={bapteme}
          router={router}
          isAdmin={isAdmin}
          currentUserId={currentUserId}
          onPayment={handlePayment}
        />
      ))}

      {hasBaptSeparator && (
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-border" />
          <span className="text-xs text-muted-foreground shrink-0">Non assignés</span>
          <div className="flex-1 h-px bg-border" />
        </div>
      )}

      {unassignedBaptemes.map((bapteme) => (
        <BaptemeCard
          key={bapteme.id}
          bapteme={bapteme}
          router={router}
          isAdmin={isAdmin}
          currentUserId={currentUserId}
          onPayment={handlePayment}
        />
      ))}

      {paymentTarget && (
        <PaymentDialog
          open={!!paymentTarget}
          onOpenChange={(open) => { if (!open) setPaymentTarget(null); }}
          orderItemId={paymentTarget.orderItemId}
          remainingAmount={paymentTarget.remainingAmount}
          onSuccess={() => refetch()}
        />
      )}
    </div>
  );
}
