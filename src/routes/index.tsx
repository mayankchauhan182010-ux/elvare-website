import { createFileRoute } from "@tanstack/react-router";
import { Maison } from "@/components/maison";

export const Route = createFileRoute("/")({
  component: Maison,
});
