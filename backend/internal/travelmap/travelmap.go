package travelmap

import (
	"math"
	"strconv"
)

const (
	DefaultWidth    = 18
	DefaultHeight   = 12
	DefaultTileSize = 64
)

const (
	logicalMapColumns = 6
	logicalMapRows    = 5
)

const (
	terrainGrass = iota
	terrainForest
	terrainMountain
	terrainTown
	terrainVillage
	terrainGraveyard
)

const terrainTypeCount = 6

const (
	propNone = iota
	propBush
	propGrass
	propRocks
	propSkull
	propBones
	propTorch
	propBarrel
	propCrate
	propCampfire
	propLantern
	propBlood
)

type TerrainTypeResponse struct {
	ID    int    `json:"id"`
	Key   string `json:"key"`
	Label string `json:"label"`
}

type TileMapResponse struct {
	Seed          uint32                `json:"seed"`
	Width         int                   `json:"width"`
	Height        int                   `json:"height"`
	TileSize      int                   `json:"tileSize"`
	Ground        []int                 `json:"ground"`
	Water         []int                 `json:"water"`
	Props         []int                 `json:"props"`
	TerrainLegend []TerrainTypeResponse `json:"terrainLegend"`
}

type gridPoint struct {
	X int
	Y int
}

type terrainDefinition struct {
	ID         int
	Key        string
	Label      string
	BaseWeight int
}

type terrainAnchorTemplate struct {
	LogicalX   int
	LogicalY   int
	TerrainID  int
	Radius     int
	CenterProp int
}

type terrainAnchor struct {
	Center     gridPoint
	TerrainID  int
	Radius     int
	CenterProp int
}

type rng struct {
	state uint32
}

var fullNeighborOffsets = []gridPoint{
	{X: -1, Y: -1},
	{X: 0, Y: -1},
	{X: 1, Y: -1},
	{X: -1, Y: 0},
	{X: 1, Y: 0},
	{X: -1, Y: 1},
	{X: 0, Y: 1},
	{X: 1, Y: 1},
}

func ParseUint32Param(raw string, fallback uint32) uint32 {
	if raw == "" {
		return fallback
	}
	value, err := strconv.ParseUint(raw, 10, 32)
	if err != nil {
		return fallback
	}
	return uint32(value)
}

func ParseBoundedInt(raw string, fallback, minValue, maxValue int) int {
	if raw == "" {
		return fallback
	}
	value, err := strconv.Atoi(raw)
	if err != nil {
		return fallback
	}
	if value < minValue {
		return minValue
	}
	if value > maxValue {
		return maxValue
	}
	return value
}

func Build(seed uint32, width, height int) (TileMapResponse, error) {
	width = maxInt(12, width)
	height = maxInt(8, height)

	config, err := loadGenerationConfig()
	if err != nil {
		return TileMapResponse{}, err
	}

	random := newRNG(seed)
	anchors := projectAnchors(width, height, config.TerrainAnchors)
	ground := seedTerrainField(width, height, anchors, config, random)
	locked := buildLockedMask(width, height, anchors)
	applyTerrainFeaturePatches(ground, width, height, locked, config, random)
	cleanupTerrainField(ground, width, height, locked, config, random)
	enforceAnchorCenters(ground, width, anchors)
	water := buildWaterLayer(width, height, anchors, config, random)

	props := make([]int, width*height)
	reserved := make([]bool, width*height)
	placeAnchorProps(props, reserved, width, height, anchors)
	placeProps(ground, water, props, reserved, width, height, config, random)

	return TileMapResponse{
		Seed:          seed,
		Width:         width,
		Height:        height,
		TileSize:      DefaultTileSize,
		Ground:        ground,
		Water:         water,
		Props:         props,
		TerrainLegend: buildTerrainLegend(config),
	}, nil
}

func newRNG(seed uint32) *rng {
	if seed == 0 {
		seed = 1
	}
	return &rng{state: seed}
}

func (rng *rng) next() uint32 {
	value := rng.state
	value ^= value << 13
	value ^= value >> 17
	value ^= value << 5
	rng.state = value
	return value
}

func (rng *rng) intn(limit int) int {
	if limit <= 1 {
		return 0
	}
	return int(rng.next() % uint32(limit))
}

func (rng *rng) chance(threshold float64) bool {
	return float64(rng.next())/float64(^uint32(0)) < threshold
}

func seedTerrainField(width, height int, anchors []terrainAnchor, config generationConfig, rng *rng) []int {
	ground := make([]int, width*height)
	for y := 0; y < height; y++ {
		for x := 0; x < width; x++ {
			ground[tileIndex(x, y, width)] = pickInitialTerrain(
				ground,
				width,
				height,
				x,
				y,
				anchors,
				config,
				rng,
			)
		}
	}

	return ground
}

func pickInitialTerrain(
	ground []int,
	width,
	height,
	x,
	y int,
	anchors []terrainAnchor,
	config generationConfig,
	rng *rng,
) int {
	leftTerrain := config.LeftSeedTerrain
	if x > 0 {
		leftTerrain = ground[tileIndex(x-1, y, width)]
	}
	aboveTerrain := config.TopSeedTerrain
	if y > 0 {
		aboveTerrain = ground[tileIndex(x, y-1, width)]
	}

	weights := buildBaseWeights(config)
	applyScanlineWeights(weights, leftTerrain, aboveTerrain, config)
	applyAnchorWeights(weights, x, y, anchors, config)
	applyEdgeWeights(weights, width, height, x, y, config)
	return weightedPick(weights, rng)
}

func cleanupTerrainField(
	ground []int,
	width,
	height int,
	locked []bool,
	config generationConfig,
	rng *rng,
) {
	for pass := 0; pass < config.CleanupPasses; pass++ {
		next := make([]int, len(ground))
		copy(next, ground)

		for y := 1; y < height-1; y++ {
			for x := 1; x < width-1; x++ {
				index := tileIndex(x, y, width)
				if locked[index] {
					continue
				}
				currentTerrain := ground[index]
				dominantTerrain, dominantCount := dominantNeighborTerrain(ground, width, height, x, y)
				if dominantCount == 0 || dominantTerrain == currentTerrain {
					continue
				}

				currentSupport := countTerrainNeighbors(ground, width, height, x, y, currentTerrain)
				switch {
				case currentSupport <= 1:
					next[index] = dominantTerrain
				case dominantCount >= 5:
					next[index] = dominantTerrain
				case dominantCount >= 4 && rng.chance(0.7):
					next[index] = dominantTerrain
				case dominantCount >= 3 && currentSupport == 2 && rng.chance(0.45):
					next[index] = dominantTerrain
				}
			}
		}

		copy(ground, next)
	}
}

func applyTerrainFeaturePatches(
	ground []int,
	width,
	height int,
	locked []bool,
	config generationConfig,
	rng *rng,
) {
	featureCount := maxInt(3, (width*height)/72)
	for i := 0; i < featureCount; i++ {
		center, ok := pickOpenTerrainPoint(width, height, locked, rng)
		if !ok {
			continue
		}

		terrainID := pickFeatureTerrain(ground, width, height, center.X, center.Y, config, rng)
		radius := 1 + rng.intn(2)
		carveTerrainPatch(ground, width, height, locked, center, terrainID, radius, rng)
	}
}

func pickOpenTerrainPoint(width, height int, locked []bool, rng *rng) (gridPoint, bool) {
	for attempts := 0; attempts < 24; attempts++ {
		x := 1 + rng.intn(maxInt(1, width-2))
		y := 1 + rng.intn(maxInt(1, height-2))
		if !locked[tileIndex(x, y, width)] {
			return gridPoint{X: x, Y: y}, true
		}
	}

	return gridPoint{}, false
}

func pickFeatureTerrain(
	ground []int,
	width,
	height,
	x,
	y int,
	config generationConfig,
	rng *rng,
) int {
	weights := buildBaseWeights(config)
	currentTerrain := ground[tileIndex(x, y, width)]
	if currentTerrain >= 0 && currentTerrain < terrainTypeCount {
		weights[currentTerrain] = maxInt(1, weights[currentTerrain]/2)
	}

	dominantTerrain, dominantCount := dominantNeighborTerrain(ground, width, height, x, y)
	if dominantCount >= 2 {
		weights[dominantTerrain] = maxInt(1, weights[dominantTerrain]/4)
		for _, terrainID := range terrainOrder {
			if terrainID != dominantTerrain {
				weights[terrainID] += 1
			}
		}
	}

	return weightedPick(weights, rng)
}

func carveTerrainPatch(
	ground []int,
	width,
	height int,
	locked []bool,
	center gridPoint,
	terrainID int,
	radius int,
	rng *rng,
) {
	for offsetY := -radius - 1; offsetY <= radius+1; offsetY++ {
		for offsetX := -radius - 1; offsetX <= radius+1; offsetX++ {
			targetX := center.X + offsetX
			targetY := center.Y + offsetY
			if !inBounds(targetX, targetY, width, height) {
				continue
			}

			distance := abs(offsetX) + abs(offsetY)
			if distance > radius+1 {
				continue
			}

			index := tileIndex(targetX, targetY, width)
			if locked[index] {
				continue
			}

			chance := 1.0
			switch distance {
			case 0:
				chance = 1.0
			case 1:
				chance = 0.88
			case 2:
				chance = 0.62
			default:
				chance = 0.34
			}

			if rng.chance(chance) {
				ground[index] = terrainID
			}
		}
	}
}

func countTerrainNeighbors(ground []int, width, height, x, y, terrainID int) int {
	total := 0
	for _, offset := range fullNeighborOffsets {
		targetX := x + offset.X
		targetY := y + offset.Y
		if !inBounds(targetX, targetY, width, height) {
			continue
		}
		if ground[tileIndex(targetX, targetY, width)] == terrainID {
			total += 1
		}
	}
	return total
}

func buildBaseWeights(config generationConfig) []int {
	weights := make([]int, terrainTypeCount)
	for _, terrain := range config.TerrainDefinitions {
		divisor := maxInt(1, config.BaseWeightInfluence)
		weights[terrain.ID] = maxInt(1, terrain.BaseWeight/divisor)
	}
	return weights
}

func applyScanlineWeights(weights []int, leftTerrain, aboveTerrain int, config generationConfig) {
	leftRank := config.TerrainRankByID[leftTerrain]
	aboveRank := config.TerrainRankByID[aboveTerrain]

	if leftRank == aboveRank {
		addRankWeight(weights, config.TerrainSequence, leftRank, config.EqualRule.Same)
		addRankWeight(weights, config.TerrainSequence, leftRank-1, config.EqualRule.StepDown)
		addRankWeight(weights, config.TerrainSequence, leftRank+1, config.EqualRule.StepUp)
		return
	}

	lowRank := minInt(leftRank, aboveRank)
	highRank := maxInt(leftRank, aboveRank)
	diff := highRank - lowRank

	rule := config.AdjacentRule
	if diff >= 2 {
		rule = config.DistantRule
	}

	addRankWeight(weights, config.TerrainSequence, lowRank, rule.Low)
	addRankWeight(weights, config.TerrainSequence, highRank, rule.High)
	addRankWeight(weights, config.TerrainSequence, lowRank+1, rule.InnerLow)
	addRankWeight(weights, config.TerrainSequence, highRank-1, rule.InnerHigh)
	addRankWeight(weights, config.TerrainSequence, lowRank-1, rule.OuterLow)
	addRankWeight(weights, config.TerrainSequence, highRank+1, rule.OuterHigh)
}

func addRankWeight(weights []int, terrainSequence []int, rank, extraWeight int) {
	if extraWeight <= 0 || rank < 0 || rank >= len(terrainSequence) {
		return
	}
	weights[terrainSequence[rank]] += extraWeight
}

func applyAnchorWeights(weights []int, x, y int, anchors []terrainAnchor, config generationConfig) {
	for _, anchor := range anchors {
		distance := abs(anchor.Center.X-x) + abs(anchor.Center.Y-y)
		influenceRadius := anchor.Radius + config.AnchorInfluencePadding
		if distance > influenceRadius {
			continue
		}

		boost := maxInt(0, (influenceRadius-distance)*config.AnchorInfluenceWeight)
		weights[anchor.TerrainID] += boost
	}
}

func applyEdgeWeights(weights []int, width, height, x, y int, config generationConfig) {
	distanceToEdge := minInt(minInt(x, width-1-x), minInt(y, height-1-y))
	switch {
	case distanceToEdge <= 0:
		applyWeightMap(weights, config.EdgeBiasBorder)
	case distanceToEdge == 1:
		applyWeightMap(weights, config.EdgeBiasNearBorder)
	}

	if x > width/4 && x < (width*3)/4 && y > height/4 && y < (height*3)/4 {
		applyWeightMap(weights, config.EdgeBiasCenter)
	}
}

func projectAnchors(width, height int, templates []terrainAnchorTemplate) []terrainAnchor {
	projected := make([]terrainAnchor, 0, len(templates))
	for _, template := range templates {
		projected = append(projected, terrainAnchor{
			Center:     projectLogicalPoint(template.LogicalX, template.LogicalY, width, height),
			TerrainID:  template.TerrainID,
			Radius:     template.Radius,
			CenterProp: template.CenterProp,
		})
	}
	return projected
}

func projectLogicalPoint(logicalX, logicalY, width, height int) gridPoint {
	normalizedX := float64(logicalX) / float64(logicalMapColumns-1)
	normalizedY := float64(logicalY) / float64(logicalMapRows-1)
	return gridPoint{
		X: 1 + int(math.Round(normalizedX*float64(maxInt(1, width-3)))),
		Y: 1 + int(math.Round(normalizedY*float64(maxInt(1, height-3)))),
	}
}

func buildLockedMask(width, height int, anchors []terrainAnchor) []bool {
	locked := make([]bool, width*height)
	for _, anchor := range anchors {
		lockRadius := maxInt(0, anchor.Radius-1)
		for y := anchor.Center.Y - lockRadius; y <= anchor.Center.Y+lockRadius; y++ {
			for x := anchor.Center.X - lockRadius; x <= anchor.Center.X+lockRadius; x++ {
				if !inBounds(x, y, width, height) {
					continue
				}
				if abs(x-anchor.Center.X)+abs(y-anchor.Center.Y) > lockRadius {
					continue
				}
				locked[tileIndex(x, y, width)] = true
			}
		}
	}
	return locked
}

func enforceAnchorCenters(ground []int, width int, anchors []terrainAnchor) {
	for _, anchor := range anchors {
		ground[tileIndex(anchor.Center.X, anchor.Center.Y, width)] = anchor.TerrainID
	}
}

func placeAnchorProps(
	props []int,
	reserved []bool,
	width,
	height int,
	anchors []terrainAnchor,
) {
	for _, anchor := range anchors {
		index := tileIndex(anchor.Center.X, anchor.Center.Y, width)
		props[index] = anchor.CenterProp
		reserveArea(reserved, width, height, anchor.Center, anchor.Radius)
	}
}

func buildWaterLayer(
	width,
	height int,
	anchors []terrainAnchor,
	config generationConfig,
	rng *rng,
) []int {
	water := make([]int, width*height)
	if config.River.Count <= 0 || width < 3 || height < 3 {
		return water
	}

	protected := make([]bool, width*height)
	for _, anchor := range anchors {
		reserveArea(
			protected,
			width,
			height,
			anchor.Center,
			anchor.Radius+config.River.AnchorAvoidRadius,
		)
	}

	for riverIndex := 0; riverIndex < config.River.Count; riverIndex++ {
		carveRiver(water, protected, width, height, config.River, rng)
	}

	carveWaterPonds(water, protected, width, height, anchors, config, rng)

	return water
}

func carveRiver(
	water []int,
	protected []bool,
	width,
	height int,
	config riverConfig,
	rng *rng,
) {
	halfWidth := maxInt(0, pickRiverWidth(config, rng)-1)
	edgePadding := minInt(
		config.EdgePadding,
		maxInt(0, minInt(width, height)/2-1),
	)
	horizontal := rng.chance(config.HorizontalBias)

	if horizontal {
		startY := randomIntInRange(edgePadding, height-1-edgePadding, rng)
		targetY := randomIntInRange(edgePadding, height-1-edgePadding, rng)
		x := 0
		y := findRiverLane(x, startY, width, height, edgePadding, halfWidth, protected, true)

		for step := 0; step < width*height*3; step++ {
			paintRiverStamp(water, protected, width, height, x, y, halfWidth)
			if x >= width-1 {
				return
			}
			x += 1
			y = nudgeRiverAxis(y, targetY, height, edgePadding, config.MeanderChance, rng)
			y = findRiverLane(x, y, width, height, edgePadding, halfWidth, protected, true)
		}
		return
	}

	startX := randomIntInRange(edgePadding, width-1-edgePadding, rng)
	targetX := randomIntInRange(edgePadding, width-1-edgePadding, rng)
	y := 0
	x := findRiverLane(y, startX, width, height, edgePadding, halfWidth, protected, false)

	for step := 0; step < width*height*3; step++ {
		paintRiverStamp(water, protected, width, height, x, y, halfWidth)
		if y >= height-1 {
			return
		}
		y += 1
		x = nudgeRiverAxis(x, targetX, width, edgePadding, config.MeanderChance, rng)
		x = findRiverLane(y, x, width, height, edgePadding, halfWidth, protected, false)
	}
}

func pickRiverWidth(config riverConfig, rng *rng) int {
	widthSpan := config.MaxWidth - config.MinWidth
	if widthSpan <= 0 {
		return config.MinWidth
	}
	return config.MinWidth + rng.intn(widthSpan+1)
}

func randomIntInRange(minValue, maxValue int, rng *rng) int {
	if maxValue <= minValue {
		return minValue
	}
	return minValue + rng.intn(maxValue-minValue+1)
}

func nudgeRiverAxis(
	current,
	target,
	limit,
	edgePadding int,
	meanderChance float64,
	rng *rng,
) int {
	next := current
	if target != current && (rng.chance(0.35) || abs(target-current) > 1) {
		next += sign(target - current)
	}
	if rng.chance(meanderChance) {
		next += rng.intn(3) - 1
	}
	return clampInt(next, edgePadding, maxInt(edgePadding, limit-1-edgePadding))
}

func findRiverLane(
	primary,
	cross,
	width,
	height,
	edgePadding,
	halfWidth int,
	protected []bool,
	horizontal bool,
) int {
	crossLimit := height
	if !horizontal {
		crossLimit = width
	}
	minValue := edgePadding
	maxValue := maxInt(edgePadding, crossLimit-1-edgePadding)
	center := clampInt(cross, minValue, maxValue)

	for offset := 0; offset < crossLimit; offset++ {
		for _, direction := range []int{0, -1, 1} {
			candidate := center + offset*direction
			if candidate < minValue || candidate > maxValue {
				continue
			}

			blocked := false
			if horizontal {
				blocked = protected[tileIndex(primary, candidate, width)]
			} else {
				blocked = protected[tileIndex(candidate, primary, width)]
			}
			if !blocked {
				return candidate
			}
		}
	}

	return center
}

func paintRiverStamp(
	water []int,
	protected []bool,
	width,
	height,
	centerX,
	centerY,
	halfWidth int,
) {
	for offsetY := -halfWidth; offsetY <= halfWidth; offsetY++ {
		for offsetX := -halfWidth; offsetX <= halfWidth; offsetX++ {
			if abs(offsetX)+abs(offsetY) > halfWidth+1 {
				continue
			}

			targetX := centerX + offsetX
			targetY := centerY + offsetY
			if !inBounds(targetX, targetY, width, height) {
				continue
			}

			index := tileIndex(targetX, targetY, width)
			if protected[index] {
				continue
			}

			water[index] = 1
		}
	}
}

func carveWaterPonds(
	water []int,
	protected []bool,
	width,
	height int,
	anchors []terrainAnchor,
	config generationConfig,
	rng *rng,
) {
	if width < 6 || height < 6 {
		return
	}

	pondCount := maxInt(1, (width*height)/180)
	if config.River.Count > 1 {
		pondCount += 1
	}

	for i := 0; i < pondCount; i++ {
		center, ok := pickPondCenter(water, protected, width, height, anchors, rng)
		if !ok {
			continue
		}

		radius := 1 + rng.intn(2)
		carveWaterPond(water, protected, width, height, center, radius, rng)
	}
}

func pickPondCenter(
	water []int,
	protected []bool,
	width,
	height int,
	anchors []terrainAnchor,
	rng *rng,
) (gridPoint, bool) {
	for attempts := 0; attempts < 32; attempts++ {
		x := 1 + rng.intn(maxInt(1, width-2))
		y := 1 + rng.intn(maxInt(1, height-2))
		index := tileIndex(x, y, width)
		if protected[index] || water[index] > 0 {
			continue
		}

		tooCloseToAnchor := false
		for _, anchor := range anchors {
			if abs(anchor.Center.X-x)+abs(anchor.Center.Y-y) <= anchor.Radius+2 {
				tooCloseToAnchor = true
				break
			}
		}
		if tooCloseToAnchor {
			continue
		}

		return gridPoint{X: x, Y: y}, true
	}

	return gridPoint{}, false
}

func carveWaterPond(
	water []int,
	protected []bool,
	width,
	height int,
	center gridPoint,
	radius int,
	rng *rng,
) {
	for offsetY := -radius - 1; offsetY <= radius+1; offsetY++ {
		for offsetX := -radius - 1; offsetX <= radius+1; offsetX++ {
			targetX := center.X + offsetX
			targetY := center.Y + offsetY
			if !inBounds(targetX, targetY, width, height) {
				continue
			}

			distance := abs(offsetX) + abs(offsetY)
			if distance > radius+1 {
				continue
			}
			if distance == radius+1 && !rng.chance(0.45) {
				continue
			}

			index := tileIndex(targetX, targetY, width)
			if protected[index] {
				continue
			}

			water[index] = 1
		}
	}
}

func placeProps(
	ground []int,
	water []int,
	props []int,
	reserved []bool,
	width,
	height int,
	config generationConfig,
	rng *rng,
) {
	for y := 0; y < height; y++ {
		for x := 0; x < width; x++ {
			index := tileIndex(x, y, width)
			if water[index] > 0 || reserved[index] || props[index] != propNone {
				continue
			}

			terrainID := ground[index]
			if countNeighborProps(props, width, height, x, y) > propNeighborLimit(terrainID) {
				continue
			}

			propChance := propChanceForTile(ground, width, height, x, y, config)
			if !rng.chance(propChance) {
				continue
			}

			switch terrainID {
			case terrainGrass:
				props[index] = pickGrassProp(rng)
			case terrainForest:
				props[index] = pickForestProp(rng)
			case terrainMountain:
				props[index] = pickMountainProp(rng)
			case terrainTown:
				props[index] = pickTownProp(rng)
			case terrainVillage:
				props[index] = pickVillageProp(rng)
			case terrainGraveyard:
				props[index] = pickGraveyardProp(rng)
			}
		}
	}

	growPropClusters(ground, water, props, reserved, width, height, rng)
}

func propChanceForTile(
	ground []int,
	width,
	height,
	x,
	y int,
	config generationConfig,
) float64 {
	terrainID := ground[tileIndex(x, y, width)]
	chance := config.PropChanceByTerrain[terrainID]
	support := countTerrainNeighbors(ground, width, height, x, y, terrainID)

	switch {
	case support >= 5:
		chance *= 1.55
	case support >= 3:
		chance *= 1.25
	case support <= 1:
		chance *= 0.7
	}

	switch terrainID {
	case terrainTown, terrainVillage:
		chance *= 1.15
	case terrainGraveyard:
		chance *= 1.1
	}

	return clamp01(chance)
}

func propNeighborLimit(terrainID int) int {
	switch terrainID {
	case terrainTown, terrainVillage:
		return 3
	case terrainForest, terrainMountain, terrainGraveyard:
		return 2
	default:
		return 2
	}
}

func growPropClusters(
	ground []int,
	water []int,
	props []int,
	reserved []bool,
	width,
	height int,
	rng *rng,
) {
	snapshot := append([]int(nil), props...)
	for y := 1; y < height-1; y++ {
		for x := 1; x < width-1; x++ {
			index := tileIndex(x, y, width)
			propID := snapshot[index]
			if propID == propNone || water[index] > 0 || reserved[index] {
				continue
			}

			terrainID := ground[index]
			if !rng.chance(propClusterChance(terrainID, propID)) {
				continue
			}

			directions := fullNeighborOffsets
			start := rng.intn(len(directions))
			for offset := 0; offset < len(directions); offset++ {
				direction := directions[(start+offset)%len(directions)]
				targetX := x + direction.X
				targetY := y + direction.Y
				if !inBounds(targetX, targetY, width, height) {
					continue
				}
				targetIndex := tileIndex(targetX, targetY, width)
				if water[targetIndex] > 0 || reserved[targetIndex] || props[targetIndex] != propNone {
					continue
				}
				if ground[targetIndex] != terrainID {
					continue
				}

				props[targetIndex] = pickClusterProp(terrainID, propID, rng)
				break
			}
		}
	}
}

func propClusterChance(terrainID int, propID int) float64 {
	switch terrainID {
	case terrainForest:
		return 0.34
	case terrainGrass:
		return 0.28
	case terrainMountain:
		return 0.26
	case terrainTown:
		return 0.38
	case terrainVillage:
		return 0.36
	case terrainGraveyard:
		return 0.3
	default:
		return 0.2
	}
}

func pickClusterProp(terrainID int, currentProp int, rng *rng) int {
	for attempts := 0; attempts < 4; attempts++ {
		var candidate int
		switch terrainID {
		case terrainGrass:
			candidate = pickGrassProp(rng)
		case terrainForest:
			candidate = pickForestProp(rng)
		case terrainMountain:
			candidate = pickMountainProp(rng)
		case terrainTown:
			candidate = pickTownProp(rng)
		case terrainVillage:
			candidate = pickVillageProp(rng)
		case terrainGraveyard:
			candidate = pickGraveyardProp(rng)
		default:
			candidate = currentProp
		}

		if candidate != currentProp || attempts == 3 {
			return candidate
		}
	}

	return currentProp
}

func pickGrassProp(rng *rng) int {
	switch rng.intn(5) {
	case 0, 1, 2:
		return propGrass
	default:
		return propRocks
	}
}

func pickForestProp(rng *rng) int {
	switch rng.intn(6) {
	case 0, 1, 2:
		return propBush
	case 3, 4:
		return propGrass
	default:
		return propRocks
	}
}

func pickMountainProp(rng *rng) int {
	switch rng.intn(5) {
	case 0, 1, 2:
		return propRocks
	case 3:
		return propLantern
	default:
		return propSkull
	}
}

func pickTownProp(rng *rng) int {
	switch rng.intn(5) {
	case 0, 1:
		return propBarrel
	case 2, 3:
		return propCrate
	default:
		return propTorch
	}
}

func pickVillageProp(rng *rng) int {
	switch rng.intn(5) {
	case 0, 1:
		return propCrate
	case 2:
		return propBarrel
	case 3:
		return propCampfire
	default:
		return propLantern
	}
}

func pickGraveyardProp(rng *rng) int {
	switch rng.intn(8) {
	case 0, 1:
		return propSkull
	case 2, 3:
		return propBones
	case 4:
		return propLantern
	case 5:
		return propBlood
	default:
		return propRocks
	}
}

func buildTerrainLegend(config generationConfig) []TerrainTypeResponse {
	legend := make([]TerrainTypeResponse, 0, len(config.TerrainDefinitions))
	for _, terrain := range config.TerrainDefinitions {
		legend = append(legend, TerrainTypeResponse{
			ID:    terrain.ID,
			Key:   terrain.Key,
			Label: terrain.Label,
		})
	}
	return legend
}

func applyWeightMap(weights []int, extraWeights map[int]int) {
	for terrainID, extraWeight := range extraWeights {
		weights[terrainID] += extraWeight
	}
}

func weightedPick(weights []int, rng *rng) int {
	total := 0
	for _, terrainID := range terrainOrder {
		total += maxInt(1, weights[terrainID])
	}

	roll := rng.intn(maxInt(1, total))
	cursor := 0
	for _, terrainID := range terrainOrder {
		cursor += maxInt(1, weights[terrainID])
		if roll < cursor {
			return terrainID
		}
	}
	return terrainGrass
}

func dominantNeighborTerrain(ground []int, width, height, x, y int) (int, int) {
	counts := [terrainTypeCount]int{}
	for _, offset := range fullNeighborOffsets {
		targetX := x + offset.X
		targetY := y + offset.Y
		if !inBounds(targetX, targetY, width, height) {
			continue
		}
		terrainID := ground[tileIndex(targetX, targetY, width)]
		if terrainID < 0 || terrainID >= terrainTypeCount {
			continue
		}
		counts[terrainID] += 1
	}

	bestTerrain := terrainGrass
	bestCount := 0
	for _, terrainID := range terrainOrder {
		if counts[terrainID] > bestCount {
			bestTerrain = terrainID
			bestCount = counts[terrainID]
		}
	}
	return bestTerrain, bestCount
}

func countNeighborProps(props []int, width, height, x, y int) int {
	total := 0
	for _, offset := range fullNeighborOffsets {
		targetX := x + offset.X
		targetY := y + offset.Y
		if !inBounds(targetX, targetY, width, height) {
			continue
		}
		if props[tileIndex(targetX, targetY, width)] != propNone {
			total += 1
		}
	}
	return total
}

func reserveArea(reserved []bool, width, height int, center gridPoint, radius int) {
	for y := center.Y - radius; y <= center.Y+radius; y++ {
		for x := center.X - radius; x <= center.X+radius; x++ {
			if !inBounds(x, y, width, height) {
				continue
			}
			if abs(x-center.X)+abs(y-center.Y) > radius+1 {
				continue
			}
			reserved[tileIndex(x, y, width)] = true
		}
	}
}

func tileIndex(x, y, width int) int {
	return y*width + x
}

func inBounds(x, y, width, height int) bool {
	return x >= 0 && y >= 0 && x < width && y < height
}

func abs(value int) int {
	if value < 0 {
		return -value
	}
	return value
}

func sign(value int) int {
	switch {
	case value > 0:
		return 1
	case value < 0:
		return -1
	default:
		return 0
	}
}

func maxInt(left, right int) int {
	if left > right {
		return left
	}
	return right
}

func minInt(left, right int) int {
	if left < right {
		return left
	}
	return right
}

func clampInt(value, minValue, maxValue int) int {
	if value < minValue {
		return minValue
	}
	if value > maxValue {
		return maxValue
	}
	return value
}
