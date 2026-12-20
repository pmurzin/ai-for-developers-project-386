// Package store provides the in-memory data store.
package store

import (
	"sync"
	"uuid"

	"github.com/pmurzin/ai-for-developers-project-386/internal/domain"
)

// Store keeps meeting types and bookings in memory.
type Store struct {
	mu               sync.RWMutex
	meetingTypes     map[uuid.UUID]domain.MeetingType
	meetingTypeOrder []uuid.UUID
}

// New creates an empty Store.
func New() *Store {
	return &Store{
		meetingTypes: make(map[uuid.UUID]domain.MeetingType),
	}
}

// ListMeetingTypes returns meeting types in creation order.
func (s *Store) ListMeetingTypes() []domain.MeetingType {
	s.mu.RLock()
	defer s.mu.RUnlock()

	result := make([]domain.MeetingType, 0, len(s.meetingTypeOrder))
	for _, id := range s.meetingTypeOrder {
		result = append(result, s.meetingTypes[id])
	}
	return result
}
