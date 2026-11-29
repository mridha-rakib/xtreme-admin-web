"use client";

import { CommandCenterShell } from "@/components/layout/CommandCenterShell";
import { CountryForm } from "@/features/geography/CountryForm";
import React from "react";

export default function CreateCountryPage() {
  return (
    <CommandCenterShell>
      <div
        className="p-8 max-w-[1280px] w-full"
        data-node-id="95:4758"
        data-name="CC-GEO-02__Create_Country"
      >
        <CountryForm isEdit={false} />
      </div>
    </CommandCenterShell>
  );
}
