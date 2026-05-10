"use client";

import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { OcrModelSelector } from "@/components/ocr-model-selector";
import { Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserProfile } from "@/components/auth/user-profile";

export function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/datasets/intelligence" className="font-semibold text-lg">
            Cognitive Canvas
          </Link>
          <nav className="flex items-center gap-4 text-sm text-muted-foreground">
            <Link href="/datasets/intelligence" className="hover:text-foreground transition-colors">
              Datasets
            </Link>
          </nav>
        </div>
        <nav className="flex items-center gap-4">
          <UserProfile />
          <OcrModelSelector />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
