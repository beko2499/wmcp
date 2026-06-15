"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";

// خلفية WebGL متحركة: شريطان نيون منحنيان (تركواز/أخضر/أزرق) على أسود.
// تُعرَض داخل <body> مباشرة (Portal) لتبقى ثابتة (fixed) عند التمرير
// بمعزل عن أي عنصر أب يكسر position:fixed.
// variantRef: وضعية الخطوط المستهدفة · intensityRef: شدّة التوهّج المستهدفة
// (يُمازج الـ shader نحوهما بانزلاق ناعم عند تغيّر الصفحة).
export function WebGLShader({
  variantRef,
  intensityRef,
}: {
  variantRef?: RefObject<number>;
  intensityRef?: RefObject<number>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
  const sceneRef = useRef<{
    scene: THREE.Scene | null;
    camera: THREE.OrthographicCamera | null;
    renderer: THREE.WebGLRenderer | null;
    mesh: THREE.Mesh | null;
    uniforms: {
      resolution: { value: [number, number] };
      time: { value: number };
      distortion: { value: number };
      scroll: { value: number };
      uVariant: { value: number };
      uIntensity: { value: number };
    } | null;
    animationId: number | null;
  }>({
    scene: null,
    camera: null,
    renderer: null,
    mesh: null,
    uniforms: null,
    animationId: null,
  });

  useEffect(() => {
    if (!mounted || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const { current: refs } = sceneRef;

    const vertexShader = `
      attribute vec3 position;
      void main() {
        gl_Position = vec4(position, 1.0);
      }
    `;

    const fragmentShader = `
      precision highp float;
      uniform vec2 resolution;
      uniform float time;
      uniform float distortion;
      uniform float scroll;     // عدد نوافذ العرض المُمرَّرة (scroll-driven)
      uniform float uVariant;   // وضعية المشهد: 0 هبوط · 1 مصادقة (تُمازَج)
      uniform float uIntensity; // شدّة التوهّج الكلّية (0..1)

      vec3 ribbon(vec2 p, vec2 off, float ang, float amp, float freq,
                  float bend, float t, float thick) {
        vec2 q = p - off;
        float s = sin(ang), c = cos(ang);
        vec2 u = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
        float path = amp * sin(u.x * freq + t) + bend * u.x * u.x;
        float dd = length(q) * distortion;
        float a  = thick / abs(u.y - path + dd);
        float b  = thick / abs(u.y - path);
        float c2 = thick / abs(u.y - path - dd);
        vec3 teal  = vec3(0.0, 0.92, 0.82);   // #00ebd1
        vec3 green = vec3(0.30, 1.0, 0.59);   // #4dff96
        vec3 blue  = vec3(0.0, 0.62, 1.0);    // #009eff
        return a * teal + b * green + c2 * blue;
      }

      void main() {
        vec2 p = (gl_FragCoord.xy * 2.0 - resolution) / min(resolution.x, resolution.y);
        vec3 col = vec3(0.0);

        // التمرير لأسفل → الشريطان يرتفعان للأعلى (إحساس النزول)،
        // مع إبقائهما مرئيين عبر تكرار رأسي يلتفّ (mod) بدل الاختفاء،
        // وتقدّم الطور وتغيّر الانحناء فيأخذ الخطّ مسارات جديدة مع العمق.
        float sc = scroll;
        float v = uVariant;   // 0..1 يُمازج بين وضعيتين للخطوط

        // إزاحة تصاعدية مشبعة: التمرير لأسفل يرفع الشريطين للأعلى (محدودة).
        float drift = -(sc / (sc + 1.0)) * 0.7;
        p.y += drift;

        // ── الشريط الكبير: يُمازَج موضعه/زاويته/انحناؤه بين الوضعيتين ──
        vec2  off1  = mix(vec2(-0.75, 0.35), vec2( 0.80, 0.45), v);
        float ang1  = mix( 2.2, -2.1, v);
        float amp1  = mix( 0.18, 0.20, v);
        float freq1 = mix( 1.6,  1.35, v);
        float bend1 = mix( 0.30, -0.40, v) + sin(sc * 0.6) * 0.28;
        col += ribbon(p, off1, ang1, amp1, freq1, bend1, time + sc * 1.2, 0.035);

        // ── الشريط الثاني ──
        vec2  off2  = mix(vec2( 0.80, -0.45), vec2(-0.82, -0.40), v);
        float ang2  = mix(-0.5,  0.7, v);
        float amp2  = mix( 0.22, 0.20, v);
        float freq2 = mix( 1.1,  1.25, v);
        float bend2 = mix(-0.45,  0.42, v) + sin(sc * 0.5) * 0.30;
        col += ribbon(p, off2, ang2, amp2, freq2, bend2, time * 0.8 + 3.0 + sc * 1.0, 0.040);

        // في وضعية المصادقة (v→1): أخفِ الخطوط في منطقة بيضوية حول مركز
        // الشاشة (مكان البطاقة، أطول من عرضها) وأبقِها على الجوانب فقط.
        float dCard = length(vec2(p.x / 0.95, p.y / 1.35));
        float edgeMask = smoothstep(1.0, 1.5, dCard);
        float mask = mix(1.0, edgeMask, v);
        col *= mask * uIntensity;

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    const handleResize = () => {
      if (!refs.renderer || !refs.uniforms) return;
      const width = window.innerWidth;
      const height = window.innerHeight;
      refs.renderer.setSize(width, height, false);
      refs.uniforms.resolution.value = [width, height];
    };

    const initScene = () => {
      refs.scene = new THREE.Scene();
      refs.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      // حدّ أقصى لكثافة البكسل لأداء أفضل على الأجهزة الضعيفة
      refs.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
      refs.renderer.setClearColor(new THREE.Color(0x000000));
      refs.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, -1);
      refs.uniforms = {
        resolution: { value: [window.innerWidth, window.innerHeight] },
        time: { value: 0.0 },
        distortion: { value: 0.08 },
        scroll: { value: 0.0 },
        uVariant: { value: variantRef?.current ?? 0 },
        uIntensity: { value: intensityRef?.current ?? 1 },
      };
      const position = [
        -1.0, -1.0, 0.0, 1.0, -1.0, 0.0, -1.0, 1.0, 0.0, 1.0, -1.0, 0.0, -1.0,
        1.0, 0.0, 1.0, 1.0, 0.0,
      ];
      const positions = new THREE.BufferAttribute(
        new Float32Array(position),
        3
      );
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", positions);
      const material = new THREE.RawShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: refs.uniforms,
        side: THREE.DoubleSide,
      });
      refs.mesh = new THREE.Mesh(geometry, material);
      refs.scene.add(refs.mesh);
      handleResize();
    };

    const animate = () => {
      if (refs.uniforms) {
        refs.uniforms.time.value += 0.01;
        // التمرير المستهدف (بوحدة نوافذ العرض) مع انزلاق ناعم
        const target = window.scrollY / Math.max(window.innerHeight, 1);
        refs.uniforms.scroll.value +=
          (target - refs.uniforms.scroll.value) * 0.07;
        // مزج ناعم نحو وضعية وشدّة الصفحة الحالية (انتقال سلس بين الصفحات)
        const vt = variantRef?.current ?? 0;
        refs.uniforms.uVariant.value +=
          (vt - refs.uniforms.uVariant.value) * 0.04;
        const it = intensityRef?.current ?? 1;
        refs.uniforms.uIntensity.value +=
          (it - refs.uniforms.uIntensity.value) * 0.05;
      }
      if (refs.renderer && refs.scene && refs.camera) {
        refs.renderer.render(refs.scene, refs.camera);
      }
      refs.animationId = requestAnimationFrame(animate);
    };

    initScene();
    animate();
    window.addEventListener("resize", handleResize);

    return () => {
      if (refs.animationId) cancelAnimationFrame(refs.animationId);
      window.removeEventListener("resize", handleResize);
      if (refs.mesh) {
        refs.scene?.remove(refs.mesh);
        refs.mesh.geometry.dispose();
        if (refs.mesh.material instanceof THREE.Material) {
          refs.mesh.material.dispose();
        }
      }
      refs.renderer?.dispose();
    };
  }, [mounted]);

  if (!mounted) return null;

  return createPortal(
    <canvas
      ref={canvasRef}
      className="fixed top-0 left-0 w-full h-full block"
      style={{ zIndex: 0, pointerEvents: "none" }}
    />,
    document.body
  );
}

