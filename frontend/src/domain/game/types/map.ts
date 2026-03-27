export interface TravelTerrainType {
  id: number;
  key: string;
  label: string;
}

export interface TravelTerrainMap {
  seed: number;
  width: number;
  height: number;
  tileSize: number;
  ground: number[];
  water: number[];
  props: number[];
  terrainLegend: TravelTerrainType[];
}
