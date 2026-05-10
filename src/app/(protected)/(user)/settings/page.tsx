"use client";

import { useTheme } from "@/contexts/theme-provider";
import { Sun, Moon, Monitor, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const themes = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="max-w-2xl mx-auto py-10 px-6">
      <h1 className="text-2xl font-bold tracking-tight mb-6">Settings</h1>

      <Card className="rounded-xl border border-border">
        <CardHeader className="px-5 pt-5 pb-0">
          <CardTitle className="text-sm font-semibold">Appearance</CardTitle>
          <CardDescription className="text-sm">Choose how chatbox-engine looks on your device</CardDescription>
        </CardHeader>
        <CardContent className="p-5">
          <div className="flex gap-2">
            {themes.map(({ value, label, icon: Icon }) => (
              <Button
                key={value}
                variant={theme === value ? "default" : "outline"}
                className="flex-1 gap-2 rounded-lg h-9"
                onClick={() => setTheme(value)}
              >
                <Icon className="size-4" />
                {label}
                {theme === value && <Check className="size-4 ml-auto" />}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
