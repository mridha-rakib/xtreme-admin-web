"use client";

import { CommandCenterShell } from "@/components/layout/CommandCenterShell";
import { DestinationForm } from "@/features/geography/DestinationForm";
import React from "react";

export default function CreateDestinationPage() {
  return (
    <CommandCenterShell>
      <div
        className="p-8 max-w-[1280px] w-full"
        data-node-id="95:4898"
        data-name="CC-GEO-04__Create_Destination"
      >
        <DestinationForm isEdit={false} />
      </div>
    </CommandCenterShell>
  );
}
