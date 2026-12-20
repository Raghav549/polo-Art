"use client";
import { useEffect } from "react";
import { useShop } from "../Providers";

/** After a confirmed purchase the bag is emptied (the order itself is stored server-side). */
export function ClearCart() {
  const { clear } = useShop();
  useEffect(() => { clear(); }, [clear]);
  return null;
}
