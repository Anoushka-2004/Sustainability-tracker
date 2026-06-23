import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md border border-graphite-4 rounded-3xl shadow-sm">
        <CardContent className="pt-8 pb-8 px-6 text-center">
          <AlertCircle className="h-10 w-10 text-bain-red mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-ink">Page not found</h1>
          <p className="mt-3 text-sm text-graphite-2">
            The page you're looking for doesn't exist.
          </p>
          <Link href="/">
            <Button className="mt-6 rounded-xl min-h-[44px]">Back to logging</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
