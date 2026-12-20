// Package handlers implements the generated API Handler interface.
package handlers

import (
	"context"

	api "github.com/pmurzin/ai-for-developers-project-386/internal/api/generated"
	"github.com/pmurzin/ai-for-developers-project-386/internal/store"
)

// Handler implements api.Handler.
type Handler struct {
	store *store.Store
}

var _ api.Handler = (*Handler)(nil)

// New creates a Handler backed by the given store.
func New(st *store.Store) *Handler {
	return &Handler{store: st}
}

// Healthz reports that the server is alive.
func (h *Handler) Healthz(_ context.Context) (*api.Health, error) {
	return &api.Health{Status: api.HealthStatusOk}, nil
}
