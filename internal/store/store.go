// Package store provides the in-memory data store.
package store

import (
	"sync"
	"time"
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

// CreateMeetingType stores a new meeting type and returns it.
func (s *Store) CreateMeetingType(input domain.MeetingTypeInput, createdAt time.Time) domain.MeetingType {
	meetingType := domain.MeetingType{
		ID:              uuid.New(),
		Title:           input.Title,
		Description:     input.Description,
		DurationMinutes: input.DurationMinutes,
		CreatedAt:       createdAt.UTC(),
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	s.meetingTypes[meetingType.ID] = meetingType
	s.meetingTypeOrder = append(s.meetingTypeOrder, meetingType.ID)
	return meetingType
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

// GetMeetingType returns a meeting type by id.
func (s *Store) GetMeetingType(id uuid.UUID) (domain.MeetingType, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	meetingType, ok := s.meetingTypes[id]
	return meetingType, ok
}

// Bookings returns a snapshot of all bookings.
func (s *Store) Bookings() []domain.Booking {
	s.mu.RLock()
	defer s.mu.RUnlock()

	return []domain.Booking{}
}
