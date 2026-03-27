import type { CSSProperties } from "react";
import type { TravelTerrainMap } from "../domain/game";
import dirtBaseUrl from "../../../assets/dirt_base.png";
import forestBaseUrl from "../../../assets/forest_base.png";
import grassBaseUrl from "../../../assets/grass_base.png";
import grassWaterBottomUrl from "../../../assets/grass_water_bottom.png";
import grassWaterCornerNeUrl from "../../../assets/grass_water_corner_ne.png";
import grassWaterCornerNwUrl from "../../../assets/grass_water_corner_nw.png";
import grassWaterCornerSeUrl from "../../../assets/grass_water_corner_se.png";
import grassWaterCornerSwUrl from "../../../assets/grass_water_corner_sw.png";
import grassWaterLeftUrl from "../../../assets/grass_water_left.png";
import grassWaterRightUrl from "../../../assets/grass_water_right.png";
import grassWaterTopUrl from "../../../assets/grass_water_top.png";
import sandBaseUrl from "../../../assets/sand_base.png";
import stoneBaseUrl from "../../../assets/stone_base.png";
import waterBaseUrl from "../../../assets/water_base.png";

const TILE_SIZE = 64;
const PROP_COUNT = 11;

const TERRAIN_GRASS = 0;
const TERRAIN_FOREST = 1;
const TERRAIN_MOUNTAIN = 2;
const TERRAIN_TOWN = 3;
const TERRAIN_VILLAGE = 4;
const TERRAIN_GRAVEYARD = 5;

const DEFAULT_TERRAIN_LEGEND = [
  { id: TERRAIN_GRASS, key: "grass", label: "Grass" },
  { id: TERRAIN_FOREST, key: "forest", label: "Forest" },
  { id: TERRAIN_MOUNTAIN, key: "mountain", label: "Mountain" },
  { id: TERRAIN_TOWN, key: "town", label: "Town" },
  { id: TERRAIN_VILLAGE, key: "village", label: "Village" },
  { id: TERRAIN_GRAVEYARD, key: "graveyard", label: "Graveyard" },
] as const;

const GROUND_TILE_BY_TERRAIN: Record<number, string> = {
  [TERRAIN_GRASS]: grassBaseUrl,
  [TERRAIN_FOREST]: forestBaseUrl,
  [TERRAIN_MOUNTAIN]: stoneBaseUrl,
  [TERRAIN_TOWN]: dirtBaseUrl,
  [TERRAIN_VILLAGE]: sandBaseUrl,
  [TERRAIN_GRAVEYARD]: stoneBaseUrl,
};

export interface TravelAutotileCell {
  groundTerrainId: number;
  groundTileUrl: string;
  waterTransitionTileUrls: string[];
  propId: number;
}

function indexAt(width: number, x: number, y: number): number {
  return y * width + x;
}

function inBounds(width: number, height: number, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < width && y < height;
}

function hasWater(map: TravelTerrainMap, x: number, y: number): boolean {
  if (!inBounds(map.width, map.height, x, y)) {
    return false;
  }

  return (map.water[indexAt(map.width, x, y)] ?? 0) > 0;
}

function buildWaterTransitionTileUrls(map: TravelTerrainMap, x: number, y: number): string[] {
  if (!hasWater(map, x, y)) {
    return [];
  }

  const northLand = !hasWater(map, x, y - 1);
  const eastLand = !hasWater(map, x + 1, y);
  const southLand = !hasWater(map, x, y + 1);
  const westLand = !hasWater(map, x - 1, y);

  const urls: string[] = [];
  if (northLand) {
    urls.push(grassWaterTopUrl);
  }
  if (eastLand) {
    urls.push(grassWaterRightUrl);
  }
  if (southLand) {
    urls.push(grassWaterBottomUrl);
  }
  if (westLand) {
    urls.push(grassWaterLeftUrl);
  }

  if (northLand && westLand) {
    urls.push(grassWaterCornerNwUrl);
  }
  if (northLand && eastLand) {
    urls.push(grassWaterCornerNeUrl);
  }
  if (southLand && eastLand) {
    urls.push(grassWaterCornerSeUrl);
  }
  if (southLand && westLand) {
    urls.push(grassWaterCornerSwUrl);
  }

  return urls;
}

function resolveGroundTileUrl(
  map: TravelTerrainMap,
  x: number,
  y: number,
  terrainId: number,
): string {
  if (hasWater(map, x, y)) {
    return waterBaseUrl;
  }

  return GROUND_TILE_BY_TERRAIN[terrainId] ?? grassBaseUrl;
}

function buildImageLayerStyle(urls: string[]): CSSProperties {
  return {
    backgroundImage: urls.map((url) => `url("${url}")`).join(", "),
  };
}

export function createFallbackTerrainMap(
  seed: number,
  width: number,
  height: number,
): TravelTerrainMap {
  return {
    seed,
    width,
    height,
    tileSize: TILE_SIZE,
    ground: Array.from({ length: width * height }, () => 0),
    water: Array.from({ length: width * height }, () => 0),
    props: Array.from({ length: width * height }, () => 0),
    terrainLegend: [...DEFAULT_TERRAIN_LEGEND],
  };
}

export function buildAutotileCells(map: TravelTerrainMap): TravelAutotileCell[] {
  const totalCells = map.width * map.height;
  return Array.from({ length: totalCells }, (_, index) => {
    const x = index % map.width;
    const y = Math.floor(index / map.width);
    const groundTerrainId = map.ground[index] ?? 0;
    const waterTransitionTileUrls = buildWaterTransitionTileUrls(map, x, y);

    return {
      groundTerrainId,
      groundTileUrl: resolveGroundTileUrl(
        map,
        x,
        y,
        groundTerrainId,
      ),
      waterTransitionTileUrls,
      propId: map.props[index] ?? 0,
    };
  });
}

export function getGroundLayerStyle(cell: TravelAutotileCell): CSSProperties {
  return buildImageLayerStyle([cell.groundTileUrl]);
}

export function getWaterTransitionLayerStyle(urls: string[]): CSSProperties {
  return buildImageLayerStyle(urls);
}

export function getPropLayerStyle(propId: number): CSSProperties {
  return {
    "--sheet-col": `${Math.max(0, propId - 1)}`,
    "--sheet-row": "0",
  } as CSSProperties;
}

export function getBoardStyleMeta(): CSSProperties {
  return {
    "--prop-columns": `${PROP_COUNT}`,
  } as CSSProperties;
}
