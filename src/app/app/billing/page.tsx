import Link from "next/link";
import { CreditCard, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function BillingPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Billing
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Subscription and payment management.
        </p>
      </div>

      <Card className="max-w-xl">
        <CardHeader className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
              <CreditCard className="h-5 w-5" aria-hidden="true" />
            </div>
            <Badge variant="secondary">Not Yet Enabled</Badge>
          </div>
          <CardTitle className="pt-2">Billing will be available later</CardTitle>
          <CardDescription>
            Paid plans, payment processing, and invoice history are not enabled
            in this MVP. All core course generation and learning features are
            available without a subscription.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline">
            <Link href="/app">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Return to Dashboard
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
