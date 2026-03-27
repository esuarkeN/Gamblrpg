package npcchat

import (
	"errors"
	"strings"
)

const (
	maxLocationNameLen   = 160
	maxLocationFlavorLen = 400
	maxNpcNameLen        = 64
	maxNpcRoleLen        = 128
	maxMessageLen        = 640
	maxRunSummaryLen     = 1600
	maxHistoryEntries    = 12
	maxHistoryMessageLen = 640
	maxSpeakerLen        = 64
)

type HistoryEntry struct {
	Speaker string `json:"speaker"`
	Message string `json:"message"`
}

// ChatRequest carries the client-visible context needed to prompt the NPC.
type ChatRequest struct {
	LocationID     string         `json:"locationId"`
	LocationName   string         `json:"locationName"`
	LocationFlavor string         `json:"locationFlavor"`
	NpcID          string         `json:"npcId"`
	NpcName        string         `json:"npcName"`
	NpcRole        string         `json:"npcRole"`
	Message        string         `json:"message"`
	History        []HistoryEntry `json:"history"`
	RunSummary     string         `json:"runSummary"`
}

func (r ChatRequest) Validate() error {
	if strings.TrimSpace(r.LocationName) == "" {
		return errors.New("location name is required")
	}
	if len(r.LocationName) > maxLocationNameLen {
		return errors.New("location name is too long")
	}

	if strings.TrimSpace(r.NpcID) == "" {
		return errors.New("npc id is required")
	}

	if strings.TrimSpace(r.NpcName) == "" {
		return errors.New("npc name is required")
	}
	if len(r.NpcName) > maxNpcNameLen {
		return errors.New("npc name is too long")
	}
	if len(r.NpcRole) > maxNpcRoleLen {
		return errors.New("npc role is too long")
	}

	if strings.TrimSpace(r.Message) == "" {
		return errors.New("message is required")
	}
	if len(r.Message) > maxMessageLen {
		return errors.New("message is too long")
	}

	if len(r.LocationFlavor) > maxLocationFlavorLen {
		return errors.New("location flavor is too long")
	}

	if len(r.RunSummary) > maxRunSummaryLen {
		return errors.New("run summary is too long")
	}

	if len(r.History) > maxHistoryEntries {
		return errors.New("history is too long")
	}
	for _, entry := range r.History {
		if entry == (HistoryEntry{}) {
			continue
		}
		if len(entry.Speaker) > maxSpeakerLen {
			return errors.New("history speaker name is too long")
		}
		if len(entry.Message) > maxHistoryMessageLen {
			return errors.New("history message is too long")
		}
	}

	return nil
}
