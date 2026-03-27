package travelmap

import "testing"

func TestBuildIsDeterministicAndIncludesLegend(t *testing.T) {
	first, err := Build(42, 18, 12)
	if err != nil {
		t.Fatalf("Build returned error: %v", err)
	}
	second, err := Build(42, 18, 12)
	if err != nil {
		t.Fatalf("Build returned error: %v", err)
	}

	if first.Width != 18 || first.Height != 12 {
		t.Fatalf("unexpected dimensions: got %dx%d", first.Width, first.Height)
	}

	if len(first.Ground) != first.Width*first.Height {
		t.Fatalf("unexpected ground cell count: got %d", len(first.Ground))
	}

	if len(first.Props) != first.Width*first.Height {
		t.Fatalf("unexpected prop cell count: got %d", len(first.Props))
	}

	if len(first.Water) != first.Width*first.Height {
		t.Fatalf("unexpected water cell count: got %d", len(first.Water))
	}

	if len(first.TerrainLegend) != terrainTypeCount {
		t.Fatalf("unexpected terrain legend count: got %d", len(first.TerrainLegend))
	}

	for index, legend := range first.TerrainLegend {
		if legend.ID != terrainOrder[index] {
			t.Fatalf("unexpected legend id at index %d: got %d want %d", index, legend.ID, terrainOrder[index])
		}
		if legend.Key == "" || legend.Label == "" {
			t.Fatalf("legend entry %d is missing key or label", index)
		}
	}

	for index := range first.Ground {
		if first.Ground[index] != second.Ground[index] {
			t.Fatalf("ground mismatch at index %d: %d != %d", index, first.Ground[index], second.Ground[index])
		}
		if first.Props[index] != second.Props[index] {
			t.Fatalf("props mismatch at index %d: %d != %d", index, first.Props[index], second.Props[index])
		}
		if first.Water[index] != second.Water[index] {
			t.Fatalf("water mismatch at index %d: %d != %d", index, first.Water[index], second.Water[index])
		}
	}
}

func TestBuildVariesBySeedAndPreservesAnchors(t *testing.T) {
	config, err := loadGenerationConfig()
	if err != nil {
		t.Fatalf("loadGenerationConfig returned error: %v", err)
	}

	seeds := []uint32{7, 42, 99, 512}
	var previous TileMapResponse
	var previousSeed uint32
	sawTerrainCluster := false
	sawPropCluster := false

	for index, seed := range seeds {
		result, err := Build(seed, 18, 12)
		if err != nil {
			t.Fatalf("Build(%d) returned error: %v", seed, err)
		}

		if result.Width != 18 || result.Height != 12 {
			t.Fatalf("unexpected dimensions for seed %d: got %dx%d", seed, result.Width, result.Height)
		}

		anchors := projectAnchors(result.Width, result.Height, config.TerrainAnchors)
		assertAnchorCenters(t, result, anchors)

		terrainCounts := map[int]int{}
		propCounts := map[int]int{}
		waterCells := 0
		for cellIndex, terrainID := range result.Ground {
			if terrainID < 0 || terrainID >= terrainTypeCount {
				t.Fatalf("seed %d produced unknown terrain id %d", seed, terrainID)
			}
			terrainCounts[terrainID] += 1

			if result.Water[cellIndex] < 0 || result.Water[cellIndex] > 1 {
				t.Fatalf("seed %d produced unexpected water value %d", seed, result.Water[cellIndex])
			}
			if result.Water[cellIndex] > 0 {
				waterCells += 1
				if result.Props[cellIndex] != propNone {
					t.Fatalf("seed %d placed prop %d on water at index %d", seed, result.Props[cellIndex], cellIndex)
				}
			}

			if result.Props[cellIndex] < 0 {
				t.Fatalf("seed %d produced negative prop id %d", seed, result.Props[cellIndex])
			}
			propCounts[result.Props[cellIndex]] += 1
		}

		if len(terrainCounts) < 4 {
			t.Fatalf("seed %d produced too few terrain types: %d", seed, len(terrainCounts))
		}
		if distinctPropTypes(propCounts) < 4 {
			t.Fatalf("seed %d produced too few prop types: %d", seed, distinctPropTypes(propCounts))
		}
		if waterCells == 0 {
			t.Fatalf("seed %d produced no water", seed)
		}
		if maxTerrainNeighborhood(result) < 4 {
			t.Fatalf("seed %d produced terrain that was too noisy", seed)
		}
		if maxPropNeighborhood(result) < 1 {
			t.Fatalf("seed %d produced props that were too isolated", seed)
		}

		sawTerrainCluster = sawTerrainCluster || maxTerrainNeighborhood(result) >= 5
		sawPropCluster = sawPropCluster || maxPropNeighborhood(result) >= 2

		if index > 0 && sameLayout(previous, result) {
			t.Fatalf("seed %d unexpectedly matched seed %d exactly", seed, previousSeed)
		}

		previous = result
		previousSeed = seed
	}

	if !sawTerrainCluster {
		t.Fatalf("expected at least one seed to produce a strong terrain cluster")
	}
	if !sawPropCluster {
		t.Fatalf("expected at least one seed to produce a clustered prop group")
	}
}

func assertAnchorCenters(t *testing.T, result TileMapResponse, anchors []terrainAnchor) {
	t.Helper()

	for _, anchor := range anchors {
		index := tileIndex(anchor.Center.X, anchor.Center.Y, result.Width)
		if result.Ground[index] != anchor.TerrainID {
			t.Fatalf(
				"anchor at %d,%d has terrain %d, want %d",
				anchor.Center.X,
				anchor.Center.Y,
				result.Ground[index],
				anchor.TerrainID,
			)
		}
		if result.Props[index] != anchor.CenterProp {
			t.Fatalf(
				"anchor at %d,%d has prop %d, want %d",
				anchor.Center.X,
				anchor.Center.Y,
				result.Props[index],
				anchor.CenterProp,
			)
		}
		if result.Water[index] != 0 {
			t.Fatalf("anchor at %d,%d was overwritten by water", anchor.Center.X, anchor.Center.Y)
		}
	}
}

func sameLayout(left, right TileMapResponse) bool {
	if left.Width != right.Width || left.Height != right.Height {
		return false
	}
	for index := range left.Ground {
		if left.Ground[index] != right.Ground[index] {
			return false
		}
		if left.Water[index] != right.Water[index] {
			return false
		}
		if left.Props[index] != right.Props[index] {
			return false
		}
	}
	return true
}

func maxTerrainNeighborhood(result TileMapResponse) int {
	best := 0
	for y := 0; y < result.Height; y++ {
		for x := 0; x < result.Width; x++ {
			terrainID := result.Ground[tileIndex(x, y, result.Width)]
			support := countTerrainNeighbors(result.Ground, result.Width, result.Height, x, y, terrainID)
			if support > best {
				best = support
			}
		}
	}
	return best
}

func maxPropNeighborhood(result TileMapResponse) int {
	best := 0
	for y := 0; y < result.Height; y++ {
		for x := 0; x < result.Width; x++ {
			index := tileIndex(x, y, result.Width)
			if result.Props[index] == propNone {
				continue
			}
			support := 0
			for _, offset := range fullNeighborOffsets {
				targetX := x + offset.X
				targetY := y + offset.Y
				if !inBounds(targetX, targetY, result.Width, result.Height) {
					continue
				}
				if result.Props[tileIndex(targetX, targetY, result.Width)] != propNone {
					support += 1
				}
			}
			if support > best {
				best = support
			}
		}
	}
	return best
}

func distinctPropTypes(counts map[int]int) int {
	total := 0
	for propID := range counts {
		if propID != propNone {
			total += 1
		}
	}
	return total
}
