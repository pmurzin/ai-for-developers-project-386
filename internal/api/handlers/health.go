// Package handlers implements the generated API Handler interface.
package handlers

import (
	"context"

	api "github.com/pmurzin/ai-for-developers-project-386/internal/api/generated"
)

// Handler implements api.Handler.
type Handler struct{}

var _ api.Handler = (*Handler)(nil)

// New creates a Handler.
func New() *Handler {
	return &Handler{}
}

// Healthz reports that the server is alive.
func (h *Handler) Healthz(_ context.Context) (*api.Health, error) {
	return &api.Health{Status: api.HealthStatusOk}, nil
}
