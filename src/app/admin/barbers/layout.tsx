import type { ReactNode } from "react";
import { AdminFeedback } from "../AdminForm";

export default function BarbersLayout({ children }: { children: ReactNode }) {
  return <AdminFeedback>{children}</AdminFeedback>;
}
