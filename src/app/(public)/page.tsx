"use client";

import Link from "next/link";
import { Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/auth-context";

function PublicHeader() {
  const { isAuthenticated } = useAuth();

  return (
    <header className="sticky top-0 z-50 w-full">
      <div className="container flex h-16 items-center justify-between">
        <Link href="/" className="font-semibold text-lg">
          Cognitive Canvas
        </Link>
        <div className="flex items-center gap-4">
          {isAuthenticated ? (
            <Link href="/dashboard">
              <Button size="sm" className="bg-primary-brand hover:bg-primary-container text-white rounded-full px-5 h-9">
                Go to Dashboard
              </Button>
            </Link>
          ) : (
            <>
              <Link href="/login">
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-sm"
                >
                  Login
                </Button>
              </Link>
              <Link href="/login?returnUrl=/dashboard">
                <Button size="sm" className="bg-primary-brand hover:bg-primary-container text-white rounded-full px-5 h-9">
                  Get Started
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default function LandingPage() {
  return (
    <div className="flex-1 bg-surface text-on-surface font-sans">
      <PublicHeader />
      <main className="px-6 sm:px-8 pb-20 max-w-7xl mx-auto pt-8 lg:pt-12">
        {/* Hero Section - Centered */}
        <section className="min-h-[60vh] lg:min-h-[70vh] flex flex-col items-center justify-center text-center py-12 lg:py-20">
          <div className="flex flex-col items-center gap-5 lg:gap-6 max-w-4xl mx-auto">
            <Badge variant="secondary" className="w-fit bg-secondary-fixed text-on-secondary-fixed rounded-full px-3 py-1 text-[10px] font-bold tracking-wider uppercase">
              <Zap className="size-3 mr-1 inline" fill="currentColor" />
              Next-Gen Intelligence
            </Badge>

            <h1 className="text-4xl sm:text-5xl lg:text-7xl font-bold tracking-tight leading-[1.1]">
              The future of{" "}
              <span className="text-primary-brand">Document Reasoning.</span>
            </h1>

            <p className="text-base lg:text-lg text-muted-foreground max-w-2xl leading-relaxed">
              Move beyond simple OCR. Cognitive Canvas leverages{" "}
              <span className="text-primary-brand font-semibold">VLLM OCR</span>{" "}
              and{" "}
              <span className="text-secondary-brand font-semibold">Auto GenQA</span>
              {" "}to transform static documents into interactive, searchable knowledge graphs.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-3 lg:gap-4 mt-2">
              <Button size="lg" variant="secondary" className="bg-surface-container-low hover:bg-surface-variant rounded-full px-6 lg:px-8 h-12 text-base font-semibold w-full sm:w-auto">
                Watch Demo
              </Button>
            </div>
          </div>
        </section>

        {/* Visual Divider */}
        <div className="h-px bg-gradient-to-r from-transparent via-foreground/10 to-transparent my-8 lg:my-12" />

        {/* Features Container - Parallel Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 py-8 lg:py-12">
          {/* VLLM OCR Section */}
          <section className="relative overflow-hidden rounded-[2rem] border border-white/5 bg-[#0f111a] p-8 lg:p-10 flex flex-col items-center text-center">
            <div className="relative z-10 w-full flex flex-col items-center">
              {/* Background glow */}
              <div className="absolute -top-20 left-1/2 -translate-x-1/2 size-64 bg-indigo-500/10 rounded-full blur-[80px]" />

              {/* Logo & Badge */}
              <div className="flex flex-col items-center gap-4 mb-8">
                <div className="flex items-center gap-3">
                  <div className="size-12 rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-400 flex items-center justify-center shadow-lg shadow-indigo-500/30">
                    <svg width="22" height="22" viewBox="0 0 20 20" fill="none">
                      <rect x="2" y="4" width="7" height="5" rx="1.5" fill="rgba(255,255,255,0.9)"/>
                      <rect x="11" y="4" width="7" height="5" rx="1.5" fill="rgba(165,180,252,0.7)"/>
                      <rect x="2" y="11" width="16" height="2" rx="1" fill="rgba(255,255,255,0.4)"/>
                      <rect x="2" y="15" width="10" height="2" rx="1" fill="rgba(255,255,255,0.25)"/>
                    </svg>
                  </div>
                  <div className="text-left">
                    <div className="text-base font-semibold text-slate-200 tracking-tight">VLLM OCR</div>
                    <div className="text-[10px] text-slate-500 tracking-widest uppercase">Vision Language Model</div>
                  </div>
                </div>

                <div className="inline-flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/30 rounded-full px-4 py-1.5">
                  <div className="size-2 rounded-full bg-indigo-500 animate-pulse" />
                  <span className="text-xs font-medium text-indigo-300 tracking-wider uppercase">AI-Powered Engine</span>
                </div>
              </div>

              {/* Headline */}
              <h2 className="text-2xl lg:text-3xl font-bold text-slate-100 leading-tight tracking-tight mb-4">
                Nhận dạng văn bản<br/>
                <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-emerald-400 bg-clip-text text-transparent">siêu nhanh & chính xác</span>
              </h2>

              {/* Metrics row */}
              <div className="grid grid-cols-3 gap-4 mb-8 w-full">
                <div className="flex flex-col items-center gap-1">
                  <div className="text-xl lg:text-2xl font-bold bg-gradient-to-r from-indigo-400 to-indigo-300 bg-clip-text text-transparent">1 page/s</div>
                  <div className="text-[10px] text-slate-500 uppercase tracking-wider">Tốc độ</div>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <div className="text-xl lg:text-2xl font-bold bg-gradient-to-r from-emerald-400 to-emerald-300 bg-clip-text text-transparent">99.7%</div>
                  <div className="text-[10px] text-slate-500 uppercase tracking-wider">Chính xác</div>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <div className="text-xl lg:text-2xl font-bold bg-gradient-to-r from-amber-400 to-amber-300 bg-clip-text text-transparent">99+</div>
                  <div className="text-[10px] text-slate-500 uppercase tracking-wider">Ngôn ngữ</div>
                </div>
              </div>

              {/* CTA */}
              <div className="flex flex-col sm:flex-row items-center gap-4 w-full justify-center">
                <Link href="/dashboard" className="w-full sm:w-auto">
                  <Button size="lg" className="bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white rounded-xl px-8 h-12 text-sm font-semibold shadow-lg shadow-indigo-500/30 w-full sm:w-auto">
                    Bắt đầu ngay
                  </Button>
                </Link>
              </div>
            </div>
          </section>

          {/* Auto GenQA Section */}
          <section className="relative overflow-hidden rounded-[2rem] border border-white/5 bg-[#0f111a] p-8 lg:p-10 flex flex-col items-center text-center">
            <div className="relative z-10 w-full flex flex-col items-center">
              {/* Background glow */}
              <div className="absolute -top-20 left-1/2 -translate-x-1/2 size-64 bg-secondary-brand/10 rounded-full blur-[80px]" />

              {/* Logo & Badge */}
              <div className="flex flex-col items-center gap-4 mb-8">
                <div className="flex items-center gap-3">
                  <div className="size-12 rounded-xl bg-gradient-to-br from-secondary-brand to-primary-brand flex items-center justify-center shadow-lg shadow-secondary-brand/30">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10"/>
                      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
                      <line x1="12" y1="17" x2="12.01" y2="17"/>
                    </svg>
                  </div>
                  <div className="text-left">
                    <div className="text-base font-semibold text-slate-200 tracking-tight">Auto GenQA</div>
                    <div className="text-[10px] text-slate-500 tracking-widest uppercase">Tạo Q&A tự động</div>
                  </div>
                </div>

                <div className="inline-flex items-center gap-2 bg-secondary-brand/10 border border-secondary-brand/30 rounded-full px-4 py-1.5">
                  <div className="size-2 rounded-full bg-secondary-brand animate-pulse" />
                  <span className="text-xs font-medium text-purple-300 tracking-wider uppercase">AI-Powered Q&A</span>
                </div>
              </div>

              {/* Headline */}
              <h2 className="text-2xl lg:text-3xl font-bold text-slate-100 leading-tight tracking-tight mb-4">
                Tạo Q&A tự động<br/>
                <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-secondary-brand bg-clip-text text-transparent">từ tài liệu của bạn</span>
              </h2>

              {/* Metrics row */}
              <div className="grid grid-cols-3 gap-4 mb-8 w-full">
                <div className="flex flex-col items-center gap-1">
                  <div className="text-base lg:text-lg font-bold bg-gradient-to-r from-purple-400 to-purple-300 bg-clip-text text-transparent">Smart Chunking</div>
                  <div className="text-[10px] text-slate-500 uppercase tracking-wider">Chunk thông minh</div>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <div className="text-base lg:text-lg font-bold bg-gradient-to-r from-pink-400 to-pink-300 bg-clip-text text-transparent">Table Merger</div>
                  <div className="text-[10px] text-slate-500 uppercase tracking-wider">Auto merge table</div>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <div className="text-xl lg:text-2xl font-bold bg-gradient-to-r from-emerald-400 to-emerald-300 bg-clip-text text-transparent">95%</div>
                  <div className="text-[10px] text-slate-500 uppercase tracking-wider">Relevance</div>
                </div>
              </div>

              {/* CTA */}
              <div className="flex flex-col sm:flex-row items-center gap-4 w-full justify-center">
                <Link href="/dashboard" className="w-full sm:w-auto">
                  <Button size="lg" className="bg-gradient-to-r from-secondary-brand to-primary-brand hover:from-secondary-brand/90 hover:to-primary-brand/90 text-white rounded-xl px-8 h-12 text-sm font-semibold shadow-lg shadow-secondary-brand/30 w-full sm:w-auto">
                    Bắt đầu ngay
                  </Button>
                </Link>
              </div>
            </div>
          </section>
        </div>

        {/* Bottom CTA Section */}
        <section className="py-12 lg:py-20">
          <div className="bg-[#131b2e] rounded-[2rem] lg:rounded-[3rem] p-8 lg:p-16 text-center text-white relative overflow-hidden">
             <div className="absolute inset-0 bg-gradient-to-b from-primary-brand/10 to-transparent" />
             <h2 className="text-3xl lg:text-5xl font-bold mb-4 lg:mb-6 relative z-10">
                Ready to scale your <br /> intelligence?
             </h2>
             <p className="text-white/60 text-base lg:text-lg mb-8 lg:mb-12 relative z-10 max-w-xl mx-auto">
                Join 500+ enterprises using Cognitive Canvas to unlock the hidden value in their documentation.
             </p>
             <Button size="lg" className="bg-white text-[#131b2e] hover:bg-white/90 rounded-xl lg:rounded-2xl px-8 lg:px-10 h-12 lg:h-14 text-base lg:text-lg font-bold relative z-10">
               Launch Dashboard
             </Button>
          </div>
        </section>
      </main>
    </div>
  );
}
