package travelmap

import (
	_ "embed"
	"errors"
	"fmt"
	"os"
	"path/filepath"

	"gopkg.in/yaml.v3"
)

const (
	terrainKeyGrass     = "grass"
	terrainKeyForest    = "forest"
	terrainKeyMountain  = "mountain"
	terrainKeyTown      = "town"
	terrainKeyVillage   = "village"
	terrainKeyGraveyard = "graveyard"
)

type generationConfig struct {
	TopSeedTerrain         int
	LeftSeedTerrain        int
	TerrainSequence        []int
	TerrainRankByID        [terrainTypeCount]int
	CleanupPasses          int
	BaseWeightInfluence    int
	EqualRule              scanlineEqualRule
	AdjacentRule           scanlineDiffRule
	DistantRule            scanlineDiffRule
	AnchorInfluencePadding int
	AnchorInfluenceWeight  int
	EdgeBiasBorder         map[int]int
	EdgeBiasNearBorder     map[int]int
	EdgeBiasCenter         map[int]int
	TerrainDefinitions     []terrainDefinition
	TerrainAnchors         []terrainAnchorTemplate
	PropChanceByTerrain    [terrainTypeCount]float64
	River                  riverConfig
}

type scanlineEqualRule struct {
	Same     int
	StepDown int
	StepUp   int
}

type scanlineDiffRule struct {
	Low       int
	High      int
	InnerLow  int
	InnerHigh int
	OuterLow  int
	OuterHigh int
}

type generationConfigFile struct {
	Generation             generationYAML `yaml:"generation"`
	AnchorInfluencePadding int            `yaml:"anchorInfluencePadding"`
	AnchorInfluenceWeight  int            `yaml:"anchorInfluenceWeight"`
	EdgeBias               edgeBiasYAML   `yaml:"edgeBias"`
	Terrains               []terrainYAML  `yaml:"terrains"`
	Anchors                []anchorYAML   `yaml:"anchors"`
	River                  riverYAML      `yaml:"river"`
}

type generationYAML struct {
	TopSeed             string               `yaml:"topSeed"`
	LeftSeed            string               `yaml:"leftSeed"`
	TerrainSequence     []string             `yaml:"terrainSequence"`
	CleanupPasses       int                  `yaml:"cleanupPasses"`
	BaseWeightInfluence int                  `yaml:"baseWeightInfluence"`
	Equal               scanlineEqualYAML    `yaml:"equal"`
	Adjacent            scanlineDiffRuleYAML `yaml:"adjacent"`
	Distant             scanlineDiffRuleYAML `yaml:"distant"`
}

type scanlineEqualYAML struct {
	Same     int `yaml:"same"`
	StepDown int `yaml:"stepDown"`
	StepUp   int `yaml:"stepUp"`
}

type scanlineDiffRuleYAML struct {
	Low       int `yaml:"low"`
	High      int `yaml:"high"`
	InnerLow  int `yaml:"innerLow"`
	InnerHigh int `yaml:"innerHigh"`
	OuterLow  int `yaml:"outerLow"`
	OuterHigh int `yaml:"outerHigh"`
}

type edgeBiasYAML struct {
	Border     map[string]int `yaml:"border"`
	NearBorder map[string]int `yaml:"nearBorder"`
	Center     map[string]int `yaml:"center"`
}

type terrainYAML struct {
	ID         int     `yaml:"id"`
	Key        string  `yaml:"key"`
	Label      string  `yaml:"label"`
	BaseWeight int     `yaml:"baseWeight"`
	PropChance float64 `yaml:"propChance"`
}

type anchorYAML struct {
	LogicalX   int    `yaml:"logicalX"`
	LogicalY   int    `yaml:"logicalY"`
	Terrain    string `yaml:"terrain"`
	Radius     int    `yaml:"radius"`
	CenterProp int    `yaml:"centerProp"`
}

type riverConfig struct {
	Count             int
	MinWidth          int
	MaxWidth          int
	HorizontalBias    float64
	MeanderChance     float64
	AnchorAvoidRadius int
	EdgePadding       int
}

type riverYAML struct {
	Count             int     `yaml:"count"`
	MinWidth          int     `yaml:"minWidth"`
	MaxWidth          int     `yaml:"maxWidth"`
	HorizontalBias    float64 `yaml:"horizontalBias"`
	MeanderChance     float64 `yaml:"meanderChance"`
	AnchorAvoidRadius int     `yaml:"anchorAvoidRadius"`
	EdgePadding       int     `yaml:"edgePadding"`
}

var terrainIDByKey = map[string]int{
	terrainKeyGrass:     terrainGrass,
	terrainKeyForest:    terrainForest,
	terrainKeyMountain:  terrainMountain,
	terrainKeyTown:      terrainTown,
	terrainKeyVillage:   terrainVillage,
	terrainKeyGraveyard: terrainGraveyard,
}

var terrainOrder = []int{
	terrainGrass,
	terrainForest,
	terrainMountain,
	terrainTown,
	terrainVillage,
	terrainGraveyard,
}

//go:embed travelmap.yaml
var embeddedGenerationConfig []byte

func loadGenerationConfig() (generationConfig, error) {
	rawConfig, err := readGenerationConfigSource()
	if err != nil {
		return generationConfig{}, err
	}

	var configFile generationConfigFile
	if err := yaml.Unmarshal(rawConfig, &configFile); err != nil {
		return generationConfig{}, fmt.Errorf("parse travel map config: %w", err)
	}

	return normalizeGenerationConfig(configFile)
}

func readGenerationConfigSource() ([]byte, error) {
	if overridePath := os.Getenv("TRAVEL_MAP_CONFIG_PATH"); overridePath != "" {
		rawConfig, err := os.ReadFile(overridePath)
		if err != nil {
			return nil, fmt.Errorf("read travel map config %q: %w", overridePath, err)
		}
		return rawConfig, nil
	}

	candidatePaths := []string{
		"travelmap.yaml",
		filepath.Join("internal", "travelmap", "travelmap.yaml"),
	}

	for _, candidatePath := range candidatePaths {
		rawConfig, err := os.ReadFile(candidatePath)
		if err == nil {
			return rawConfig, nil
		}
		if !errors.Is(err, os.ErrNotExist) {
			return nil, fmt.Errorf("read travel map config %q: %w", candidatePath, err)
		}
	}

	return embeddedGenerationConfig, nil
}

func normalizeGenerationConfig(configFile generationConfigFile) (generationConfig, error) {
	config := generationConfig{
		CleanupPasses:          maxInt(0, configFile.Generation.CleanupPasses),
		BaseWeightInfluence:    maxInt(0, configFile.Generation.BaseWeightInfluence),
		EqualRule:              normalizeEqualRule(configFile.Generation.Equal),
		AdjacentRule:           normalizeDiffRule(configFile.Generation.Adjacent),
		DistantRule:            normalizeDiffRule(configFile.Generation.Distant),
		AnchorInfluencePadding: maxInt(0, configFile.AnchorInfluencePadding),
		AnchorInfluenceWeight:  maxInt(0, configFile.AnchorInfluenceWeight),
		River: riverConfig{
			Count:             maxInt(0, configFile.River.Count),
			MinWidth:          maxInt(1, configFile.River.MinWidth),
			MaxWidth:          maxInt(1, configFile.River.MaxWidth),
			HorizontalBias:    clamp01(configFile.River.HorizontalBias),
			MeanderChance:     clamp01(configFile.River.MeanderChance),
			AnchorAvoidRadius: maxInt(0, configFile.River.AnchorAvoidRadius),
			EdgePadding:       maxInt(0, configFile.River.EdgePadding),
		},
	}
	if config.River.MaxWidth < config.River.MinWidth {
		config.River.MaxWidth = config.River.MinWidth
	}

	topSeedTerrain, err := terrainIDFromKey(configFile.Generation.TopSeed)
	if err != nil {
		return generationConfig{}, fmt.Errorf("normalize generation.topSeed: %w", err)
	}
	leftSeedTerrain, err := terrainIDFromKey(configFile.Generation.LeftSeed)
	if err != nil {
		return generationConfig{}, fmt.Errorf("normalize generation.leftSeed: %w", err)
	}
	config.TopSeedTerrain = topSeedTerrain
	config.LeftSeedTerrain = leftSeedTerrain

	terrainSequence, terrainRanks, err := normalizeTerrainSequence(configFile.Generation.TerrainSequence)
	if err != nil {
		return generationConfig{}, fmt.Errorf("normalize generation.terrainSequence: %w", err)
	}
	config.TerrainSequence = terrainSequence
	config.TerrainRankByID = terrainRanks

	borderBias, err := normalizeTerrainBiasMap(configFile.EdgeBias.Border)
	if err != nil {
		return generationConfig{}, fmt.Errorf("normalize border edge bias: %w", err)
	}
	nearBorderBias, err := normalizeTerrainBiasMap(configFile.EdgeBias.NearBorder)
	if err != nil {
		return generationConfig{}, fmt.Errorf("normalize near-border edge bias: %w", err)
	}
	centerBias, err := normalizeTerrainBiasMap(configFile.EdgeBias.Center)
	if err != nil {
		return generationConfig{}, fmt.Errorf("normalize center edge bias: %w", err)
	}
	config.EdgeBiasBorder = borderBias
	config.EdgeBiasNearBorder = nearBorderBias
	config.EdgeBiasCenter = centerBias

	terrainDefinitions := [terrainTypeCount]terrainDefinition{}
	seenTerrain := [terrainTypeCount]bool{}
	for _, terrainConfig := range configFile.Terrains {
		expectedID, ok := terrainIDByKey[terrainConfig.Key]
		if !ok {
			return generationConfig{}, fmt.Errorf("unknown terrain key %q", terrainConfig.Key)
		}
		if terrainConfig.ID != expectedID {
			return generationConfig{}, fmt.Errorf(
				"terrain %q must keep id %d for frontend compatibility",
				terrainConfig.Key,
				expectedID,
			)
		}
		if seenTerrain[expectedID] {
			return generationConfig{}, fmt.Errorf("duplicate terrain key %q", terrainConfig.Key)
		}

		terrainDefinitions[expectedID] = terrainDefinition{
			ID:         expectedID,
			Key:        terrainConfig.Key,
			Label:      terrainConfig.Label,
			BaseWeight: maxInt(1, terrainConfig.BaseWeight),
		}
		config.PropChanceByTerrain[expectedID] = clamp01(terrainConfig.PropChance)
		seenTerrain[expectedID] = true
	}

	config.TerrainDefinitions = make([]terrainDefinition, 0, terrainTypeCount)
	for _, terrainID := range terrainOrder {
		if !seenTerrain[terrainID] {
			return generationConfig{}, fmt.Errorf("missing terrain config for id %d", terrainID)
		}
		config.TerrainDefinitions = append(config.TerrainDefinitions, terrainDefinitions[terrainID])
	}

	config.TerrainAnchors = make([]terrainAnchorTemplate, 0, len(configFile.Anchors))
	for _, anchorConfig := range configFile.Anchors {
		terrainID, err := terrainIDFromKey(anchorConfig.Terrain)
		if err != nil {
			return generationConfig{}, fmt.Errorf("normalize anchor terrain: %w", err)
		}
		config.TerrainAnchors = append(config.TerrainAnchors, terrainAnchorTemplate{
			LogicalX:   anchorConfig.LogicalX,
			LogicalY:   anchorConfig.LogicalY,
			TerrainID:  terrainID,
			Radius:     maxInt(0, anchorConfig.Radius),
			CenterProp: maxInt(propNone, anchorConfig.CenterProp),
		})
	}

	if len(config.TerrainAnchors) == 0 {
		return generationConfig{}, fmt.Errorf("travel map config must define at least one anchor")
	}

	return config, nil
}

func normalizeEqualRule(rule scanlineEqualYAML) scanlineEqualRule {
	return scanlineEqualRule{
		Same:     maxInt(0, rule.Same),
		StepDown: maxInt(0, rule.StepDown),
		StepUp:   maxInt(0, rule.StepUp),
	}
}

func normalizeDiffRule(rule scanlineDiffRuleYAML) scanlineDiffRule {
	return scanlineDiffRule{
		Low:       maxInt(0, rule.Low),
		High:      maxInt(0, rule.High),
		InnerLow:  maxInt(0, rule.InnerLow),
		InnerHigh: maxInt(0, rule.InnerHigh),
		OuterLow:  maxInt(0, rule.OuterLow),
		OuterHigh: maxInt(0, rule.OuterHigh),
	}
}

func normalizeTerrainSequence(rawSequence []string) ([]int, [terrainTypeCount]int, error) {
	sequence := make([]int, 0, len(rawSequence))
	ranks := [terrainTypeCount]int{}
	seen := [terrainTypeCount]bool{}

	for rank, terrainKey := range rawSequence {
		terrainID, err := terrainIDFromKey(terrainKey)
		if err != nil {
			return nil, ranks, err
		}
		if seen[terrainID] {
			return nil, ranks, fmt.Errorf("duplicate terrain key %q", terrainKey)
		}

		sequence = append(sequence, terrainID)
		ranks[terrainID] = rank
		seen[terrainID] = true
	}

	if len(sequence) != terrainTypeCount {
		return nil, ranks, fmt.Errorf("expected %d terrain keys, got %d", terrainTypeCount, len(sequence))
	}

	for _, terrainID := range terrainOrder {
		if !seen[terrainID] {
			return nil, ranks, fmt.Errorf("missing terrain key %q", terrainKeyByID(terrainID))
		}
	}

	return sequence, ranks, nil
}

func terrainIDFromKey(key string) (int, error) {
	terrainID, ok := terrainIDByKey[key]
	if !ok {
		return 0, fmt.Errorf("unknown terrain key %q", key)
	}
	return terrainID, nil
}

func terrainKeyByID(id int) string {
	for key, terrainID := range terrainIDByKey {
		if terrainID == id {
			return key
		}
	}
	return ""
}

func normalizeTerrainBiasMap(rawBias map[string]int) (map[int]int, error) {
	biasByTerrain := make(map[int]int, len(rawBias))
	for terrainKey, value := range rawBias {
		terrainID, err := terrainIDFromKey(terrainKey)
		if err != nil {
			return nil, err
		}
		biasByTerrain[terrainID] = value
	}
	return biasByTerrain, nil
}

func clamp01(value float64) float64 {
	switch {
	case value < 0:
		return 0
	case value > 1:
		return 1
	default:
		return value
	}
}
