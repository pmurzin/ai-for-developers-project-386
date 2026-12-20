package handlers

import (
	"context"

	api "github.com/pmurzin/ai-for-developers-project-386/internal/api/generated"
)

// ListMeetingTypes returns all meeting types in creation order.
func (h *Handler) ListMeetingTypes(_ context.Context) (api.ListMeetingTypesRes, error) {
	meetingTypes := h.store.ListMeetingTypes()
	items := make([]api.MeetingType, 0, len(meetingTypes))
	for _, meetingType := range meetingTypes {
		items = append(items, api.MeetingType{
			ID:              meetingType.ID,
			Title:           meetingType.Title,
			Description:     meetingType.Description,
			DurationMinutes: int32(meetingType.DurationMinutes),
			CreatedAt:       meetingType.CreatedAt,
		})
	}
	return &api.MeetingTypeList{Items: items}, nil
}
