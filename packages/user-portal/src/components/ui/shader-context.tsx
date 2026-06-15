"use client";
import { createContext, useContext, useEffect, useRef } from "react";
import { WebGLShader } from "./web-gl-shader";

// قيمة الوضعية (variant) تحدّد شكل/اتجاه الخطوط:
//   0 = صفحة الهبوط · 1 = صفحات المصادقة
// intensity تحدّد شدّة التوهّج (1 كامل · أقل = أخفت لمناطق العمل).
type Ctx = { setScene: (variant: number, intensity: number) => void };
const ShaderCtx = createContext<Ctx | null>(null);

export function ShaderProvider({ children }: { children: React.ReactNode }) {
  const variantRef = useRef(0);
  const intensityRef = useRef(1);
  const setScene = (variant: number, intensity: number) => {
    variantRef.current = variant;
    intensityRef.current = intensity;
  };

  return (
    <ShaderCtx.Provider value={{ setScene }}>
      <WebGLShader variantRef={variantRef} intensityRef={intensityRef} />
      {children}
    </ShaderCtx.Provider>
  );
}

// مكوّن مساعد: يحدّد وضعية وشدّة الخلفية للصفحة الحالية.
export function ShaderVariant({
  value,
  intensity = 1,
}: {
  value: number;
  intensity?: number;
}) {
  const ctx = useContext(ShaderCtx);
  useEffect(() => {
    ctx?.setScene(value, intensity);
  }, [ctx, value, intensity]);
  return null;
}
