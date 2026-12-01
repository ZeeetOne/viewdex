import { Badge } from "@/components/ui/badge";
import { Crown } from "lucide-react";

export function PremiumBadge({ className }: { className?: string }) {
  return (
    <Badge className={className}>
      <Crown className="mr-1 h-3 w-3" />
      Premium
    </Badge>
  );
}
