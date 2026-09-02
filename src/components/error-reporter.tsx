"use client";

import { useEffect } from "react";

import { installGlobalErrorHandlers } from "@/lib/error-report";

export function ErrorReporter() {
  useEffect(() => installGlobalErrorHandlers(), []);
  return null;
}