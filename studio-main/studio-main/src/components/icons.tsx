
import { ReceiptText } from "lucide-react";
import type { SVGProps } from "react";

// This file is kept for consistency but can be expanded.
// For now, it's just re-exporting the logo icon.
export const Icons = {
  logo: (props: SVGProps<SVGSVGElement>) => (
    <ReceiptText {...props} />
  ),
};
