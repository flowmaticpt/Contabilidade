import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export default async function Home() {
  const empresa = await prisma.empresa.findFirst();
  if (!empresa) redirect("/configurar");
  redirect("/dashboard");
}
