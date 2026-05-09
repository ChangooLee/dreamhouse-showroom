"use client";

import * as THREE from "three";

/**
 * 절차적 캔버스 텍스처. 외부 자산 없이 머티리얼에 결·이음·살을 입힘.
 * 모든 텍스처는 모듈 캐시되어 한 번만 만들어진다.
 */

let cache: {
  wood?: THREE.Texture;
  woodLight?: THREE.Texture;
  tile?: THREE.Texture;
  wall?: THREE.Texture;
  concrete?: THREE.Texture;
  grass?: THREE.Texture;
  asphalt?: THREE.Texture;
  rugRing?: THREE.Texture;
  marble?: THREE.Texture;
} = {};

function makeCanvas(size = 256) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  return { cv, ctx: cv.getContext("2d")! };
}

function toTexture(cv: HTMLCanvasElement, repeat: [number, number] = [1, 1]) {
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ───── 우드 ───── */
function buildWood(base: string, accent: string, dark: string, size = 512) {
  const { cv, ctx } = makeCanvas(size);
  // 베이스
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  // 결 라인 (가로)
  for (let i = 0; i < 80; i++) {
    const y = Math.random() * size;
    const w = 0.5 + Math.random() * 1.4;
    ctx.strokeStyle = `rgba(0,0,0,${0.04 + Math.random() * 0.06})`;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= size; x += 16) {
      ctx.lineTo(x, y + (Math.random() - 0.5) * 4);
    }
    ctx.stroke();
  }
  // 마디(타원 옹이) 몇 개
  for (let i = 0; i < 6; i++) {
    const cx = Math.random() * size;
    const cy = Math.random() * size;
    const r = 6 + Math.random() * 14;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(0, dark);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r * 0.6, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // 길이방향 판자 이음
  const planks = 6;
  for (let p = 1; p < planks; p++) {
    const y = (size / planks) * p;
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(0, y - 0.5, size, 1);
  }
  return cv;
}

export function getWoodTexture() {
  if (!cache.wood) {
    const cv = buildWood("#caa478", "#a8794d", "#5a3f24");
    cache.wood = toTexture(cv, [6, 6]);
  }
  return cache.wood;
}

export function getWoodLightTexture() {
  if (!cache.woodLight) {
    const cv = buildWood("#e6cba0", "#c8a472", "#7c5a3a");
    cache.woodLight = toTexture(cv, [3, 3]);
  }
  return cache.woodLight;
}

/* ───── 타일 ───── */
export function getTileTexture() {
  if (cache.tile) return cache.tile;
  const { cv, ctx } = makeCanvas(256);
  ctx.fillStyle = "#e8e2d4";
  ctx.fillRect(0, 0, 256, 256);
  // 4×4 타일 그리드
  ctx.strokeStyle = "#c5bfb1";
  ctx.lineWidth = 4;
  for (let i = 0; i <= 4; i++) {
    const v = (256 / 4) * i;
    ctx.beginPath();
    ctx.moveTo(0, v);
    ctx.lineTo(256, v);
    ctx.moveTo(v, 0);
    ctx.lineTo(v, 256);
    ctx.stroke();
  }
  // 살짝 얼룩
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.04})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 6, 4 + Math.random() * 6);
  }
  cache.tile = toTexture(cv, [8, 8]);
  return cache.tile;
}

/* ───── 벽지 ───── */
export function getWallTexture() {
  if (cache.wall) return cache.wall;
  const { cv, ctx } = makeCanvas(256);
  ctx.fillStyle = "#f4ead8";
  ctx.fillRect(0, 0, 256, 256);
  // 가는 세로 줄무늬
  for (let x = 0; x < 256; x += 6) {
    ctx.fillStyle = `rgba(0,0,0,${x % 12 === 0 ? 0.05 : 0.025})`;
    ctx.fillRect(x, 0, 1, 256);
  }
  // 노이즈
  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.03})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 1, 1);
  }
  cache.wall = toTexture(cv, [4, 2]);
  return cache.wall;
}

/* ───── 콘크리트 ───── */
export function getConcreteTexture() {
  if (cache.concrete) return cache.concrete;
  const { cv, ctx } = makeCanvas(256);
  ctx.fillStyle = "#a8a39a";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  for (let i = 0; i < 200; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  cache.concrete = toTexture(cv, [10, 10]);
  return cache.concrete;
}

/* ───── 잔디 ───── */
export function getGrassTexture() {
  if (cache.grass) return cache.grass;
  const { cv, ctx } = makeCanvas(256);
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, "#7fb069");
  grad.addColorStop(1, "#669a55");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2200; i++) {
    const a = Math.random() * 0.18;
    ctx.strokeStyle = Math.random() > 0.5 ? `rgba(70,120,60,${a})` : `rgba(120,170,90,${a})`;
    ctx.beginPath();
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 3, y - 2 - Math.random() * 4);
    ctx.stroke();
  }
  cache.grass = toTexture(cv, [40, 40]);
  return cache.grass;
}

/* ───── 아스팔트(진입로) ───── */
export function getAsphaltTexture() {
  if (cache.asphalt) return cache.asphalt;
  const { cv, ctx } = makeCanvas(256);
  ctx.fillStyle = "#9a8e7a";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2000; i++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 1, 1);
  }
  cache.asphalt = toTexture(cv, [6, 12]);
  return cache.asphalt;
}

/* ───── 러그(원형 무늬) ───── */
export function getRugTexture() {
  if (cache.rugRing) return cache.rugRing;
  const { cv, ctx } = makeCanvas(512);
  ctx.fillStyle = "#caa472";
  ctx.fillRect(0, 0, 512, 512);
  ctx.lineWidth = 6;
  for (let r = 40; r < 250; r += 24) {
    ctx.strokeStyle = `rgba(80,50,20,${0.25 + Math.random() * 0.2})`;
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // 술
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const x1 = 256 + Math.cos(a) * 246;
    const y1 = 256 + Math.sin(a) * 246;
    const x2 = 256 + Math.cos(a) * 256;
    const y2 = 256 + Math.sin(a) * 256;
    ctx.strokeStyle = "#7a4f24";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  cache.rugRing = toTexture(cv, [1, 1]);
  return cache.rugRing;
}

/* ───── 대리석(주방 카운터 상판) ───── */
export function getMarbleTexture() {
  if (cache.marble) return cache.marble;
  const { cv, ctx } = makeCanvas(512);
  ctx.fillStyle = "#1f1f1f";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 80; i++) {
    ctx.strokeStyle = `rgba(220,220,220,${Math.random() * 0.25})`;
    ctx.lineWidth = 0.5 + Math.random() * 1.2;
    ctx.beginPath();
    let x = Math.random() * 512;
    let y = Math.random() * 512;
    ctx.moveTo(x, y);
    for (let s = 0; s < 30; s++) {
      x += (Math.random() - 0.5) * 18;
      y += (Math.random() - 0.5) * 18;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  cache.marble = toTexture(cv, [3, 1]);
  return cache.marble;
}
