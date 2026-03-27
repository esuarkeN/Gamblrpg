package npcchat

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"
)

type Config struct {
	BaseURL     string
	Model       string
	Timeout     time.Duration
	Temperature float32
}

type Service struct {
	client      *http.Client
	endpoint    string
	model       string
	temperature float32
}

func NewService(cfg Config) *Service {
	base := strings.TrimRight(cfg.BaseURL, "/")
	if base == "" {
		base = "http://127.0.0.1:11434"
	}
	model := cfg.Model
	if model == "" {
		model = "llama2"
	}
	temp := cfg.Temperature
	if temp <= 0 {
		temp = 0.4
	}
	timeout := cfg.Timeout
	if timeout <= 0 {
		timeout = 12 * time.Second
	}

	return &Service{
		client: &http.Client{
			Timeout: timeout,
		},
		endpoint:    fmt.Sprintf("%s/api/chat/completions", base),
		model:       model,
		temperature: temp,
	}
}

func (s *Service) Chat(ctx context.Context, request ChatRequest) (string, error) {
	systemPrompt := buildSystemPrompt(request)
	messages := []ollamaMessage{
		{Role: "system", Content: systemPrompt},
	}
	if trimmed := strings.TrimSpace(request.RunSummary); trimmed != "" {
		messages = append(messages, ollamaMessage{
			Role:    "system",
			Content: fmt.Sprintf("Run summary: %s", trimmed),
		})
	}
	messages = append(messages, buildHistoryMessages(request)...)
	messages = append(messages, ollamaMessage{
		Role:    "user",
		Content: strings.TrimSpace(request.Message),
	})

	payload := ollamaChatRequest{
		Model:       s.model,
		Temperature: s.temperature,
		Messages:    messages,
	}

	body, err := json.Marshal(payload)
	if err != nil {
		return "", fmt.Errorf("prepare ollama payload: %w", err)
	}

	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, s.endpoint, bytes.NewReader(body))
	if err != nil {
		return "", fmt.Errorf("build ollama request: %w", err)
	}
	httpReq.Header.Set("Content-Type", "application/json")

	resp, err := s.client.Do(httpReq)
	if err != nil {
		return "", fmt.Errorf("call ollama: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		// Attempt to read message from body for better diagnostics.
		bodyText, _ := io.ReadAll(resp.Body)
		return "", fmt.Errorf(
			"ollama responded %d: %s",
			resp.StatusCode,
			strings.TrimSpace(string(bodyText)),
		)
	}

	var apiResp ollamaChatResponse
	if err := json.NewDecoder(resp.Body).Decode(&apiResp); err != nil {
		return "", fmt.Errorf("decode ollama response: %w", err)
	}

	if len(apiResp.Choices) == 0 {
		return "", fmt.Errorf("ollama response missing choices")
	}

	reply := strings.TrimSpace(apiResp.Choices[0].Message.Content)
	return reply, nil
}

func buildSystemPrompt(request ChatRequest) string {
	flavor := strings.TrimSpace(request.LocationFlavor)
	if flavor == "" {
		flavor = "No special notes are available."
	}
	return fmt.Sprintf(
		"You are %s, %s, stationed at %s. Speak like a medieval fantasy RPG NPC: grounded, vivid, a little wary or sly, and never modern or meta. Keep replies punchy, under 150 words, and make them feel like they come from a lived-in world of oaths, coin, mud, blades, and old rumor. Use the location detail as a real clue about the scene: %s. If the run summary or chat history gives you useful context, acknowledge it naturally. Favor practical advice, gossip, bargains, superstitions, and consequences over generic cheer. Stay in character and answer as the NPC would in this place, not as a narrator.",
		request.NpcName,
		request.NpcRole,
		request.LocationName,
		flavor,
	)
}

func buildHistoryMessages(request ChatRequest) []ollamaMessage {
	messages := make([]ollamaMessage, 0, len(request.History))
	for _, entry := range request.History {
		line := strings.TrimSpace(entry.Message)
		if line == "" {
			continue
		}
		role := "user"
		if strings.EqualFold(entry.Speaker, request.NpcName) || strings.EqualFold(entry.Speaker, "npc") {
			role = "assistant"
		}
		content := line
		if speaker := strings.TrimSpace(entry.Speaker); speaker != "" {
			content = fmt.Sprintf("%s: %s", speaker, line)
		}
		messages = append(messages, ollamaMessage{Role: role, Content: content})
	}
	return messages
}

type ollamaMessage struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

type ollamaChatRequest struct {
	Model       string          `json:"model"`
	Temperature float32         `json:"temperature"`
	Messages    []ollamaMessage `json:"messages"`
}

type ollamaChatResponse struct {
	Choices []struct {
		Message ollamaMessage `json:"message"`
	} `json:"choices"`
}
