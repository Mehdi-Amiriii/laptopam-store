"use client";

import { use } from "react";
import { LaptopEditor } from "@/components/admin/LaptopEditor";

export default function EditLaptopPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <LaptopEditor id={Number(id)} />;
}
