package app_test

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/ogen-go/ogen/ogenerrors"

	api "github.com/pmurzin/ai-for-developers-project-386/internal/api/generated"
	"github.com/pmurzin/ai-for-developers-project-386/internal/api/handlers"
	"github.com/pmurzin/ai-for-developers-project-386/internal/app"
	"github.com/pmurzin/ai-for-developers-project-386/internal/domain"
	"github.com/pmurzin/ai-for-developers-project-386/internal/store"
)

func newTestServer(t *testing.T, handler api.Handler) *httptest.Server {
	t.Helper()

	staticFS := fstest.MapFS{
		"index.html": {Data: []byte("<!doctype html><div id=\"root\"></div>")},
	}
	logger := slog.New(slog.NewTextHandler(io.Discard, nil))

	appHandler, err := app.New(handler, staticFS, logger)
	if err != nil {
		t.Fatalf("app.New: %v", err)
	}
	server := httptest.NewServer(appHandler)
	t.Cleanup(server.Close)
	return server
}

func newRealServer(t *testing.T) *httptest.Server {
	t.Helper()
	return newTestServer(t, handlers.New(store.New()))
}

type stubHandler struct {
	api.UnimplementedHandler
	listMeetingTypes func(ctx context.Context) (api.ListMeetingTypesRes, error)
}

func (h stubHandler) ListMeetingTypes(ctx context.Context) (api.ListMeetingTypesRes, error) {
	return h.listMeetingTypes(ctx)
}

func newClient(t *testing.T, server *httptest.Server) *api.Client {
	t.Helper()
	client, err := api.NewClient(server.URL)
	if err != nil {
		t.Fatalf("api.NewClient: %v", err)
	}
	return client
}

func TestHealthz(t *testing.T) {
	server := newRealServer(t)
	client := newClient(t, server)

	health, err := client.Healthz(context.Background())
	if err != nil {
		t.Fatalf("Healthz: %v", err)
	}
	if health.Status != api.HealthStatusOk {
		t.Fatalf("status = %q, want %q", health.Status, api.HealthStatusOk)
	}
}

func TestListMeetingTypes(t *testing.T) {
	server := newRealServer(t)
	client := newClient(t, server)

	res, err := client.ListMeetingTypes(context.Background())
	if err != nil {
		t.Fatalf("ListMeetingTypes: %v", err)
	}
	list, ok := res.(*api.MeetingTypeList)
	if !ok {
		t.Fatalf("response = %T, want *api.MeetingTypeList", res)
	}
	if list.Items == nil {
		t.Fatal("items = nil, want empty slice")
	}
	if len(list.Items) != 0 {
		t.Fatalf("len(items) = %d, want 0", len(list.Items))
	}

	resp, err := http.Get(server.URL + "/api/v1/meeting-types")
	if err != nil {
		t.Fatalf("GET /api/v1/meeting-types: %v", err)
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
	if got := strings.TrimSpace(string(body)); got != `{"items":[]}` {
		t.Fatalf("body = %q, want %q", got, `{"items":[]}`)
	}
}

func TestErrorTaxonomy(t *testing.T) {
	tests := []struct {
		name        string
		handlerErr  error
		wantStatus  int
		wantCode    api.ErrorCode
		wantMessage string
	}{
		{
			name:        "validation error with message",
			handlerErr:  domain.NewValidationError("Укажите название"),
			wantStatus:  http.StatusBadRequest,
			wantCode:    api.ErrorCodeVALIDATIONERROR,
			wantMessage: "Укажите название",
		},
		{
			name:        "bare validation sentinel",
			handlerErr:  domain.ErrValidation,
			wantStatus:  http.StatusBadRequest,
			wantCode:    api.ErrorCodeVALIDATIONERROR,
			wantMessage: "Некорректный запрос",
		},
		{
			name: "ogen request decode error",
			handlerErr: &ogenerrors.DecodeRequestError{
				OperationContext: ogenerrors.OperationContext{
					Name: string(api.ListMeetingTypesOperation),
					ID:   "listMeetingTypes",
				},
				Err: errors.New("invalid json"),
			},
			wantStatus:  http.StatusBadRequest,
			wantCode:    api.ErrorCodeVALIDATIONERROR,
			wantMessage: "Некорректное тело запроса",
		},
		{
			name:        "slot out of window",
			handlerErr:  domain.ErrSlotOutOfWindow,
			wantStatus:  http.StatusBadRequest,
			wantCode:    api.ErrorCodeSLOTOUTOFWINDOW,
			wantMessage: "Старт вне рабочих часов или 14-дневного окна",
		},
		{
			name:        "meeting type not found wrapped",
			handlerErr:  fmt.Errorf("lookup meeting type: %w", domain.ErrMeetingTypeNotFound),
			wantStatus:  http.StatusNotFound,
			wantCode:    api.ErrorCodeMEETINGTYPENOTFOUND,
			wantMessage: "Тип встречи не найден",
		},
		{
			name:        "slot taken",
			handlerErr:  domain.ErrSlotTaken,
			wantStatus:  http.StatusConflict,
			wantCode:    api.ErrorCodeSLOTTAKEN,
			wantMessage: "Выбранное время уже занято",
		},
		{
			name:        "unexpected error",
			handlerErr:  errors.New("secret internal details"),
			wantStatus:  http.StatusInternalServerError,
			wantCode:    api.ErrorCodeINTERNALERROR,
			wantMessage: "Внутренняя ошибка сервера",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			server := newTestServer(t, stubHandler{
				listMeetingTypes: func(context.Context) (api.ListMeetingTypesRes, error) {
					return nil, tt.handlerErr
				},
			})
			client := newClient(t, server)

			res, err := client.ListMeetingTypes(context.Background())
			if err != nil {
				t.Fatalf("ListMeetingTypes: %v", err)
			}
			apiErr, ok := res.(*api.ApiErrorStatusCode)
			if !ok {
				t.Fatalf("response = %T, want *api.ApiErrorStatusCode", res)
			}
			if apiErr.StatusCode != tt.wantStatus {
				t.Fatalf("status = %d, want %d", apiErr.StatusCode, tt.wantStatus)
			}
			if apiErr.Response.Code != tt.wantCode {
				t.Fatalf("code = %q, want %q", apiErr.Response.Code, tt.wantCode)
			}
			if apiErr.Response.Message != tt.wantMessage {
				t.Fatalf("message = %q, want %q", apiErr.Response.Message, tt.wantMessage)
			}
		})
	}
}

func TestAPINotFoundJSON(t *testing.T) {
	server := newRealServer(t)

	tests := []struct {
		name   string
		method string
		path   string
	}{
		{name: "unknown api route", method: http.MethodGet, path: "/api/v1/unknown"},
		{name: "unsupported method on contract route", method: http.MethodPost, path: "/api/v1/meeting-types"},
		{name: "unsupported delete method", method: http.MethodDelete, path: "/api/v1/meeting-types"},
		{name: "api root", method: http.MethodGet, path: "/api"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			req, err := http.NewRequest(tt.method, server.URL+tt.path, nil)
			if err != nil {
				t.Fatalf("NewRequest: %v", err)
			}
			resp, err := http.DefaultClient.Do(req)
			if err != nil {
				t.Fatalf("%s %s: %v", tt.method, tt.path, err)
			}
			defer func() {
				if err := resp.Body.Close(); err != nil {
					t.Errorf("close body: %v", err)
				}
			}()

			if resp.StatusCode != http.StatusNotFound {
				t.Fatalf("status = %d, want %d", resp.StatusCode, http.StatusNotFound)
			}
			if contentType := resp.Header.Get("Content-Type"); !strings.HasPrefix(contentType, "application/json") {
				t.Fatalf("Content-Type = %q, want application/json", contentType)
			}
			var body api.ApiError
			if err := json.NewDecoder(resp.Body).Decode(&body); err != nil {
				t.Fatalf("decode body: %v", err)
			}
			if body.Code != api.ErrorCodeNOTFOUND {
				t.Fatalf("code = %q, want %q", body.Code, api.ErrorCodeNOTFOUND)
			}
			if body.Message != "Ресурс не найден" {
				t.Fatalf("message = %q, want %q", body.Message, "Ресурс не найден")
			}
		})
	}
}

func TestSPAFallback(t *testing.T) {
	server := newRealServer(t)

	for _, path := range []string{"/", "/book", "/organizer", "/unknown"} {
		t.Run(path, func(t *testing.T) {
			resp, err := http.Get(server.URL + path)
			if err != nil {
				t.Fatalf("GET %s: %v", path, err)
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
}
