package app_test

import (
	"time"

	api "github.com/pmurzin/ai-for-developers-project-386/internal/api/generated"
	"github.com/pmurzin/ai-for-developers-project-386/internal/api/handlers"
	"github.com/pmurzin/ai-for-developers-project-386/internal/store"
)

func newHandlerForTest(clock func() time.Time) api.Handler {
	return handlers.New(store.New(), clock)
}
