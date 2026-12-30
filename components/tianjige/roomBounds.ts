// components/tianjige/roomBounds.ts
// 天机阁 3D 房间 X（宽）/ Z（深）轴独立边界计算与家具包围盒钳制纯函数模块
// 不依赖 Three.js / React，便于在非正方形自定义房间与离线单测中复用。

import type { Furniture, FurnitureType } from '@/lib/tianjige-db';

// 与 FurnitureRenderer.ts 的 FURNITURE_DEFAULTS 保持一致的平面占地尺寸（米）
export const FURNITURE_FOOTPRINTS: Record<FurnitureType, { w: number; d: number }> = {
  wardrobe: { w: 1.2, d: 0.6 },
  bookshelf: { w: 1.0, d: 0.4 },
  'shoe-cabinet': { w: 1.0, d: 0.4 },
  nightstand: { w: 0.5, d: 0.4 },
  'drawer-cabinet': { w: 0.8, d: 0.5 },
  desk: { w: 1.2, d: 0.6 },
  'dining-table': { w: 1.4, d: 0.9 },
  'coffee-table': { w: 1.0, d: 0.6 },
  bed: { w: 1.8, d: 2.0 },
  sofa: { w: 2.0, d: 0.9 },
  'tv-cabinet': { w: 1.6, d: 0.4 },
  fridge: { w: 0.7, d: 0.7 },
  'washing-machine': { w: 0.6, d: 0.6 },
  sink: { w: 0.6, d: 0.5 },
  custom: { w: 0.8, d: 0.4 },
};

// 正方形房间默认留边（与旧版 roomSize / 2 - 0.5 一致）
const DEFAULT_WALL_MARGIN = 0.5;
// 墙体 + 踢脚线内侧最小安全净距（米）
const WALL_CLEARANCE = 0.1;

export type FurnitureBoundsSpec = Pick<
  Furniture,
  'type' | 'rotation' | 'scale' | 'customW' | 'customD'
>;

export interface HalfExtents {
  halfX: number;
  halfZ: number;
}

export interface RoomAxisBounds {
  maxX: number;
  maxZ: number;
}

export interface TopdownCameraBounds {
  maxX: number;
  maxZ: number;
  panScale: number;
  defaultHeight: number;
  minHeight: number;
  maxHeight: number;
}

function normalizeZero(v: number): number {
  return Object.is(v, -0) ? 0 : v;
}

/**
 * 计算家具经缩放与 Y 轴旋转后的水平 AABB 半宽（X）与半深（Z）。
 */
export function getFurnitureHalfExtents(spec: FurnitureBoundsSpec): HalfExtents {
  const base = FURNITURE_FOOTPRINTS[spec.type] ?? FURNITURE_FOOTPRINTS.custom;
  const rawW = spec.type === 'custom' ? (spec.customW ?? base.w) : base.w;
  const rawD = spec.type === 'custom' ? (spec.customD ?? base.d) : base.d;
  const scale = Number.isFinite(spec.scale) && spec.scale > 0 ? spec.scale : 1;

  const w = Math.max(0.1, rawW) * scale;
  const d = Math.max(0.1, rawD) * scale;
  const rad = (((spec.rotation || 0) % 360) * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));

  return {
    halfX: (w * cos + d * sin) / 2,
    halfZ: (w * sin + d * cos) / 2,
  };
}

/**
 * 计算指定房间宽（X）与深（Z）下家具中心点允许放置的独立轴向半界。
 * - X 轴严格由 roomWidth 决定，Z 轴严格由 roomDepth 决定；
 * - 中小型家具保留 0.5m 默认边距（正方形房间行为与旧版完全一致）；
 * - 宽大家具、放大或旋转 90° 后自动依据旋转包围盒留出墙体净距，防止穿墙；
 * - 若房间窄于家具本身，安全收敛到 0（居中）避免上下界倒挂。
 */
export function getRoomPlacementBounds(
  roomWidth: number,
  roomDepth: number,
  footprint?: HalfExtents,
): RoomAxisBounds {
  const safeW = Number.isFinite(roomWidth) && roomWidth > 0 ? roomWidth : 5;
  const safeD = Number.isFinite(roomDepth) && roomDepth > 0 ? roomDepth : safeW;

  const marginX = footprint
    ? Math.max(DEFAULT_WALL_MARGIN, footprint.halfX + WALL_CLEARANCE)
    : DEFAULT_WALL_MARGIN;
  const marginZ = footprint
    ? Math.max(DEFAULT_WALL_MARGIN, footprint.halfZ + WALL_CLEARANCE)
    : DEFAULT_WALL_MARGIN;

  return {
    maxX: Math.max(0, Number((safeW / 2 - marginX).toFixed(4))),
    maxZ: Math.max(0, Number((safeD / 2 - marginZ).toFixed(4))),
  };
}

/**
 * 将家具坐标按房间 X（宽）/ Z（深）独立钳制到合法范围。
 */
export function clampFurniturePosition(
  x: number,
  z: number,
  roomWidth: number,
  roomDepth: number,
  spec?: FurnitureBoundsSpec,
): { x: number; z: number } {
  const footprint = spec ? getFurnitureHalfExtents(spec) : undefined;
  const { maxX, maxZ } = getRoomPlacementBounds(roomWidth, roomDepth, footprint);

  const clampedX = Math.max(-maxX, Math.min(maxX, x));
  const clampedZ = Math.max(-maxZ, Math.min(maxZ, z));

  return {
    x: normalizeZero(Number(clampedX.toFixed(4))),
    z: normalizeZero(Number(clampedZ.toFixed(4))),
  };
}

/**
 * 计算上帝视角（topdown）相机平移边界与高度缩放参数。
 * 正方形房间（roomWidth === roomDepth）数值与原 roomSize 公式 100% 一致；
 * 非正方形房间按 X 轴宽、Z 轴深独立约束平移范围。
 */
export function getTopdownCameraBounds(
  roomWidth: number,
  roomDepth: number,
): TopdownCameraBounds {
  const safeW = Number.isFinite(roomWidth) && roomWidth > 0 ? roomWidth : 5;
  const safeD = Number.isFinite(roomDepth) && roomDepth > 0 ? roomDepth : safeW;
  const maxDim = Math.max(safeW, safeD);
  const minDim = Math.min(safeW, safeD);

  return {
    maxX: safeW * 0.8,
    maxZ: safeD * 0.8,
    panScale: maxDim * 0.004,
    defaultHeight: maxDim * 2.5,
    minHeight: minDim * 0.8,
    maxHeight: maxDim * 5,
  };
}
