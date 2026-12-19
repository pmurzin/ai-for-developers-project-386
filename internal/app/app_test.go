package app_test

import (
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/pmurzin/ai-for-developers-project-386/internal/api/handlers"
	"github.com/pmurzin/ai-for-developers-project-386/internal/app"
)

func TestSmoke(t *testing.T) {
	staticFS := fstest.MapFS{
		"index.html": {Data: []byte("<!doctype html><div id=\"root\"></div>")},
	}
	logger := slog.New(slog.NewTextHandler(io.Discard, nil))

	handler, err := app.New(handlers.New(), staticFS, logger)
	if err != nil {
		t.Fatalf("app.New: %v", err)
	}
	server := httptest.NewServer(handler)
	t.Cleanup(server.Close)

	t.Run("healthz", func(t *testing.T) {
		resp, err := http.Get(server.URL + "/healthz")
		if err != nil {
			t.Fatalf("GET /healthz: %v", err)
		}
		defer func() {
			if err := resp.Body.Close(); err != nil {
				t.Errorf("close body: %v", err)
			}
		}()

		if resp.StatusCode != http.StatusOK {
			t.Fatalf("status = %d, want %d", resp.StatusCode, http.StatusOK)
		}
		var body struct {
			Status string `json:"status"`
		}
		if err := json.NewDecoder(resp.Body).Decode(&body); err != nil {
			t.Fatalf("decode body: %v", err)
		}
		if body.Status != "ok" {
			t.Fatalf("status = %q, want %q", body.Status, "ok")
		}
	})

	t.Run("spa", func(t *testing.T) {
		resp, err := http.Get(server.URL + "/bookings")
		if err != nil {
			t.Fatalf("GET /bookings: %v", err)
		}
		defer func() {
			if err := resp.Body.Close(); err != nil {
				t.Errorf("close body: %v", err)
			}
		}()

		if resp.StatusCode != http.StatusOK {
			t.Fatalf("status = %d, want %d", resp.StatusCode, http.StatusOK)
		}
		body, err := io.ReadAll(resp.Body)
		if err != nil {
			t.Fatalf("read body: %v", err)
		}
		if !strings.Contains(string(body), `<div id="root">`) {
			t.Fatalf("unexpected SPA body: %q", body)
		}
	})
}
