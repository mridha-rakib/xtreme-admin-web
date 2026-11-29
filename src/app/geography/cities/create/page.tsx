"use client";

import { CommandCenterShell } from "@/components/layout/CommandCenterShell";
import { CityForm } from "@/features/geography/CityForm";
import React from "react";

export default function CreateCityPage() {
  return (
    <CommandCenterShell>
      <div
        className="p-8 max-w-[1280px] w-full"
        data-node-id="95:4828"
        data-name="CC-GEO-03__Create_City"
      >
        <CityForm isEdit={false} />
      </div>
    </CommandCenterShell>
  );
}
