"use client";

import { CommandCenterShell } from "@/components/layout/CommandCenterShell";
import { AccessDeniedState } from "@/components/ui";
import { AssignmentForm } from "@/features/assignments/AssignmentForm";
import { useSession } from "@/lib/auth/session";
import { assignmentRepository } from "@/lib/mock/assignments";
import { hasEffectivePermission } from "@/lib/permissions/effective-permissions";
import type { AssignmentView } from "@/types";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function EditAssignmentPage() {
  const params = useParams();
  const assignmentId = typeof params?.assignmentId === "string" ? params.assignmentId : "";
  const { user } = useSession();

  const [assignment, setAssignment] = useState<AssignmentView | null | undefined>(undefined);
  const [accessError, setAccessError] = useState<string | null>(null);

  useEffect(() => {
    if (!assignmentId) return;
    if (!user) {
      setAssignment(undefined);
      return;
    }

    if (!hasEffectivePermission(user, "assignment.manage")) {
      setAccessError(
        `Role "${user.role}" lacks "assignment.manage" permission required to edit or reassign.`,
      );
      setAssignment(null);
      return;
    }

    try {
      const found = assignmentRepository.getAssignmentById(user, assignmentId);
      setAssignment(found || null);
      setAccessError(null);
    } catch (err) {
      setAccessError(err instanceof Error ? err.message : "Unauthorized access.");
      setAssignment(null);
    }
  }, [assignmentId, user]);

  if (user && accessError) {
    return (
      <CommandCenterShell>
        <div className="p-[32px] max-w-[1100px]">
          <AccessDeniedState title="Edit Assignment Restricted" description={accessError} />
        </div>
      </CommandCenterShell>
    );
  }

  if (assignment === undefined) {
    return (
      <CommandCenterShell>
        <div className="p-[32px] text-sm text-[#5B616B]">Loading assignment...</div>
      </CommandCenterShell>
    );
  }

  if (assignment === null) {
    return (
      <CommandCenterShell>
        <div className="p-[32px] max-w-[820px]">
          <div className="bg-white border border-[#DDD8CF] rounded-[12px] p-8 text-center space-y-4">
            <h2 className="text-xl font-bold text-[#0B0C0E]">Assignment Not Found</h2>
            <p className="text-sm text-[#5B616B]">
              Operational assignment &ldquo;{assignmentId}&rdquo; could not be loaded.
            </p>
            <Link
              href="/assignments"
              className="inline-flex items-center px-4 py-2 bg-[#0B0C0E] text-white text-xs font-semibold rounded-[8px]"
            >
              Return to Assignments List
            </Link>
          </div>
        </div>
      </CommandCenterShell>
    );
  }

  return (
    <CommandCenterShell>
      <AssignmentForm mode="edit" initialAssignment={assignment} />
    </CommandCenterShell>
  );
}
