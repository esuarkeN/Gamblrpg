package main

import (
	"net/http"
	"os"
	"strconv"
	"time"

	"gamblrpg/backend/internal/npcchat"
	"gamblrpg/backend/internal/travelmap"
	"github.com/gin-gonic/gin"
)

type HealthResponse struct {
	Status    string `json:"status"`
	Timestamp string `json:"timestamp"`
}

type RunCreateResponse struct {
	RunID   string `json:"runId"`
	Message string `json:"message"`
}

type RunActionRequest struct {
	LocationID string `json:"locationId" binding:"required"`
	ActionID   string `json:"actionId" binding:"required"`
}

type RunActionResponse struct {
	RunID      string `json:"runId"`
	LocationID string `json:"locationId"`
	ActionID   string `json:"actionId"`
	Message    string `json:"message"`
}

func main() {
	timeout := parseTimeoutSeconds()
	npcService := npcchat.NewService(npcchat.Config{
		BaseURL: os.Getenv("OLLAMA_BASE_URL"),
		Model:   os.Getenv("OLLAMA_MODEL"),
		Timeout: timeout,
	})

	router := gin.Default()

	api := router.Group("/api")
	{
		api.GET("/health", func(ctx *gin.Context) {
			ctx.JSON(http.StatusOK, HealthResponse{
				Status:    "ok",
				Timestamp: time.Now().UTC().Format(time.RFC3339),
			})
		})

		api.GET("/maps/travel", func(ctx *gin.Context) {
			seed := travelmap.ParseUint32Param(ctx.Query("seed"), 1)
			width := travelmap.ParseBoundedInt(
				ctx.Query("width"),
				travelmap.DefaultWidth,
				12,
				48,
			)
			height := travelmap.ParseBoundedInt(
				ctx.Query("height"),
				travelmap.DefaultHeight,
				8,
				36,
			)

			result, err := travelmap.Build(seed, width, height)
			if err != nil {
				ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
				return
			}

			ctx.JSON(http.StatusOK, result)
		})

		// Placeholder for server-authoritative runs.
		api.POST("/runs", func(ctx *gin.Context) {
			ctx.JSON(http.StatusCreated, RunCreateResponse{
				RunID:   "run_dev_seed",
				Message: "Run created (placeholder endpoint).",
			})
		})

		// Placeholder for action resolution endpoint.
		api.POST("/runs/:id/actions", func(ctx *gin.Context) {
			runID := ctx.Param("id")
			var request RunActionRequest
			if err := ctx.ShouldBindJSON(&request); err != nil {
				ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
				return
			}

			ctx.JSON(http.StatusOK, RunActionResponse{
				RunID:      runID,
				LocationID: request.LocationID,
				ActionID:   request.ActionID,
				Message:    "Action accepted (placeholder endpoint).",
			})
		})

		api.POST("/npc/chat", npcchat.NewHandler(npcService))
	}

	if err := router.Run(":8080"); err != nil {
		panic(err)
	}
}

func parseTimeoutSeconds() time.Duration {
	if raw := os.Getenv("OLLAMA_TIMEOUT_SECONDS"); raw != "" {
		if parsed, err := strconv.Atoi(raw); err == nil && parsed > 0 {
			return time.Duration(parsed) * time.Second
		}
	}
	return 12 * time.Second
}
