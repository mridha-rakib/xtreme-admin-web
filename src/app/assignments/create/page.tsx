"use client";

import { CommandCenterShell } from "@/components/layout/CommandCenterShell";
import { AccessDeniedState } from "@/components/ui";
import { AssignmentForm } from "@/features/assignments/AssignmentForm";
import { useSession } from "@/lib/auth/session";
import { hasEffectivePermission } from "@/lib/permissions/effective-permissions";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function CreateAssignmentContent() {
  const { user } = useSession();
  const searchParams = useSearchParams();
  const bookingIdParam = searchParams.get("bookingId") || undefined;

  const canCreate = user ? hasEffectivePermission(user, "assignment.create") : false;

  if (user && !canCreate) {
    return (
      <div className="p-[32px] max-w-[1100px]">
        <AccessDeniedState
          title="Assignment Creation Restricted"
          description={`Role "${user.role}" does not hold "assignment.create" permission.`}
        />
      </div>
    );
  }

  return <AssignmentForm mode="create" initialBookingId={bookingIdParam} />;
}

export default function CreateAssignmentPage() {
  return (
    <CommandCenterShell>
      <Suspense fallback={<div className="p-[32px] text-sm text-[#5B616B]">Loading form...</div>}>
        <CreateAssignmentContent />
      </Suspense>
    </CommandCenterShell>
  );
}
