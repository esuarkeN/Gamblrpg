package npcchat

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

type chatResponse struct {
	Reply string `json:"reply"`
	NpcID string `json:"npcId"`
}

func NewHandler(service *Service) gin.HandlerFunc {
	return func(ctx *gin.Context) {
		var request ChatRequest
		if err := ctx.ShouldBindJSON(&request); err != nil {
			ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		if err := request.Validate(); err != nil {
			ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		reply, err := service.Chat(ctx.Request.Context(), request)
		if err != nil {
			ctx.JSON(http.StatusBadGateway, gin.H{"error": err.Error()})
			return
		}

		ctx.JSON(http.StatusOK, chatResponse{
			Reply: reply,
			NpcID: request.NpcID,
		})
	}
}
